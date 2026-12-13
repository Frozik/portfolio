# Smart Dialer

A default dialer for Android with the call filter of [Calls Filter](../calls-filter/README.md)
inside it — the filter by the caller's name from the network included. Android hands the name only
to the default dialer's in-call service, never to a call-screening service, so the filter has to
live in the dialer.

Native: Kotlin and Jetpack Compose, one Gradle build here; the decision engine is
[`libs/call-filter-core`](../../libs/call-filter-core), shared with Calls Filter. Installed with
`adb install` only.

**Status:** stage 1 begun. Stage 0 (the module graph, skins, the database, the test phone line, the
name probe) is done; the call path runs: an incoming call is checked silently, then rings with the
phone's ringtone and vibration from the in-call service, and shows on the call screen; outside a
call the app has its two tabs — Home with the call log, and the keypad; emergency calls and the time
before the first unlock after a reboot are covered.

## The call path

Each call is a session — a pure state machine (`feature/call/domain/CallSession`) fed Telecom's
callbacks, the filter's answer, its deadlines and the user's keys; what it decides comes out as
effects that `CallSessions` carries out through ports. An incoming call starts silent while the
gate decides (300 ms at most: a gate that hangs or throws lets the call ring), and may wait for the
caller's name — never past 3 s from the call's creation, never when a headset, a car, a second call
or an emergency callback would make the wait harmful. The deadlines run on the main looper apart
from everything a stuck filter could hold, on the monotonic clock, with a partial wakelock
(`sd:delayed`) while the call waits; a deadline missed in deep sleep is caught up on the next event.

While calls live, the in-call service runs as a `phoneCall` foreground service with one call-style
notification, derived from the calls: a ringing call takes the screen (full-screen intent), a silent
one is a heads-up, one Do Not Disturb holds back is a quiet line; in the Do Not Disturb mode that
mutes calls the notification itself rings on the ringtone's channel. Telecom says whether Do Not
Disturb holds a call back only to a dialer that may read contacts — the dialer role grants it.

An uncaught exception while a call lives ends the process at once, without the system's «app has
stopped» dialog (which would keep the process — and the call — hanging for minutes): Telecom then
hands the call to the system's dialer, and the crash is noted in the diagnostics.

The gate belongs to `feature/screening`; the call path only declares the port, and `:app` connects
the two. Each call ends in one row of the filter's journal of decisions (`screening_ledger`, keyed by
the call's creation time, 90 days): the verdict, who checked it first, whether the phone was still
locked, how long it waited for the name, how long it rang and how it ended.

The call screen (`feature/call/presentation/InCallActivity`) opens over the lock screen and wakes
it: a ringing call's full-screen intent opens it when the screen is off or locked, and a tap on the
heads-up when it is not. «Answer» on the heads-up opens it too and answers as it opens; «Decline»
only turns the call down. It shows the call in front — a ringing one first, then the one talked
on — with the others behind it; a call the filter still checks is never shown. Answer and decline
are a sideways swipe of one handle (accessibility actions for both), «Message» turns the call down
with one of the phone's quick replies; talking, the tray holds the tones keypad, mute, the speaker
and «More» — add a call (the keypad opens; Telecom holds the call talked on), merge two calls into a
conference, hold — and the red capsule hangs up. With a wired or Bluetooth headset the speaker button
becomes «Audio», a choice of where the sound goes. A conference shows as one call; a call waiting
behind the one in front is a plate that brings it back. At the ear the proximity sensor darkens the screen.
It leaves once no call is left; «call ended» stays only while the screen is on display.

A call Telecom hands over already talked on (a conference, a call held when the dialer took the
role) is not screened and makes no sound; a call that comes while another is talked on plays the
call-waiting tone in the earpiece instead of the ringtone. A caller's contact rings with its own
ringtone (`CUSTOM_RINGTONE`), read with the player as the call arrives; a contact set to «None»
rings with the vibration alone; an unreadable one falls back to the phone's ringtone.

