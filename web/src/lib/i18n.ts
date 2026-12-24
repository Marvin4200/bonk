import { cookies, headers } from 'next/headers';

/**
 * Deutsch und Englisch. Ausdrueckliche Wahl (Cookie) gewinnt, sonst die Browser-Sprache.
 * Alles, was nicht Deutsch ist, bekommt Englisch.
 */
export const LANGS = ['de', 'en'] as const;
export type Lang = (typeof LANGS)[number];
export const LANG_COOKIE = 'bonk_lang';

const de = {
  nav: {
    features: 'Funktionen', commands: 'Befehle', dashboard: 'Dashboard', login: 'Einloggen', logout: 'Abmelden',
    invite: 'Bonk einladen', language: 'Sprache', menu: 'Menü', skip: 'Zum Inhalt springen',
    privacy: 'Datenschutz', terms: 'Nutzungsbedingungen', support: 'Support-Server', product: 'Bonk', legal: 'Rechtliches',
    tagline: 'Der Discord-Bot für Chaos im Sprachkanal.', by: 'Ein Projekt von', servers: 'Meine Server',
  },
  landing: {
    eyebrow: 'Kostenloser Discord-Fun-Bot',
    title: 'Chaos für deinen Sprachkanal.',
    sub: 'Bonk schickt deine Freunde per Fahrstuhl durch die Voice-Channels, lässt es spuken, schaltet zufällig stumm und spiegelt Namen. Mit Shields zum Schutz und einem Dashboard im Browser.',
    primary: 'Zu Discord hinzufügen', secondary: 'Dashboard öffnen',
    stats: { servers: 'Server', users: 'Nutzer erreicht', trolls: 'Trolls gestartet' },
    featuresTitle: 'Was Bonk kann', featuresSub: 'Wenige Befehle, dafür richtig gut. Alles kostenlos, ohne Premium.',
    features: [
      ['🚀', 'Elevator', 'Schickt bis zu drei Leute gleichzeitig zufällig durch die Sprachkanäle.'],
      ['👻', 'Ghost', 'Der Bot spukt zehn Minuten lang um jemanden herum.'],
      ['🔇', 'Stille Post', 'Zufällige, kurze Mute-Schübe. Niemand weiß, warum.'],
      ['📞', 'Tote Leitung', 'Wie Stille Post, nur dass man plötzlich nichts mehr hört.'],
      ['🪞', 'Mirror', 'Der Bot übernimmt den Namen seines Opfers.'],
      ['💥', 'Presets', 'Alle Effekte auf einmal oder ein zufälliger Mix.'],
      ['🛡️', 'Shields', 'Shields gibt es regelmäßig mit /claim und für jeden Vote bei top.gg. /shield schützt dich.'],
      ['🎨', 'Dein Stil', 'Eigene Troll-Nachricht und Embed-Farbe für alle.'],
    ],
    stepsTitle: 'In drei Schritten startklar',
    steps: [
      ['Einladen', 'Bonk mit einem Klick auf deinen Server holen.'],
      ['Loslegen', 'Im Sprachkanal /elevator @freund ausprobieren. Einrichten musst du nichts.'],
      ['Wer darf trollen?', 'Standardmäßig alle. Mit /settrollrole oder im Dashboard beschränkst du es auf eine Rolle.'],
    ],
    fairTitle: 'Fair bleibt es trotzdem',
    fair: 'Die Spaß-Befehle sind für Runden gedacht, in denen alle einverstanden sind. Wer nicht getrollt werden will, aktiviert ein Shield, und Admins können festlegen, wer überhaupt trollen darf.',
    ctaTitle: 'Bereit für etwas Chaos?', ctaSub: 'Kostenlos, ohne Abo, ohne Einrichtung startklar.',
  },
  commands: {
    title: 'Befehle', sub: 'Alle Befehle von Bonk auf einen Blick.',
    groups: { trolls: 'Trolls', shields: 'Shields', setup: 'Einrichtung', info: 'Info' },
    list: {
      elevator: 'Schickt bis zu 3 Leute zufällig durch die Voice-Channels.',
      ghost: 'Lässt es eine Weile um jemanden spuken.',
      mute: 'Schaltet jemanden eine Weile zufällig stumm.',
      deafen: 'Macht jemanden eine Weile zufällig taub.',
      mirror: 'Der Bot spiegelt jemanden eine Weile.',
      preset: 'Volle Attacke oder zufälliger Mix aus mehreren Trolls.',
      presetstop: 'Stoppt sofort alle Trolls bei einer Person.',
      settrollmessage: 'Eigene Nachricht, wenn du einen Troll startest.',
      trollcolor: 'Eigene Farbe für deine Troll-Embeds.',
      claim: 'Holt dir regelmäßig ein kostenloses Shield.',
      shield: 'Aktiviert ein Shield, du bist eine Weile immun.',
      checkshield: 'Zeigt deinen Shield-Status und Vorrat.',
      settrollrole: 'Beschränkt Troll-Befehle auf eine Rolle. Ohne Rolle dürfen wieder alle (Admins).',
      setrole: 'Dauer-Fahrstuhl: Wer diese Rolle hat, wird im Voice ständig verschoben. Ohne Rolle aufgerufen: aus (Admins).',
      reveal: 'Nach einem Troll schreibt Bonk in den Kanal, was passiert ist, und montags die Rangliste der letzten Woche. Hier schaltest du das an oder aus (Admins).',
      setup: 'Prüft Einrichtung und fehlende Rechte.',
      help: 'Zeigt alle Befehle.',
      status: 'Aktive Trolls auf dem Server oder bei einer Person.',
      notifysettings: 'DM, wenn du getrollt wirst (an/aus).',
      dashboard: 'Links zum Dashboard.',
      top: 'Zeigt, wer auf dem Server diese Woche am meisten gebonkt wurde.',
      invite: 'Einladungslink für Bonk.',
      serverinfo: 'Server-Statistiken und Bot-Rechte.',
    },
  },
  dash: {
    servers: 'Deine Server', serversSub: 'Server, die du verwalten darfst. Wähle einen aus oder lade Bonk ein.',
    manage: 'Verwalten', addBot: 'Einladen', noServers: 'Du verwaltest noch keinen Server. Du brauchst dort Admin-Rechte oder „Server verwalten“.',
    members: 'Mitglieder', back: 'Alle Server', shields: 'Deine Shields', shieldActive: 'Shield aktiv bis {time}', shieldInactive: 'Kein Shield aktiv',
    nav: { overview: 'Übersicht', settings: 'Einstellungen', stats: 'Statistiken' },
    overviewTitle: 'Übersicht',
    setup: 'Einrichtung', setupDone: '{done} von {total} erledigt',
    checks: {
      trollRole: ['Wer darf trollen?', 'Nur die Rolle {name}.', 'Alle. Eine Troll-Rolle ist nicht gesetzt.'],
      moveMembers: ['Mitglieder verschieben', 'Für /elevator'],
      connect: ['Verbinden', 'Für /elevator'],
      muteMembers: ['Mitglieder stummschalten', 'Für /mute'],
      deafenMembers: ['Mitglieder taub schalten', 'Für /deafen'],
      changeNickname: ['Spitznamen ändern', 'Für /mirror'],
    },
    fix: 'Beheben',
    activeTrolls: 'Aktive Trolls', activeNone: 'Gerade läuft nichts.', activeSome: '{n} Trolls laufen gerade.',
    voiceChannels: 'Voice-Kanäle', commandsUsed: 'Befehle (gesamt)',
    settingsTitle: 'Einstellungen', save: 'Speichern', saved: 'Gespeichert.', saveFailed: 'Speichern hat nicht geklappt.', none: '– keine –',
    sameRole: 'Troll-Rolle und Auto-Move-Rolle müssen verschiedene Rollen sein. Sonst würden genau die Leute dauerhaft verschoben, die trollen dürfen.',
    roles: {
      trollRoleId: ['Troll-Rolle', 'Optional: Nur Mitglieder mit dieser Rolle dürfen Troll-Befehle nutzen. Ohne Rolle dürfen alle.'],
      roleId: ['Auto-Move-Rolle', 'Optional: Wer diese Rolle hat, wird im Voice dauerhaft herumgeschoben, bis die Rolle wieder weg ist. „– keine –“ schaltet das aus.'],
      adminRoleId: ['Dashboard-Admin-Rolle', 'Mitglieder mit dieser Rolle dürfen dieses Dashboard für den Server öffnen. Owner und Admins dürfen immer.'],
    },
    reveal: ['Auflösung nach dem Troll', 'Bonk schreibt am Ende in den Kanal, was passiert ist, zum Beispiel „Max wurde 23-mal verschoben“. Wer den Troll gestartet hat, steht nicht dabei. Montags kommt dazu die Rangliste der letzten Woche.'],
    on: 'An', off: 'Aus',
    statsTitle: 'Statistiken', topCommands: 'Meistgenutzte Befehle', noData: 'Noch keine Daten.',
    voiceTitle: 'Voice-Zeit (30 Tage)', hours: '{h} Std. {m} Min.', sessions: '{n} Sitzungen', uses: '{n}×',
    noAccess: 'Kein Zugriff auf diesen Server.', notFound: 'Bonk ist nicht auf diesem Server.',
  },
  legal: { updated: 'Stand', authoritative: '' },
  errors: { login: 'Login hat nicht geklappt. Bitte versuch es noch einmal.', setup: 'Login ist gerade nicht eingerichtet.' },
};

