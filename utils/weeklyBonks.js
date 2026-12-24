/**
 * Wochen-Rangliste: Wer wurde auf einem Server am meisten gebonkt?
 *
 * - Gezaehlt wird, was die Aufloesung (utils/trollReveal.js) am Ende eines Trolls meldet, also nur
 *   per Befehl gestartete Trolls und nur, was Discord wirklich ausgefuehrt hat.
 * - Gespeichert wird nie, WER getrollt hat. Nach KEEP_WEEKS Wochen werden die Zeilen geloescht
 *   (so steht es auch auf der Datenschutzseite).
 * - /top zeigt den Stand jederzeit. Montags ab POST_HOUR_UTC kommt die Vorwoche von selbst in den
 *   Kanal, in dem zuletzt getrollt wurde. Mit /reveal aus gibt es diese Nachricht nicht.
 * - Wochen laufen von Montag 0 Uhr bis Sonntag (UTC, die Server sind weltweit verteilt).
 */
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, PermissionsBitField, escapeMarkdown } = require("discord.js");
const { getPool } = require("./db");
const { inviteUrl } = require("./invite");
const { makeL } = require("./i18n");
const { isRevealEnabled } = require("./trollReveal");

const F = PermissionsBitField.Flags;
const DAY_MS = 24 * 60 * 60 * 1000;
const KEEP_WEEKS = 5;
const POST_HOUR_UTC = 16;   // 17 oder 18 Uhr in Deutschland
const POST_LIMIT = 5;
const MIN_PEOPLE = 2;       // Eine Rangliste mit einer Person ist keine.

/** Montag der Woche als "JJJJ-MM-TT" (UTC). offset -1 = Vorwoche. */
function weekStart(nowMs = Date.now(), offset = 0) {
    const daysSinceMonday = (new Date(nowMs).getUTCDay() + 6) % 7;
    return new Date(nowMs - daysSinceMonday * DAY_MS + offset * 7 * DAY_MS).toISOString().slice(0, 10);
}

/** Traegt einen beendeten Troll ein. Fehler landen nur im Log: Die Aufloesung haengt nicht daran. */
async function add({ guildId, userId, channelId, lang, counts }, nowMs = Date.now()) {
    const bonks = Object.values(counts).reduce((sum, n) => sum + n, 0);
    if (!bonks) return;
    try {
        await getPool().query(
            `INSERT INTO weekly_bonks (guild_id, week_start, user_id, bonks, channel_id, lang, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE bonks = bonks + VALUES(bonks), channel_id = VALUES(channel_id), lang = VALUES(lang), updated_at = VALUES(updated_at)`,
            [guildId, weekStart(nowMs), userId, bonks, channelId, lang, nowMs]
        );
    } catch (error) {
        console.warn(`Wochen-Rangliste: Eintrag nicht gespeichert (Guild: ${guildId}): ${error?.message || error}`);
    }
}

/** [{ userId, bonks }], die meisten zuerst. */
async function top(guildId, week, limit = 25) {
    const [rows] = await getPool().query(
        "SELECT user_id, bonks FROM weekly_bonks WHERE guild_id = ? AND week_start = ? ORDER BY bonks DESC, updated_at ASC LIMIT ?",
        [guildId, week, limit]
    );
    return rows.map(row => ({ userId: row.user_id, bonks: Number(row.bonks) }));
}

/** Server mit genug Leuten in dieser Woche, samt Kanal und Sprache des letzten Trolls. */
async function guildsOfWeek(week) {
    const [rows] = await getPool().query(
        "SELECT guild_id, channel_id, lang FROM weekly_bonks WHERE week_start = ? ORDER BY updated_at DESC",
        [week]
    );
    const guilds = new Map();
    for (const row of rows) {
        const known = guilds.get(row.guild_id);
        if (known) known.people += 1;
        else guilds.set(row.guild_id, { guildId: row.guild_id, channelId: row.channel_id, lang: row.lang, people: 1 });
    }
    return [...guilds.values()].filter(g => g.people >= MIN_PEOPLE);
}

async function prune(nowMs = Date.now()) {
    await getPool().query("DELETE FROM weekly_bonks WHERE week_start < ?", [weekStart(nowMs, -KEEP_WEEKS)]);
}