Until the filter's rules arrive the gate passes every call. The test builds (`debug`, `e2e`) can
hold callers for their name (`DebugNameHold`, set by the e2e channel's `hold-name`), so the wait is
tried on the emulator; release builds do not contain it.

## Outside a call

One activity, two tabs on Navigation 3: Home (the call log) and the keypad; a number's history opens
over the tab. Home is the root, so «Back» from the keypad comes home. A `tel:` link (`DIAL`) opens the
keypad with its number.

- **Keypad** (`feature/dialpad`): digits, `*` and `#`, a long press on zero for the plus, a long
  press on the backspace to clear. Each key plays its tone while held when the user's «Dial pad
  tones» is on and the ringer is not silenced, and taps like a keyboard. «Call» with nothing dialled
  brings back the last number called, as Google's dialer does; a call placed empties the field. The
  call goes through `TelecomManager.placeCall`; the in-call service opens the call screen, which
  asks for a SIM when Telecom does.
- **Search** (`feature/search`): the contacts' numbers, read whole into memory and again on each
  change. The keypad lists the contacts its keys spell — any word of the name, on the letters printed
  on the keys, Latin and Cyrillic both — or whose number holds the digits, favourites first, the part
  matched in the accent colour, with «Create contact» under them. Home's search field finds a name by
  the start of any word, or a number by its digits, and offers to call a typed number. The keypad
  and the search are two features; `:app` hands the search's matches to the keypad's own port.
- **Call log** (`feature/calllog`): the phone's `CallLog`, read again on each change, newest 500;
  split into today, yesterday and earlier, calls from one number in a row on one day folded into one
  line with their count. «All» or «Missed»; a tap opens a line on «Send a message» and «History», the
  handset calls back. The history lists every call with the number, with how long each lasted.
  Each logged number is looked up in the contacts (`PhoneLookup`, again when the contacts change):
  the name, the kind of the number that called («Mobile», «Work»), the photo and the contact's card,
  which a tap on the avatar opens in the phone's contacts app — the log's own cached columns go stale
  and are often empty. Search and the keypad's matches show the photos too.
- **Contacts** (`feature/contacts`): the third tab — «Create contact» and every contact with a number
  under the phone book's letters (`phonebook_label`, so Cyrillic files under its own letters); the
  favourites strip over the call log (starred contacts in their `PINNED` order, «Add» through the
  contacts picker, a long press to open or remove); the contact's own card, opened from the tab, a
  log row's avatar, the history's header or a search result: photo, name, four pills (call,
  message, video — off until video calls — and e-mail), the numbers with their kinds and a long-press
  menu (copy, edit before call, default number), e-mails, addresses, dates, sites, the note, the last
  call, where the contact is kept. «Call» with several numbers and no default asks which, «Always»
  makes the chosen one the default in the phone book (`IS_SUPER_PRIMARY`); the star is written to
  the phone book too, so other apps and «Do not disturb» see it. Editing goes to the contacts app's
  editor.
- **The filter's rules** (`feature/screening`): Smart Dialer takes the ruleset Calls Filter publishes
  (`content://io.github.frozik.callsfilter.export`, readable only by an app signed with the same key)
  each time it opens and after each screened call, and keeps it in device-protected storage, so it
  judges calls before the first unlock too. It is judged by the same engine (`libs/call-filter-core`)
  over the caller as the numbering plan (libphonenumber) and the address book say it, with the
  repeat evidence from the dialer's own journal. With the screening role — «Settings → Call
  screening» — `DialerScreeningService` turns a caller away before the phone rings and journals the
  rejection with its group; without it, a call another app's filter let through but the rules turn
  away comes without a sound. Calendars answer from the events baked into the ruleset; places are
  not tracked yet.
- **Signing for a phone with Calls Filter**: Calls Filter shares its rules only with an app signed
  with its key; `sign-apk.sh` signs a built APK with Calls Filter's release key (from
  `~/calls-filter-release.keystore`, the password from the Keychain), as Calls Filter's own does.
