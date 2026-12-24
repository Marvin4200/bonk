/**
 * Help-Seiten fuer /help und die Help-Buttons (help_setup, help_trolls, …).
 * Liegt hier zentral, damit Befehl und Buttons nicht auseinanderlaufen.
 */

const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const PRICING = require("./pricing");
const { makeL } = require("./i18n");
const { isRevealEnabled } = require("./trollReveal");
const { VOTE_URL, VOTE_SHIELDS } = require("./topggVotes");

// /help oeffnet die Troll-Seite: Bonk braucht keine Einrichtung mehr, also zuerst der Spass.
const PAGES = ["trolls", "shields", "setup", "other"];

function buildHelpEmbeds(lang, { config = {}, dashboardUrl, supportUrl } = {}) {
    const L = makeL(lang);
    const tier = PRICING.TIERS.pro; // Seit dem Wegfall von Premium gilt fuer alle die fruehere Pro-Stufe.
    const dur = (ms) => PRICING.formatDuration(ms, lang);
    // Beide Rollen sind freiwillig. Ohne Troll-Rolle duerfen alle trollen.
    const trollRoleLine = config.trollRoleId
        ? L(`**Troll-Rolle:** <@&${config.trollRoleId}> – nur sie darf trollen`, `**Troll role:** <@&${config.trollRoleId}> – only this role can troll`)
        : L("**Troll-Rolle:** keine – alle dürfen trollen", "**Troll role:** none – everyone can troll");
    // Die Auto-Move-Rolle (/setrole) steht hier nur, wenn sie gesetzt ist: als Hinweis, was sie
    // tut und wie man sie wieder ausschaltet. Beworben wird sie nicht mehr.
    const autoMoveLine = config.roleId
        ? L(`\n**Auto-Move-Rolle:** <@&${config.roleId}> – wer sie hat, wird im Voice dauerhaft verschoben. Ausschalten: \`/setrole\` ohne Rolle`,
            `\n**Auto-move role:** <@&${config.roleId}> – anyone with it gets moved around in voice permanently. Turn off: \`/setrole\` without a role`)
        : "";

    return {
        setup: new EmbedBuilder()
            .setColor(0x5865F2)
            .setTitle(L("⚙️ EINSTELLUNGEN (freiwillig)", "⚙️ SETTINGS (optional)"))
            .setDescription(L("Bonk läuft ohne Einrichtung. Standardmäßig dürfen alle trollen, Admins können das hier anpassen.",
                "Bonk works without any setup. By default everyone can troll, and admins can change that here."))
            .addFields(
                {
                    name: L("🔐 /settrollrole @rolle", "🔐 /settrollrole @role"),
                    value: L("Nur diese Rolle darf Troll-Befehle nutzen\nOhne Rolle aufgerufen: wieder alle\n*(nur Admins)*",
                        "Only this role can use troll commands\nRun without a role: everyone again\n*(admin-only)*"),
                },
                {
                    name: L("🔨 /reveal an/aus", "🔨 /reveal on/off"),
                    value: L("Nach einem Troll schreibt Bonk in den Kanal, was passiert ist, und montags die Rangliste der letzten Woche\n*(nur Admins)*", "After a troll, Bonk posts what happened in the channel, plus last week's leaderboard on Mondays\n*(admin-only)*"),
                },
                {
                    name: "✅ /setup",
                    value: L("Prüft, ob Bonk alle Rechte hat", "Checks that Bonk has all permissions"),
                },
                {
                    name: "📰 /news",
                    value: L("Neuigkeiten zu Bonk in einem Kanal deines Servers\n*(nur Admins)*", "Bonk news in a channel of your server\n*(admin-only)*"),
                },
                {
                    name: L("📋 Aktuell", "📋 Current"),
                    value: trollRoleLine + autoMoveLine + (isRevealEnabled(config)
                        ? L("\n**Auflösung nach dem Troll:** an", "\n**Reveal after a troll:** on")
                        : L("\n**Auflösung nach dem Troll:** aus", "\n**Reveal after a troll:** off")),
                }
            ),
        trolls: new EmbedBuilder()
            .setColor(0xED4245)
            .setTitle(L("😈 TROLL-BEFEHLE", "😈 TROLL COMMANDS"))
            .setDescription(config.trollRoleId
                ? L(`Der ganze Spaß! Auf diesem Server nur mit <@&${config.trollRoleId}>.`, `All the fun stuff! On this server only with <@&${config.trollRoleId}>.`)
                : L("Der ganze Spaß! Das Ziel muss in einem Voice-Kanal sein.", "All the fun stuff! The target has to be in a voice channel."))
            .addFields(
                { name: "🚀 /elevator @user", value: L("Schickt bis zu 3 Leute zufällig durch die Voice-Channels", "Moves up to 3 users randomly through voice channels") },
                { name: "👻 /ghost @user", value: L(`Spukt ${dur(tier.trollDurationMs)} lang um jemanden herum`, `Haunts someone for ${dur(tier.trollDurationMs)}`) },
                { name: "🔇 /mute @user", value: L(`Zufällige Mute-Schübe für ${dur(tier.trollDurationMs)}`, `Random mute bursts for ${dur(tier.trollDurationMs)}`) },
                { name: "🪞 /mirror @user", value: L(`Spiegelt jemanden ${dur(tier.trollDurationMs)} lang`, `Mirrors someone for ${dur(tier.trollDurationMs)}`) },
                { name: "📞 /deafen @user", value: L(`Zufällige Taub-Schübe für ${dur(tier.trollDurationMs)}`, `Random deafen bursts for ${dur(tier.trollDurationMs)}`) },
                { name: "💥 /preset full @user", value: L("Alle Trolls auf einmal!", "Activate ALL trolls at once!") },
                { name: "🎲 /preset random @user", value: L("2–3 zufällige Trolls", "Activate 2–3 random trolls") },
                { name: "🏆 /top", value: L("Wer wurde diese Woche am meisten gebonkt?", "Who got bonked the most this week?") },
                { name: "🛑 /presetstop @user", value: L("Stoppt sofort alle Trolls", "Stop ALL trolls immediately") },
                { name: "✍️ /settrollmessage", value: L("Eigene Nachricht beim Troll-Start", "Custom message shown when you start a troll") },
                { name: "🎨 /trollcolor", value: L("Eigene Farbe für deine Troll-Embeds", "Custom colour for your troll embeds") }
            ),
        shields: new EmbedBuilder()
            .setColor(0x00FFFF)
            .setTitle(L("🛡️ SHIELD-SYSTEM (kostenloser Schutz!)", "🛡️ SHIELD SYSTEM (free protection!)"))
            .setDescription(L("Schütz dich vor Trolls!", "Protect yourself from trolling!"))
            .addFields(
                {
                    name: "🎁 /claim",
                    value: L(
                        `Ein kostenloses Shield alle ${dur(tier.shieldClaimCooldownMs)}\n+${tier.monthlyBonusShields} Bonus-Shields pro Monat\n💎 Booster des Support-Servers: +10 Bonus-Shields pro Monat`,
                        `A free shield every ${dur(tier.shieldClaimCooldownMs)}\n+${tier.monthlyBonusShields} bonus shields per month\n💎 Support server boosters: +10 bonus shields per month`
                    ),
                },
                { name: L("⭐ Voten", "⭐ Vote"), value: L(`${VOTE_SHIELDS} Shields für jeden [Vote bei top.gg](${VOTE_URL})`, `${VOTE_SHIELDS} shields for every [vote on top.gg](${VOTE_URL})`) },
                { name: "🛡️ /shield", value: L(`Schützt dich ${dur(tier.shieldDurationMs)} lang`, `Protects you for ${dur(tier.shieldDurationMs)}`) },
                { name: "📊 /checkshield", value: L("Zeigt deinen Shield-Status und Vorrat", "Check your shield status & inventory") },
                {
                    name: L("💡 So funktionieren Shields", "💡 How shields work"),
                    value: L("✅ Aktives Shield = du kannst nicht getrollt werden\n✅ Lädt sich kostenlos wieder auf",
                        "✅ Active shield = you can't be trolled\n✅ Recharges for free"),
                }
            ),
        other: new EmbedBuilder()
            .setColor(0x57F287)
            .setTitle(L("📊 WEITERE BEFEHLE", "📊 OTHER COMMANDS"))
            .addFields(
                { name: "📊 /status [user]", value: L("Bot-Status und aktive Trolls, optional für einen Nutzer", "Bot status and active trolls, optionally for one user") },
                { name: "🔔 /notifysettings", value: L("DM, wenn du getrollt wirst (an/aus)", "DM when you're being trolled (on/off)") },
                { name: "🌐 /dashboard", value: L("Links zum Dashboard", "Dashboard links") },
                { name: "📨 /invite", value: L("Bonk auf deinen Server holen", "Add Bonk to your server") },
                { name: "🌐 Dashboard", value: L(`[Bonk-Dashboard öffnen](${dashboardUrl}/)`, `[Open the Bonk dashboard](${dashboardUrl}/)`) },
                { name: L("💬 Support-Server", "💬 Support server"), value: supportUrl }
            ),
    };
}

function buildHelpButtons(lang, dashboardUrl) {
    const L = makeL(lang);
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("help_trolls").setLabel("😈 Trolls").setStyle(ButtonStyle.Danger),
        new ButtonBuilder().setCustomId("help_shields").setLabel("🛡️ Shields").setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId("help_setup").setLabel(L("⚙️ Einstellungen", "⚙️ Settings")).setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId("help_other").setLabel(L("📊 Weiteres", "📊 Other")).setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setLabel("🌐 Dashboard").setStyle(ButtonStyle.Link).setURL(`${dashboardUrl}/`)
    );
}

module.exports = { PAGES, buildHelpEmbeds, buildHelpButtons };