type Dict = typeof de;

const en: Dict = {
  nav: {
    features: 'Features', commands: 'Commands', dashboard: 'Dashboard', login: 'Log in', logout: 'Log out',
    invite: 'Invite Bonk', language: 'Language', menu: 'Menu', skip: 'Skip to content',
    privacy: 'Privacy', terms: 'Terms', support: 'Support server', product: 'Bonk', legal: 'Legal',
    tagline: 'The Discord bot for chaos in voice chat.', by: 'A project by', servers: 'My servers',
  },
  landing: {
    eyebrow: 'Free Discord fun bot',
    title: 'Chaos for your voice chat.',
    sub: 'Bonk sends your friends up and down the voice channels, haunts them, mutes them at random and steals their names. With shields for protection and a dashboard in your browser.',
    primary: 'Add to Discord', secondary: 'Open dashboard',
    stats: { servers: 'servers', users: 'users reached', trolls: 'trolls started' },
    featuresTitle: 'What Bonk does', featuresSub: 'A few commands, done properly. All free, no premium.',
    features: [
      ['🚀', 'Elevator', 'Sends up to three people randomly through the voice channels at once.'],
      ['👻', 'Ghost', 'The bot haunts someone for ten minutes.'],
      ['🔇', 'Silent Post', 'Short random mute bursts. Nobody knows why.'],
      ['📞', 'Deafen', 'Like Silent Post, except suddenly you hear nothing.'],
      ['🪞', 'Mirror', 'The bot takes over its victim’s name.'],
      ['💥', 'Presets', 'Every effect at once or a random mix.'],
      ['🛡️', 'Shields', 'Get shields regularly with /claim and for every vote on top.gg. /shield protects you.'],
      ['🎨', 'Your style', 'Custom troll message and embed colour for everyone.'],
    ],
    stepsTitle: 'Ready in three steps',
    steps: [
      ['Invite', 'Add Bonk to your server in one click.'],
      ['Go', 'Try /elevator @friend in a voice channel. There is nothing to set up.'],
      ['Who can troll?', 'Everyone by default. Use /settrollrole or the dashboard to limit it to one role.'],
    ],
    fairTitle: 'Still fair',
    fair: 'The fun commands are meant for groups where everyone is on board. Anyone who doesn’t want to be trolled turns on a shield, and admins can decide who is allowed to troll at all.',
    ctaTitle: 'Ready for some chaos?', ctaSub: 'Free, no subscription, ready without any setup.',
  },
  commands: {
    title: 'Commands', sub: 'All of Bonk’s commands at a glance.',
    groups: { trolls: 'Trolls', shields: 'Shields', setup: 'Setup', info: 'Info' },
    list: {
      elevator: 'Sends up to 3 people randomly through the voice channels.',
      ghost: 'Haunts someone for a while.',
      mute: 'Randomly mutes someone for a while.',
      deafen: 'Randomly deafens someone for a while.',
      mirror: 'The bot mirrors someone for a while.',
      preset: 'Full attack or a random mix of several trolls.',
      presetstop: 'Stops all trolls on someone immediately.',
      settrollmessage: 'Custom message when you start a troll.',
      trollcolor: 'Custom colour for your troll embeds.',
      claim: 'Get a free shield regularly.',
      shield: 'Activates a shield, you’re immune for a while.',
      checkshield: 'Shows your shield status and inventory.',
      settrollrole: 'Limits troll commands to one role. Without a role, everyone can again (admins).',
      setrole: 'Permanent elevator: anyone with this role keeps getting moved around in voice. Run without a role: off (admins).',
      reveal: 'After a troll, Bonk posts what happened in the channel, plus last week’s leaderboard on Mondays. This turns it on or off (admins).',
      setup: 'Checks the setup and missing permissions.',
      help: 'Shows all commands.',
      status: 'Active trolls on the server or for one person.',
      notifysettings: 'DM when you’re being trolled (on/off).',
      dashboard: 'Dashboard links.',
      top: 'Shows who got bonked the most on the server this week.',
      invite: 'Invite link for Bonk.',
      serverinfo: 'Server stats and bot permissions.',
    },
  },
  dash: {
    servers: 'Your servers', serversSub: 'Servers you can manage. Pick one or invite Bonk.',
    manage: 'Manage', addBot: 'Invite', noServers: 'You don’t manage any server yet. You need admin or “Manage Server” there.',
    members: 'members', back: 'All servers', shields: 'Your shields', shieldActive: 'Shield active until {time}', shieldInactive: 'No active shield',
    nav: { overview: 'Overview', settings: 'Settings', stats: 'Statistics' },
    overviewTitle: 'Overview',
    setup: 'Setup', setupDone: '{done} of {total} done',
    checks: {
      trollRole: ['Who can troll?', 'Only the role {name}.', 'Everyone. No troll role is set.'],
      moveMembers: ['Move Members', 'Needed for /elevator'],
      connect: ['Connect', 'Needed for /elevator'],
      muteMembers: ['Mute Members', 'Needed for /mute'],
      deafenMembers: ['Deafen Members', 'Needed for /deafen'],
      changeNickname: ['Change Nickname', 'Needed for /mirror'],
    },
    fix: 'Fix',
    activeTrolls: 'Active trolls', activeNone: 'Nothing running right now.', activeSome: '{n} trolls are running.',
    voiceChannels: 'Voice channels', commandsUsed: 'Commands (total)',
    settingsTitle: 'Settings', save: 'Save', saved: 'Saved.', saveFailed: 'Could not save.', none: '– none –',
    sameRole: 'The troll role and the auto-move role have to be different roles. Otherwise the very people who are allowed to troll would get moved around permanently.',
    roles: {
      trollRoleId: ['Troll role', 'Optional: only members with this role can use troll commands. Without a role, everyone can.'],
      roleId: ['Auto-move role', 'Optional: anyone with this role gets moved around in voice permanently, until the role is removed. “– none –” turns it off.'],
      adminRoleId: ['Dashboard admin role', 'Members with this role can open this dashboard for the server. Owners and admins always can.'],
    },
    reveal: ['Reveal after a troll', 'At the end, Bonk posts what happened in the channel, for example “Max was moved 23 times”. It doesn’t say who started the troll. On Mondays there’s also last week’s leaderboard.'],
    on: 'On', off: 'Off',
    statsTitle: 'Statistics', topCommands: 'Most used commands', noData: 'No data yet.',
    voiceTitle: 'Voice time (30 days)', hours: '{h}h {m}m', sessions: '{n} sessions', uses: '{n}×',
    noAccess: 'You don’t have access to this server.', notFound: 'Bonk isn’t on this server.',
  },
  legal: { updated: 'Last updated', authoritative: 'The German version of this page is authoritative.' },
  errors: { login: 'Login didn’t work. Please try again.', setup: 'Login isn’t configured right now.' },
};

const DICTS: Record<Lang, Dict> = { de, en };

export async function getLang(): Promise<Lang> {
  const chosen = (await cookies()).get(LANG_COOKIE)?.value;
  if (chosen === 'de' || chosen === 'en') return chosen;
  const accept = ((await headers()).get('accept-language') ?? '').toLowerCase();
  return accept.split(',')[0]?.trim().startsWith('de') ? 'de' : 'en';
}

export async function getDict(): Promise<{ d: Dict; lang: Lang }> {
  const lang = await getLang();
  return { d: DICTS[lang], lang };
}

/** "{n} Trolls" + { n: 3 } → "3 Trolls" */
export const fill = (text: string, vars: Record<string, string | number>): string =>
  text.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
