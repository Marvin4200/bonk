/**
 * Votes bei top.gg: Pruefung und Auswertung der Webhooks (Format v1, https://docs.top.gg/webhooks/overview.md).
 *
 * top.gg signiert jede Anfrage: Header "x-topgg-signature: t=<Unix-Sekunden>,v1=<hex>",
 * HMAC-SHA256 ueber "<t>.<roher Body>" mit dem Schluessel aus dem top.gg-Dashboard (whs_...).
 * Der liegt als TOPGG_WEBHOOK_AUTH in der .env.
 */
const crypto = require("crypto");
const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const notificationManager = require("./notificationManager");

const VOTE_URL = "https://top.gg/bot/1487187616674611321/vote";
const VOTE_SHIELDS = 2;
const MAX_AGE_SECONDS = 5 * 60;

/** null, wenn die Signatur stimmt, sonst der Grund (fuer das Log, ohne Geheimnisse). */
function signatureProblem({ rawBody, header, secret, nowMs = Date.now() }) {
    if (!secret) return "TOPGG_WEBHOOK_AUTH fehlt";
    if (!header) return "keine Signatur (x-topgg-signature)";
    if (!rawBody) return "kein JSON-Body";
    const parts = Object.fromEntries(String(header).split(",").map(part => {
        const at = part.indexOf("=");
        return [part.slice(0, at).trim(), part.slice(at + 1).trim()];
    }));
    if (!/^\d+$/.test(parts.t || "") || !/^[0-9a-f]{64}$/i.test(parts.v1 || "")) return "Signatur unlesbar";
    const expected = crypto.createHmac("sha256", secret).update(`${parts.t}.`).update(rawBody).digest();
    if (!crypto.timingSafeEqual(expected, Buffer.from(parts.v1, "hex"))) return "Signatur falsch (Schluessel passt nicht)";
    if (Math.abs(nowMs / 1000 - Number(parts.t)) > MAX_AGE_SECONDS) return "Signatur zu alt";
    return null;
}

/**
 * Liest einen geprueften Webhook.
 * @returns {{ kind: "vote", voteId: string, userId: string, expiresAt: number|null } | { kind: "test" } | { kind: "ignored", reason: string }}
 */
function parseVoteEvent(body, botId) {
    const data = body?.data;
    if (body?.type === "webhook.test") return { kind: "test" };
    if (body?.type !== "vote.create") return { kind: "ignored", reason: `Ereignis ${String(body?.type).slice(0, 40)}` };
    if (String(data?.project?.platform_id) !== String(botId)) return { kind: "ignored", reason: "Vote fuer ein anderes Projekt" };
    // data.user.id ist die top.gg-ID, die Discord-ID steht in platform_id.
    const userId = String(data?.user?.platform_id || "");
    const voteId = String(data?.id || "");
    if (!/^\d{15,25}$/.test(userId) || !voteId) return { kind: "ignored", reason: "Vote ohne Discord-ID oder Vote-ID" };
    const expiresAt = Date.parse(data.expires_at);
    return { kind: "vote", voteId, userId, expiresAt: Number.isFinite(expiresAt) ? expiresAt : null };
}

/** Knopf unter der Dankes-DM: schaltet nur diese DMs ab (oder wieder an), die Shields gibt es weiter. */
function buildVoteDmButton(enabled) {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(enabled ? "votedm:off" : "votedm:on")
            .setLabel(enabled ? "Turn off vote DMs" : "Turn on vote DMs")
            .setEmoji(enabled ? "🔕" : "🔔")
            .setStyle(ButtonStyle.Secondary)
    );
}

/** Klick auf den Knopf: Einstellung merken und den Knopf in derselben Nachricht umdrehen. */
async function handleVoteDmButton(interaction) {
    const enabled = interaction.customId === "votedm:on";
    notificationManager.setVoteDm(interaction.user.id, enabled);
    await interaction.update({ components: [buildVoteDmButton(enabled)] });
}

/** Dankes-DM. Zweisprachig, weil Bonk bei einem Vote die Discord-Sprache der Person nicht kennt. */
function buildVoteThanks({ total, expiresAt }) {
    const at = expiresAt ? `<t:${Math.floor(expiresAt / 1000)}:R>` : null;
    return {
        embeds: [{
            color: 0xFFD700,
            title: "⭐ Danke fürs Voten! · Thanks for voting!",
            description: [
                `🇩🇪 Du bekommst **${VOTE_SHIELDS} Shields** und hast jetzt **${total}**. Mit \`/shield\` schützt du dich vor Trolls.${at ? ` Wieder voten: ${at}` : ""}`,
                `🇬🇧 You get **${VOTE_SHIELDS} shields** and now have **${total}**. Use \`/shield\` to protect yourself from trolls.${at ? ` Vote again: ${at}` : ""}`,
            ].join("\n\n"),
        }],
        components: [buildVoteDmButton(true)],
    };
}

module.exports = { VOTE_URL, VOTE_SHIELDS, signatureProblem, parseVoteEvent, buildVoteThanks, handleVoteDmButton };