- **Editing the filter** (☰ → «Call filter»): the groups in the order they are weighed, each switched
  on or off; a group's screen sets what it does (rings or rejects), lists its numbers and pools, adds
  one (`+31612345678`, a local number, or `+7986*` for a pool), renames or deletes it; «New group».
  The first edit makes the rules the dialer's own (`OwnRuleset`, beside the imported copy): from then
  on Calls Filter's are no longer taken. A group also takes **name masks** (`доставка*`, `*bank*`):
  the network's display name, normalized as Calls Filter normalizes names (case, accents, spacing).
- **Schedules**: a group made in the dialer may be in force only on some days, from one time to
  another (past midnight too). The schedule is baked into the ruleset's windows 400 days ahead, the
  way Calls Filter compiles its own, kept beside the ruleset, and baked again when fewer than 60 days
  are left.
- **Calendars**: a group in force «except during meetings» or «only during them» reads the phone's
  calendar at the call's minute, as Calls Filter does; without access — «Settings → Calendars for the
  rules» — or before the first unlock, the events Calls Filter baked into the ruleset decide.
- **The name stage**: when any group weighs names, an incoming call whose name has not come yet is
  held silent for the network's name — 2 s, and never past 3 s from the call's creation — and judged
  again once it comes. Turned away, the call is rejected when the dialer holds the screening role
  (no other filter weighed it), and comes without a sound otherwise. A screening service never sees
  a name, so this stage is the dialer's alone. How long to wait — 1, 2 or 3 s — is in «Settings».
- **Auto-reply**: a group may answer a contact it turned away by SMS — written on the group's screen,
  which asks for `SEND_SMS` with the first text; only contacts, never while roaming, once in 3 h a
  number, as Calls Filter does.
- **Check a number**: a number, and the network's name if wanted, → the group a call from it would
  fall into now and what it would do, judged by the same rules as the calls.
- **After a call**: a missed stranger's notification offers «To group…», which opens the groups for
  the number; the calls the filter turned away are counted in one quiet notification, «The filter
  rejected 3 calls», which opens the filter and is cleared there.
- **Pause**: «Pause for an hour» on the filter's screen lets every call ring until it ends; kept in
  device-protected preferences, so a call before the first unlock knows of it.
- **«To group…»** in a log line's menu and in the history's ⋮ puts the number into one of the user's
  groups, from a sheet.
- **The filter's word in the log**: a call the filter turned away or kept quiet says so in its line
  — «Couriers • Rejected • 12:40» — matched to the journal by the call's creation time. Edits work on the published protobuf itself, so what this
  version does not read — colours, ranks, notification modes — survives them. The latest 50
  decisions of the journal are under the groups.
- **One ring** (off by default): a stranger's call the filter let through is silent its first 3 s; one
  that hangs up meanwhile — a «one ring» scam — is marked seen, so it is no missed call.
- **Paste number**: with the field empty and something like a number just copied, the keypad offers
  «Paste number»; the clipboard's text is read only on the tap.
- **Remind me in an hour**: a missed contact's notification offers it; an hour later a notification
  asks to call back. The buttons and the alarm go to an unexported receiver, so no other app can make
  the dialer place a call.
- **Auto-redial** (off by default): a busy or failed outgoing call is tried again by an alarm — after
  5 s, a minute, then 3 minutes, 10 times in all — with a countdown notification and «Cancel».
- **Speed dial**: a long press on 2–9 with nothing dialled calls the number put on the key in
  «Settings → Speed dial».
- **Face down to silence** (off by default): turning a ringing phone over from face up silences it.
- **Shortcuts**: up to four favourites are the launcher's shortcuts under the dialer's icon; one opens
  the contact's card.
- **Backup**: the phone's backup and a move to a new phone carry the dialer's own filter rules and the
  groups' schedules (`data_extraction_rules.xml`); the journal of decisions never leaves the phone.
- **Filter only**: a user who keeps the phone's own dialer gets Smart Dialer as the call filter alone —
  «Screen calls», «Contacts access», «Make it the phone app» over the whole «Call filter». Calls are
  checked by number by the screening service; the name stage needs the dialer role.
