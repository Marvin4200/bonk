/**
 * Aufloesung nach dem Troll: eine oeffentliche Nachricht im Kanal des Befehls, sobald bei einer
 * Person alle Trolls vorbei sind ("Max wurde 23-mal verschoben"), mit Einladungs-Knopf.
 *
 * - Gezaehlt wird nur, was Discord wirklich ausgefuehrt hat. Ist nichts passiert, kommt nichts.
 * - Wer den Troll gestartet hat, steht NICHT drin: Die Antwort auf den Befehl sieht auch nur
 *   diese Person selbst.
 * - Trolls enden auf vielen Wegen (Zeit um, /presetstop, fehlende Rechte, Person geht). Statt
 *   jeden davon einzeln zu melden, schaut ein Takt nach, ob bei der Person noch etwas laeuft.
 * - Abschaltbar pro Server mit /reveal oder im Dashboard (guild_configs: trollReveal = false).
 */
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, PermissionsBitField, escapeMarkdown } = require("discord.js");
const { COLORS } = require("./designSystem");
const { inviteUrl } = require("./invite");
const { makeL } = require("./i18n");

const F = PermissionsBitField.Flags;
const TICK_MS = 2000;
// So viele Takte muss Ruhe sein, bevor aufgeloest wird: Ein Verschieben, das beim Stopp noch
// unterwegs war, zaehlt so mit.
const QUIET_TICKS = 2;
// Neue Zaehlungen bekommen etwas Vorlauf, falls Discord beim Start langsam antwortet.
const START_GRACE_TICKS = 3;
// So lange wartet eine fertige Aufloesung hoechstens auf andere im selben Kanal, die gerade
// ebenfalls enden (/elevator mit mehreren Zielen ergibt dann eine Nachricht statt drei).
const MAX_QUIET_TICKS = 4;

const isRevealEnabled = (config) => config?.trollReveal !== false;

function joinList(parts, word) {
    if (parts.length < 2) return parts.join("");
    return `${parts.slice(0, -1).join(", ")} ${word} ${parts[parts.length - 1]}`;
}

/** "**Max** wurde 23-mal verschoben und einmal stummgeschaltet" oder null, wenn nichts passiert ist. */
function describe(name, counts, lang) {
    const L = makeL(lang);
    const times = (n) => (n === 1 ? L("einmal", "once") : L(`${n}-mal`, n === 2 ? "twice" : `${n} times`));
    const parts = [];
    if (counts.moves) parts.push(L(`${times(counts.moves)} verschoben`, `moved ${times(counts.moves)}`));
    if (counts.visits) parts.push(L(`${times(counts.visits)} vom Geist besucht`, `visited ${times(counts.visits)} by a ghost`));
    if (counts.mutes) parts.push(L(`${times(counts.mutes)} stummgeschaltet`, `muted ${times(counts.mutes)}`));
    if (counts.deafs) parts.push(L(`${times(counts.deafs)} taub geschaltet`, `deafened ${times(counts.deafs)}`));
    if (counts.mirrors) parts.push(L("von Bonk nachgemacht", "copied by Bonk"));
    if (!parts.length) return null;
    const safeName = escapeMarkdown(String(name), { maskedLink: true });
    return L(`**${safeName}** wurde ${joinList(parts, "und")}`, `**${safeName}** was ${joinList(parts, "and")}`);
}

function buildRevealMessage(lines, lang, clientId, { embeds = true } = {}) {
    const L = makeL(lang);
    const title = L("🔨 Gebonkt!", "🔨 Bonked!");
    const text = lines.join("\n");
    const footer = L("Selbst trollen: /help · Rangliste: /top · Schutz: /claim und /shield", "Troll someone yourself: /help · Leaderboard: /top · Protection: /claim and /shield");
    const components = [new ActionRowBuilder().addComponents(
        new ButtonBuilder().setLabel(L("Bonk holen", "Get Bonk")).setStyle(ButtonStyle.Link).setURL(inviteUrl(clientId))
    )];
    // Der Name kommt vom Mitglied: nie jemanden anpingen.
    const base = { components, allowedMentions: { parse: [] } };
    if (!embeds) return { ...base, content: `**${title}**\n${text}` };
    return { ...base, embeds: [new EmbedBuilder().setColor(COLORS.TROLL).setTitle(title).setDescription(text).setFooter({ text: footer })] };
}

