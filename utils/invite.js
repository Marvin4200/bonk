/**
 * Einladungslink und die Rechte, um die Bonk dabei bittet.
 *
 * Nur, was die Troll-Befehle wirklich brauchen: Jedes weitere Recht schreckt beim Einladen ab.
 * /news braucht zusaetzlich eigene Rechte und holt sie sich erst, wenn jemand /news nutzt.
 * Gleicher Wert wie BOT_PERMISSIONS in web/src/lib/env.ts und wie der Standard-Einladungslink
 * der Discord-App (install_params) - bei Aenderungen alle drei anpassen.
 */
const { PermissionsBitField } = require("discord.js");

const F = PermissionsBitField.Flags;

const INVITE_PERMISSIONS = PermissionsBitField.resolve([
    F.ViewChannel,
    F.SendMessages,
    F.EmbedLinks,
    F.Connect,
    F.MoveMembers,     // /elevator
    F.MuteMembers,     // /mute
    F.DeafenMembers,   // /deafen
    F.ChangeNickname,  // /mirror
]);

function inviteUrl(clientId, extraPermissions = 0n) {
    const q = new URLSearchParams({
        client_id: clientId,
        permissions: (INVITE_PERMISSIONS | extraPermissions).toString(),
        scope: "bot applications.commands",
    });
    return `https://discord.com/oauth2/authorize?${q.toString()}`;
}

module.exports = { INVITE_PERMISSIONS, inviteUrl };