- **Through apps**: the rows messengers put on a contact — «Message +31… · WhatsApp» — are listed on
  its card and open in their app.
- **Missed calls**: Telecom leaves their notification to the default dialer, so Smart Dialer posts
  its own — the caller and their count (or the total from several callers), «Call back» and
  «Message», a tap opens Home. It is always read from the log's unseen missed calls (`NEW`); Telecom's
  broadcast only says when to look. Opening Home marks them seen (`NEW`, `IS_READ`) and takes the
  notification away. Telecom tells only a dialer holding `READ_PHONE_STATE`, and Android drops a
  notification of an app that does not declare `POST_NOTIFICATIONS` — the role grants both. Before
  the first unlock the log is closed, so the notification shows Telecom's own count (and the number
  when it is one caller); the log takes over at the end of the boot.

## Emergency calls

Android hands every emergency call to the phone's own dialer, whoever holds the role: a call to an
emergency number, and — as the emulator shows on API 37 — a call *from* one too. Smart Dialer only
stays out of the way and keeps the way back:

- **The keypad** says «Emergency number» over the field and turns «Call» red; the call is placed at
  once, without a SIM choice. Every call goes through one placer (`core/phone`), which first writes
  a mark of the emergency call to device-protected storage; a call placed past the dialer (the lock
  screen's emergency keypad, an assistant) is marked by the `NEW_OUTGOING_CALL` receiver.
- **A call in the system app**: while Telecom holds a call and the dialer has none for half a second
  (not in car mode), Home and the keypad carry a strip «Call in the system phone app» that brings
  that dialer's screen up. A call of the dialer's own the emergency call took over (the in-call
  service is unbound under it) ends in the dialer without «call ended».
- **Past the filter**: a call in emergency callback mode, one the network marks as emergency
  services, and one from an emergency number ring at once, never held for the name; the journal of
  decisions keeps why (`bypass`).
- **The warning card**: after an emergency call, for the operator's window (Android's two hours by
  default), Home shows «You made an emergency call»: another app that can screen calls — Calls Filter
  in stages 1–2 — may reject the callback from emergency services. The button opens that app, or the
  system's default apps when there are several; the cross hides the card until the next emergency
  call. The holder of the screening role is closed to apps, so every installed screening app counts:
  the card may warn of a risk that is not there, never the other way round.

## Before the first unlock

After a reboot, until the PIN is entered, only device-protected storage is open: contacts, the call
log and the app's screens are closed. The in-call service, the call screen, the missed-call and
outgoing-call receivers and the database run then; a call rings with the phone's ringtone and no
photo, and a missed one is told from Telecom's count. The test builds switch on StrictMode's
`detectCredentialProtectedWhileLocked` and `detectImplicitDirectBoot`; the e2e test reboots the
emulator under a PIN, rings it, and expects no such line.

## The first start

Before the tabs, the steps the dialer still needs, one at a time (`feature/onboarding`): what
changes when Smart Dialer replaces the phone's dialer, then Android's own question for the dialer
role; turned down, it offers to try again (after two refusals, the system's default apps) or to
keep the phone's dialer. With the role, it asks once for work without battery limits and, if
revoked, for the full screen on incoming calls; «Not now» is final. A step done is not shown again
while its fact holds; a lost role brings its steps back. The answers live in `ui_settings`.

Kept on the phone's dialer, Smart Dialer opens its tabs anyway: the log is empty (no permission to
read it) and «Call» hands the number to the phone's dialer.

## Looks: skins