/**
 * @param {(key: string) => boolean} isActive  Laeuft bei dieser Person noch ein per Befehl gestarteter Troll?
 * @param {(session: object) => void} onFinished  Bekommt jede beendete Zaehlung (Wochen-Rangliste), auch wenn /reveal aus ist.
 */
function createTrollReveal({ client, getGuildConfig, getTrollKey, isActive, getGlobalStop = () => false, onFinished = () => {} }) {
    const sessions = new Map(); // trollKey -> { guildId, userId, channelId, name, lang, counts, quiet }
    let timer = null;

    /** Vor dem Start eines Trolls per Befehl aufrufen. Laeuft schon eine Zaehlung, geht sie weiter. */
    function open({ member, channelId, lang }) {
        const key = getTrollKey(member.guild.id, member.id);
        const running = sessions.get(key);
        if (running) {
            running.quiet = 0;
            return;
        }
        sessions.set(key, { guildId: member.guild.id, userId: member.id, channelId, name: member.displayName, lang, counts: {}, quiet: -START_GRACE_TICKS });
        if (!timer) timer = setInterval(tick, TICK_MS);
    }

    /** Zaehlt nur mit, wenn fuer die Person eine Zaehlung laeuft (nicht beim Rollen-Fahrstuhl). */
    function count(key, what) {
        const session = sessions.get(key);
        if (session) session.counts[what] = (session.counts[what] || 0) + 1;
    }

    function drop(key) {
        sessions.delete(key);
    }

    function tick() {
        // Notstopp: alles still beenden, ohne Nachrichten auf allen Servern.
        if (getGlobalStop()) sessions.clear();

        for (const [key, session] of sessions) session.quiet = isActive(key) ? 0 : session.quiet + 1;

        const groups = new Map();
        for (const [key, session] of sessions) {
            if (session.quiet < QUIET_TICKS) continue;
            const othersEnding = [...sessions.values()].some(s => s.channelId === session.channelId && s.quiet > 0 && s.quiet < QUIET_TICKS);
            if (othersEnding && session.quiet < MAX_QUIET_TICKS) continue;
            sessions.delete(key);
            onFinished(session);
            const groupKey = `${session.channelId}:${session.lang}`;
            groups.set(groupKey, [...(groups.get(groupKey) || []), session]);
        }
        for (const group of groups.values()) void post(group);

        if (sessions.size === 0 && timer) {
            clearInterval(timer);
            timer = null;
        }
    }

    async function post(group) {
        const { guildId, channelId, lang } = group[0];
        try {
            if (!isRevealEnabled(getGuildConfig(guildId))) return;
            const lines = group.map(s => describe(s.name, s.counts, s.lang)).filter(Boolean);
            if (!lines.length) return;

            const guild = client.guilds.cache.get(guildId);
            const channel = guild?.channels?.cache.get(channelId);
            const perms = channel && guild.members.me ? channel.permissionsFor(guild.members.me) : null;
            const sendFlag = channel?.isThread?.() ? F.SendMessagesInThreads : F.SendMessages;
            // Darf Bonk im Kanal nicht schreiben, faellt die Aufloesung still aus.
            if (!perms?.has([F.ViewChannel, sendFlag])) return;

            await channel.send(buildRevealMessage(lines, lang, client.user.id, { embeds: perms.has(F.EmbedLinks) }));
        } catch (error) {
            console.warn(`Aufloesung nicht gesendet (Guild: ${guildId}): ${error?.message || error}`);
        }
    }

    return { open, count, drop, sessions };
}

module.exports = { createTrollReveal, buildRevealMessage, describe, isRevealEnabled };