/** Ergaenzt die Anzeigenamen; wer nicht mehr auf dem Server ist, faellt raus. */
async function withNames(guild, rows, limit) {
    const members = await Promise.all(rows.map(row => guild.members.fetch(row.userId).catch(() => null)));
    return rows
        .map((row, i) => ({ ...row, name: members[i]?.displayName }))
        .filter(row => row.name)
        .slice(0, limit);
}

function buildTopMessage(rows, { lang, clientId, lastWeek = false, posted = false, embeds = true }) {
    const L = makeL(lang);
    const title = lastWeek ? L("🏆 Meistgebonkt letzte Woche", "🏆 Most bonked last week") : L("🏆 Meistgebonkt diese Woche", "🏆 Most bonked this week");
    const text = rows.map((row, i) => {
        const name = escapeMarkdown(String(row.name), { maskedLink: true });
        const place = ["🥇", "🥈", "🥉"][i] || `**${i + 1}.**`;
        return `${place} **${name}** – ${row.bonks === 1 ? L("einmal", "once") : L(`${row.bonks}-mal`, row.bonks === 2 ? "twice" : `${row.bonks} times`)}`;
    }).join("\n");
    const footer = posted
        ? L("Aktueller Stand: /top · Ausschalten: /reveal (Admins)", "Current standings: /top · Turn off: /reveal (admins)")
        : L("Jeden Montag geht es von vorn los.", "Starts over every Monday.");
    const components = [new ActionRowBuilder().addComponents(
        new ButtonBuilder().setLabel(L("Bonk holen", "Get Bonk")).setStyle(ButtonStyle.Link).setURL(inviteUrl(clientId))
    )];
    const base = { components, allowedMentions: { parse: [] } };
    if (!embeds) return { ...base, content: `**${title}**\n${text}` };
    return { ...base, embeds: [new EmbedBuilder().setColor(0xFFD700).setTitle(title).setDescription(text).setFooter({ text: footer })] };
}

/**
 * Stuendlich aufrufen. Postet montags ab POST_HOUR_UTC die Vorwoche, einmal pro Server. War der Bot
 * zu der Zeit aus, geht es bis Dienstagabend nach; danach waere die Rangliste zu alt.
 */
async function postWeekly({ client, getGuildConfig, setGuildConfig, getGlobalStop = () => false, nowMs = Date.now() }) {
    const now = new Date(nowMs);
    const inWindow = (now.getUTCDay() === 1 && now.getUTCHours() >= POST_HOUR_UTC) || now.getUTCDay() === 2;
    if (!inWindow || getGlobalStop()) return 0;

    const week = weekStart(nowMs, -1);
    let sent = 0;
    for (const { guildId, channelId, lang } of await guildsOfWeek(week)) {
        try {
            const guild = client.guilds.cache.get(guildId);
            const config = getGuildConfig(guildId);
            if (!guild || !isRevealEnabled(config) || config.weeklyTopPosted === week) continue;

            const channel = guild.channels.cache.get(channelId);
            const perms = channel && guild.members.me ? channel.permissionsFor(guild.members.me) : null;
            const sendFlag = channel?.isThread?.() ? F.SendMessagesInThreads : F.SendMessages;
            if (!perms?.has([F.ViewChannel, sendFlag])) continue;

            const rows = await withNames(guild, await top(guildId, week), POST_LIMIT);
            if (rows.length < MIN_PEOPLE) continue;

            // Erst merken, dann senden: lieber einmal keine Rangliste als stuendlich dieselbe.
            setGuildConfig(guildId, { weeklyTopPosted: week });
            await channel.send(buildTopMessage(rows, { lang, clientId: client.user.id, lastWeek: true, posted: true, embeds: perms.has(F.EmbedLinks) }));
            sent += 1;
        } catch (error) {
            console.warn(`Wochen-Rangliste nicht gesendet (Guild: ${guildId}): ${error?.message || error}`);
        }
    }
    if (sent) console.log(`🏆 Wochen-Rangliste auf ${sent} Servern gepostet`);
    await prune(nowMs);
    return sent;
}

module.exports = { weekStart, add, top, guildsOfWeek, prune, withNames, buildTopMessage, postWeekly };