The behaviour is one on every phone; the look is the phone's own dialer's. A skin is a module of
its own (`skins/<skin>/`) with every screen, its colours by day and by night and its launcher
icon; the features give each screen its state and actions and know nothing of skins. «Auto»
picks the skin by the maker's Android the phone runs — ColorOS / OxygenOS, One UI, HyperOS, MIUI,
Pixel — read from its system properties, not from the brand, once per system build; a skin the user
picks wins. The first skin is Google's Phone app (`skins/pixel`): Pixels run it, and so do
OnePlus's European builds, which ship no dialer of their own — so it is the default, the fallback
for anything another skin does not cover, and «Auto»'s pick on ColorOS / OxygenOS too. It follows
the wallpaper's colours (Material 3 dynamic colour), with tonal surfaces and no shadows, every
round thing fully round; only the call buttons keep fixed colours, green to take a call and red to
end one. The ColorOS skin waits, chosen only by name. The launcher icon is the native dialer's,
redrawn, with a thin glowing ring, switched with the skin through `activity-alias`.

## Modules

| Module | What |
|---|---|
| `app` | the composition root, the activity and its tabs (Navigation 3), the skins' registry and choice, the interface's settings (`ui_settings`); the `e2e` build adds the command channel |
| `core/design` | the skin contract: shells, «Auto», theme modes |
| `core/phone` | the one call placer, emergency numbers, the mark of the last emergency call and the outgoing-calls receiver |
| `core/diagnostics` | the app's journal of what it noticed about itself (`diagnostics` table, 14 days, never a number or a name); the export below |
| `core/database` | one SQLite file in device-protected storage, one connection per process, each owner's tables migrated as a set (`schema_versions`) |
| `feature/call` | the call sessions, the emergency bypass, a call in the system app, the gate's port, the in-call service and its adapters (deadline timer, wakelock, ringtone and vibration, the call notification, the calls' sound route), the call screen's state and activity |
| `feature/dialpad` | the keypad: what is dialled, placing the call, the keys' tones |
| `feature/contacts` | the contacts tab, the favourites, the contact's card |
| `feature/calllog` | the call log: reading `CallLog`, days and folding, a number's history |
| `feature/onboarding` | the first start: which step to show, the role and the system's permissions |
| `feature/search` | the contacts' numbers and the matching by keys and by text; the search screen |
| `feature/screening` | the gate (the wait for the caller's name), the filter's journal of decisions, the window after an emergency call and its warning card |
| `skins/pixel` | Google's Phone app's look: the default skin; draws the call screen, the keypad, the call log, the history, the search and the first start |
| `skins/coloros` | the ColorOS / OxygenOS skin (chosen only by name for now) |
| `testline` | a test phone line for the emulator: a `ConnectionService` whose account the shell registers as a SIM; rings with any number, name and timing, in emergency callback mode too |
| `architecture` | the module graph's rules as Konsist tests |
| `probe` | the name probe (below) |
| `build-logic` | convention plugins: Android app and library, Compose, SQLDelight |

## Diagnostics

The dialer notes when the caller's name reached a call, keys pressed while a call was checked, and
crashes during calls. Until the diagnostics screen exists, the shell reads them:

```bash
adb shell am broadcast -n io.github.frozik.smartdialer/.app.diagnostics.DiagnosticsCommands \
  -a io.github.frozik.smartdialer.diagnostics.STATUS    # events by kind
adb shell am broadcast -n io.github.frozik.smartdialer/.app.diagnostics.DiagnosticsCommands \
  -a io.github.frozik.smartdialer.diagnostics.EXPORT    # to Download/smart-dialer/diagnostics-<date>.jsonl
adb pull /sdcard/Download/smart-dialer/
```

## The name probe (`probe/`)

A measuring tool, not part of the dialer: a non-UI in-call service that Telecom binds next to
whatever dialer the phone uses, once the `MANAGE_ONGOING_CALLS` app-op is allowed over adb. It
changes nothing about a call. For every call it writes down **when** and **in what shape** the
caller's name reached the call's details — never the name or the number:

- `added` — the call as the probe first saw it, `t` ms after the call was created: the SIM's slot
  and network, the presentation of the number and of the name, each name source (`cdn` the
  network's name, `adn` the asserted name, `contact`) as traits — absent / empty / present, length,
  kinds of characters, «looks like a number», and an 8-hex tag (a keyed hash with a salt that never
  leaves the phone: equal tags, equal names);
- `details` — each later change of those traits, with the fields that changed;
- `state`, `removed` — the call's states, how long it rang, how it ended;
- `row` — the call-log row written for it: which columns hold a name, with the same traits.

The journal is a JSON Lines file a day in device-protected storage, so calls before the first
unlock count too.

### Install and check on the first day

```sh
cd apps/smart-dialer
./gradlew --max-workers=2 :probe:assembleDebug
adb install -r probe/build/outputs/apk/debug/probe-debug.apk
adb shell appops set io.github.frozik.smartdialer.probe MANAGE_ONGOING_CALLS allow
adb shell appops get io.github.frozik.smartdialer.probe MANAGE_ONGOING_CALLS   # MANAGE_ONGOING_CALLS: allow
for p in READ_CALL_LOG READ_CONTACTS READ_PHONE_STATE; do
  adb shell pm grant io.github.frozik.smartdialer.probe android.permission.$p
done
```

Then have the phone called from another one and, **while it rings**:

```sh
adb shell dumpsys telecom | grep -iE "smartdialer.probe|Skipping binding"
```

The probe's service is listed and there is no `Skipping binding`. After the call:

```sh
adb shell am broadcast -n io.github.frozik.smartdialer.probe/.infrastructure.ProbeCommands \
  -a io.github.frozik.smartdialer.probe.STATUS
```

answers `{"files":1,"headers":1,"added":1,"rows":1,…}`. `Skipping binding … control: false`, or
`added` staying 0, means the phone's Telecom does not bind a non-UI service: the fallback is the
measuring build of an open-source dialer (variant A of the plan).

### Collect and summarize

After two weeks:

```sh
adb shell am broadcast -n io.github.frozik.smartdialer.probe/.infrastructure.ProbeCommands \
  -a io.github.frozik.smartdialer.probe.EXPORT
adb pull /sdcard/Download/name-probe/ probe-journal
pnpm --dir apps/smart-dialer probe-summary "$PWD"/probe-journal/*.jsonl
```

The summary counts incoming calls from strangers (a shown number, no contact), the share with a
name from the network while the call still rang, the P50 / P90 / P95 of the name's delay from the
call's creation, names the call log has but the call never showed, and picks the row of the
decision table: keep measuring (fewer than 20 strangers), a 2 s or 3 s name budget, or rethink the
scope. Finally:

```sh
adb shell appops set io.github.frozik.smartdialer.probe MANAGE_ONGOING_CALLS default
adb uninstall io.github.frozik.smartdialer.probe
```

## Installing

Only with `adb install` — Smart Dialer is in no store. An APK installed over adb is outside
Android's developer verification and its restricted settings, so the dialer role can be granted
to it; an APK opened from a browser or a file manager is not, and the phone may refuse to install
it or to make it the default dialer.

## Development

```sh
pnpm --dir apps/smart-dialer kotlin-check   # ktlint, detekt, Konsist, JVM tests of the app and the core
pnpm --dir apps/smart-dialer e2e-android    # on a running emulator
```

The e2e run hangs up whatever call an earlier run left in Telecom, installs the `e2e` build with the dialer role, the test line with its SIM account and
the probe, switches Android 17's audio hardening to throwing, and fails if the dialer played sound
from where it may not. A test calls through the test line and reads the dialer's state over the
command channel (`adb shell am broadcast`, DUMP senders only).

Gradle runs with `--max-workers=2`; the e2e tests take a running emulator, never a phone: the run
picks an `emulator-*` serial (or `ANDROID_SERIAL`, which must be one) and refuses anything else, so
a phone plugged in at the same time is never touched. The run sets the screen to the stand's
411×914 dp (`wm size` / `wm density`, reset on exit), so CI's default 320×640 dp emulator shows what
the flows were written against; the ringer is switched through the command channel, since the
shell's `cmd audio set-ringer-mode` exists only from Android 15 and CI runs the minimum, Android 14.
