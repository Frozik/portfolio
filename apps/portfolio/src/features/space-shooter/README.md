# Space Shooter

A vertical shooter with weapons dropped by enemies, shielded bosses that split apart, and a hangar between sorties.

Live: [https://frozik.github.io/portfolio/space-shooter](https://frozik.github.io/portfolio/space-shooter) · Part of the [portfolio](../../../../../README.md) monorepo; code lives in `apps/portfolio/src/features/space-shooter/`.

An original shooter that takes its loop from two classics: Sky Force (finger control, a shield,
homing missiles and a ring of shots on buttons, four medals per level) and Tyrian 2000 (a deep hangar between
sorties, eleven weapon levels, switching weapons in flight).

## Playing

- **Hits follow the shapes**: a shot hurts the ship when its drawn body (a ball, or a needle,
  bolt, shard or rocket stretched along its flight) overlaps the ship's outline, the same polygon
  the hull is drawn from; beams and rams test against that outline too. Each shot is first
  turned down by a bounding-box test, so only the few near the ship pay for the exact one.
- **Sector map**: the levels sit on a route; a tap anywhere on a level's row — its diamond,
  name or medals — launches it, and a locked one stays shut. A sector's header wears a medal once
  every level of the sector has won it, so a folded sector shows what is still missing there.
- **Control**: on a desktop WASD and the arrows fly the ship; the mouse never steers, so it stays
  free to click the special and weapon buttons. On a touch screen the ship flies at its top speed
  to put its tail (the bottom middle of the hull) under the finger, and stays there when the finger
  lifts; a touch that starts at a screen edge opens a menu instead of steering. The front gun fires on its own.
- **The world is wider than the window** (540 against 360 units): the ship flies freely inside the
  window and pushes it sideways once it comes within a tenth of the window from an edge; at the edge
  of the world the window stops and the ship flies on to the edge.
  The window keeps a 9:16 proportion on every screen. On a screen taller than that (most phones) the
  world is drawn on above and below the window instead of black bars — only drawn: nothing spawns,
  scores or hits there, so the game is the same on every screen; a wider screen gets backdrop at the sides.
  The ship's shots have no lifetime: one is forgotten once it leaves the screen at the top or bottom
  (the drawn rows, not the window) or the world at a side; a homing missile only once it also flies away.
- **Territories**: open space (asteroid belt, nebula) and planet surfaces — mining outpost, dunes,
  lunar plain, ice moon, mossy highlands, lava field, a flagship's hull; turret bases are dressed
  for the ground they stand on (pads, ice bunkers, basalt pillars, riveted hull plates).
- **Enemies** include helicopters: a light one that drops in, hovers and fires aimed shots, and a
  twin-rotor gunship with rocket pods and a fan of bullets.
- **Specials** sit in a column on the left, lowest nearest the thumb: shield (F) — a few
  seconds of invulnerability; missiles (E) — a fan of homing missiles, as many as the level's
  `salvoMissiles`, that turn onto the nearest enemies; ring (Q) — round shots thrown out on every
  side of the ship (32, eight more per power level); every other shot turns clockwise and the rest
  counterclockwise, so two rings cross each other as they spread, sweeping the gaps between their shots, and wipes out the enemy shots they pass through. Each sortie starts with the
  bought charges plus the level's `specialCharges`, and the level's are spent first. Bought
  charges are a stock, not a refill: whatever a sortie spends of them is gone from the hangar,
  whether the level was cleared, lost or left (a rehearsal and a cheated sortie leave the stock as
  it was). The hangar sells them one at a time, a quarter of the special's price each, up to four
  in the hold; the special itself comes with one. Tough enemies sometimes drop a charge of one of them, at the level's `specialDropChance` (0…1, 0.35 in the campaign).
- **Defence**: hull and barrier share one bar — the green hull from the left, the cyan barrier
  right after it, each as long as its capacity. Hits take the barrier first. The barrier does not
  regrow by itself: cyan barrier cells dropped by enemies restore half of it. Nothing repairs the
  hull. A hit gives no invulnerability: every shot that lands hurts and a beam burns for as long as
  the ship stays in it; the ship only flashes white for a moment. Each level gives several lives; a lost life
  brings the ship back with a full barrier, blinking and untouchable for a few seconds but still
  firing, and under a free 5-second shield (a shield already up keeps its longer time, and no charge
  is spent).
- **Homing rockets** chase the ship for the level's `homingSeconds` (30 s in the campaign), then
  fly straight on and leave the screen.
- **Power boosts** (orange “+”) fall from enemies (glowing carriers always drop one): each raises
  the weapon in use a level, up to three, and adds 15 s to the time left. A yellow gauge under the
  defence bar empties as that time runs out; its full length is the most boost time there has
  been since the boosts began. Boosts never swap the weapon you bought for another.
- **Surplus pickups pay**: a pickup with nothing left to give is worth 10 coins — a barrier cell
  on a full barrier, a charge on a full pool, a boost past the third level (its 15 s still count).
- **On a touch screen** the specials and the weapons hide behind the screen edges: a swipe in from
  the left edge (or a tap on the small tab there) slides out the specials, a swipe up from the
  bottom (or a tap on its tab, shown only with a choice of weapons) the weapons. The sortie holds
  still while a menu is open; choosing acts and lets it go on, a tap outside just closes it.
  Touches that start at an edge never steer the ship. With a mouse and keyboard the specials and
  weapons stay on the screen as buttons, each special labelled with its key.
- **Switching weapons**: every front weapon bought in the hangar comes along; with more than one,
  buttons bottom left (the weapon's shot and its level) switch between them, keys 1–9 pick one in that order, and R or Tab cycles.
  The ship takes off with the one equipped in the hangar.
- **Cheat codes** (keyboard, in flight only): letters typed with no more than two seconds between
  them. `iddqd` raises a shield that never runs out; `idkfa` hands over every front weapon and
  special at its top level with fifty charges of each special. Both last only the current sortie
  and never reach the save; the letters of a code being typed do not steer or fire specials. A
  sortie with a code pays nothing — no collected credits, no clear or medal bonus, no medals — and
  counts only as a clear: the next level opens and the map marks the level «cleared with cheats»
  until an honest clear, which then pays the first-clear bonus. A later cheated replay never
  spoils an honest clear.
- **Boss arena** (hidden on the deployed site, like the other demos' debug tools — `getIsHosted`):
  a folded panel under the sectors holds a rehearsal of every boss and mini-boss, open from the start. Each is its campaign level stripped to the boss alone — same health,
  music and ground — and the boss arrives two seconds after take-off. A rehearsal pays nothing,
  awards no medals and leaves the save untouched (`domain/campaign/boss-arena.ts`).
- **Medals** are three chevron patches: shoot down every ship (gold, two chevrons under a star),
  no hull damage (cyan, a chevron under a shield), rescue every pod (green, a chevron under a
  cross; hover over a rescue pod until its ring closes). An earned patch is lit metal, a missing
  one a dim outline. The first clear and every new medal pay a bonus; collected credits are kept
  even when the ship is lost.
- **One boss health**: past the first sector every boss carries 2000 health and every mini-boss
  1500 (`BOSS_HEALTH`); the first sector's two are lighter, for a new pilot; the bar at the top (no label) is the boss's health, and every hit on any
  piece of it — core, wings, plates, guns, launchers, even a part flying on its own — wears it
  down, a part passing on at most the health it had left; the boss changes its behaviour at set shares of it and falls when it runs out. A boss can
  raise a shield in chosen moves (`move.shielded`, its strength in `phase.shield`): it glows violet
  along the outline of the core and hull and lets a third of a hit on them through, so the bar
  still moves; a core shielded by parts only sparks.
- **A boss ends its level**: the progress bar is full once it arrives; when it falls it scatters a
  hoard of coins and a special charge, and after the level's `boss.outroSeconds` (5 s in the
  campaign) to sweep them up, the ship leaves — whatever track was left is not flown.
- **Leaving the level**: once the track ends (or the boss outro is over) the ship holds fire, stops
  taking orders, can no longer be hurt and rushes forward out of the window; the level counts as
  cleared when it is gone. The debrief then shows the kill and rescue gauges, the reward tally
  and the medals, new ones tagged.
- **Hangar**: buy and level five front weapons (Impulse, Fan, Beam, Plasma, Vortex — eleven levels
  each, the volley changes shape as it grows), four ship modules (armour, engine, magnet, barrier),
  and the three specials (power
  and charges). Shop buttons are icons with the price beside them, so a row fits a phone: coins
  buy, rank chevrons upgrade, a battery adds a charge, a star marks the weapon the ship takes off
  with (the name stays in the button's label and tooltip).

## Content

**Ten sectors of four levels each**, every sector in one world of its own: levels 1–2 bring in
the sector's new ships and guns one by one, level 3 ends with its mini-boss, level 4 with the
sector boss. Each sector is tougher than the last — more ships per wave, waves closer together and
shorter-lived homing — and mixes in the ships met before. The climb is even: a level sends 5 %
more enemy health (ships and guns, its boss aside — `enemyForce`) than the one before it, and a
level with a mini-boss or a boss as much as the one before — its boss is the step up. What a
level's waves do not bring comes in numbers: the campaign grows or thins its lines, wedges and
chains to fit, at the same track length, so later levels are denser rather than longer; only
what rounding leaves over goes into the enemies' toughness, which stays close to 1. Most waves
mix two kinds of ship — the main squad and an escort of another — and gun emplacements stand
in rows, every other row a pair; a new ship's first wave alone comes unescorted. Every level
opens with about five quiet seconds before its first enemy shows.
Every movement keeps a ship in the window for about ten seconds or more — a diver hangs at the
top drifting after the player before it locks on and dashes. A ship's health follows that time
(`screenToughness`): a quick one is easier to kill, one that drifts down the whole window
harder, scaled against a ten-second stay within 0.35–1.6. Every gun of a level has the same health: three shots of the
starter gun on the first level, 5 % more on each level that is not a boss level.

| Sector | World | New ships | New guns | Mini-boss | Boss |
|---|---|---|---|---|---|
| I | Earth (green highlands) | drones, gunners, fanners, divers, carriers, miners, helicopters, raiders; swift flocks | light, twin, missile, flak, heavy, laser | Sentinel | Hive |
| II | Mars | skimmers (amber bolts), rocketeers, dust-mite strings, dune skiffs; dust-moth flocks | mortar, rail gun | Chameleon | Dust Borer |
| III | Nebula | jellies (single pulse arc), sparks (blue bolts), sowers (ion seeds), mantas; wisp flocks | ion emitter, wave beacon | Hunter | Mother Jelly |
| IV | Moon | landers (red laser), EMP bombers, hoppers, lancers; probe flocks | laser dome, EMP mortar | Ram | Citadel |
| V | Ice moon | shardlings (crack into chips), cryo drones (frost slows), frost guards, frost lancers; snowflake flocks | cryo cannon, shrapnel | Iceberg | Icebreaker |
| VI | Mining station | haulers (crates), welders (plasma torch), repair drones, cranes; rivet-bot swarms | press gun, arc coil | Foreman | Harvester |
| VII | Lava world | salamanders (fireballs), ash swarms, magma crabs, scorchers; cinder flocks | geyser, flamethrower | Golem | Volcano |
| VIII | Alien jungle | hornet swarms, sporers, stalkers that hide, mantises; gnat swarms | spore pod, thorn root | Root Hive | Forest Mother |
| IX | The fleet | interceptor flights, frigates (broadsides), cloakers, corvettes; fighter wings | battery, turning laser | Twins | Flagship |
| X | The anomaly (black holes) | phantoms, singularities (gravity wells), echoes (mirror you), wraiths; void-mote flocks | graviton, prism | Warden | Devourer |

Each sector has four ships of its own — two met in level 1, two in level 2 — and a flock: light
ships of a hit or two that pour in between the beats in strings of six to eight, along arcs,
spirals and snaking lines. Flocks keep their own numbers; the force rule neither thins nor grows
them. The force rule itself is a guide for the pacing, not a law: a lively level wins over an exact
5 %.

Every sector's guns are made of its own element (`content/elements.ts`): plain shots take its
colour and every beam its kind — red and rust lasers on Earth, Mars, the Moon and the fleet, ion
in the nebula, a freezing cryo beam on the ice moon, a plasma torch on the station, flame on the
lava world, acid in the jungle, a void beam in the anomaly; shots with an effect of their own
(frost, EMP, gravity) keep their colour. A burning beam marks the ground it crosses — frost,
scorch, slag, embers, acid — and the marks ride down with the ground and fade in four seconds;
frost slows the ship that flies over it. Open space keeps no marks.

Bosses keep to the rules the player learned on the first ones — one health bar that every hit
on any piece wears down, a violet shield along the outline in shielded moves, and guns that hit
harder than the same guns on ordinary ships (×2 for a mini-boss, ×2.5 for a sector boss, its
detached parts included) — and each brings
its own trick: the Ram rams and splits its hull to bare launchers; the Hunter warps and, from the start,
sends lenses — three pale blue fronts in a row that bend space; the Chameleon keeps ducking into the ground's colours for a few
seconds at a time, all but invisible and holding its fire, then shows itself nearby and attacks
at once, never more than about four seconds between volleys, and
keeps its hull throughout while its health falls in four steps — two fifths behind its wing
guns, a tenth bare, two fifths behind lasers that slide out of its flanks and fire straight
down, then swing outward so the beams part and never cross, and a last bare tenth; the Dust Borer burrows
and its drill rams on its own; the Mother Jelly swells and casts off tentacles; the Citadel raises towers and closes red lasers into a cross; the Icebreaker's
core stays shielded until both its generators are shot down; the Iceberg sheds shells and shrinks; the
Harvester's saws break loose; the Golem's fists pound on their own; the Volcano grows and dives;
the Forest Mother blooms and hides; the Twins split up; the Flagship launches its hangar; the
Warden splits light through prisms; the Devourer drags you in and calls the whole fleet.

## Engineering

- **Levels are data.** A level (`domain/level/level-definition.ts`) is the world and window size,
  the track, terrain segments, ground placements (turrets on mounts that fit the terrain,
  structures, anchored asteroids, rescue pods, a hidden target), hazards, waves with triggers
  (a track distance, or another wave or ground object being spawned / cleared / gone), events and
  the boss. Everything refers to catalogues by id (`domain/content/`): enemies with several guns
  each, turrets, fire patterns (bursts, spreads, rings, spirals, mines, swept beams with a quiet
  warning line), movements (splines, hover, dive with lock-on, shadowing, sine descent, crossing).
- **Bosses are programs** (`domain/bosses/`): parts with offsets and shields, phases on core health
  thresholds, looping move programs (glide, strafe, track the player, telegraphed dash, warp with a
  warning reticle, hold — an exposed hold opens a guarded core), phase actions that detach parts
  into independent fighters or call in reinforcements. A phase can change the boss's form and size
  (parts follow its scale and the heading it turns to in a dash); parts can slide out in a later
  phase, sliding out from under the hull to their place, or break off as wreckage; a boss may keep its nose on the player (`facesPlayer`), and a split move slides the hull
  sections apart to bare the parts inside (they join the fight only while it is open).
- **Waves bend space**: a wave's front is drawn as a sprite arc with soft ends, and the terrain
  pass displaces the picture across the newest six fronts (passed in the view uniforms), pushing
  it out on one side and in on the other, like light passing a heavy mass.
  A wave pattern is a single front; a gun with a `salvo` fires it several times in quick
  succession, each a wave of its own from where the gun is at that moment and aimed anew, so a
  ship that moves while it fires spreads its waves along its path (the Hunter: three lenses).
- **Sandworms under the dunes** are scenery only: on sandy ground (`SANDY_THEMES`) a worm shows
  every couple of thousand units of track, never during a boss fight, and crawls for 5–8 s along
  a way chosen to keep clear of every turret, structure and pod on the ground (with no such way it
  stays down). It is
  a ridge the terrain pass raises in the sand — the ripples part over it and its slopes catch the
  light — with a plume of sand rising at its head and thinning out behind it. It cannot hurt the
  ship or be shot, and it keeps its own dice, so the sortie plays the same with or without it
  (`infrastructure/gpu/sandworm-*`).
- **Hazards of the later sectors**: an EMP charge goes off in a ring that numbs the controls for
  a second (the ship crackles blue); frost slows the ship to half speed; a gravity well, and the
  last bosses, drag it in; a shardling cracks into chips; repair drones mend the ships around
  them; some ships and the Chameleon fade into the ground while they keep still.
- **Sectors are built, not hand-placed** (`domain/campaign/sector-builder.ts`): a sector spec
  names its world, mount, ships in the order they arrive, guns and bosses; the builder lays out
  the four levels — waves, turrets, rescue pods, pickups, the boss warning — and every level
  still passes `validateLevel` and a scripted flight. Content lives per sector
  (`domain/content/<sector>/{projectiles,patterns,enemies,turrets}.ts`), gun heads and rigs too.
- **A gun can tune its shots** (`WeaponSpec.tuning`): damage and speed multipliers and its own
  homing time in place of the level's, for any enemy, turret or boss gun; mines pass the tuning on
  to their ring.
- **Firepower multiplies what a gun's owner fires**: the rank and file — air ships and ground
  guns — hit 1.5× the catalogue damage (`LINE_FIREPOWER`), a mini-boss 2×, a boss and its detached
  parts 2.5×. Ramming is the same for everyone and lasts while the two touch: the ship loses 40 a
  second, the enemy 10 a second (only the enemy wears down when the shield is up).
- **Only what the player sees fires**: the field is wider than the window, so a ship or a ground
  gun beside the window holds its fire until the window takes it in, and no shot or wave comes
  from off screen.
- **Validation is a test.** `validateLevel` and `validateBoss` check ids, trigger references and
  cycles, footprints and overlaps, mounts against terrain, terrain coverage, boss slots, rescue
  pods, duration, lives and the window proportion; every campaign level is run through them, and
  every level is also flown start to end by a scripted pilot in a test.
- **The simulation** (`domain/sim/`) is a pure-TypeScript, seeded, fixed 60 Hz step over one
  mutable world; it leaves events for effects and sound. The fixed-step clock and the seeded
  random source are shared from `@frozik/utils`.
- **Rendering** is WebGPU behind a view port (`application/sortie-view.ts`,
  `infrastructure/gpu/`), in one render pass per frame:
  - **The ground** is one full-window triangle. Its shader finds the territory under each pixel,
    samples the planet surface from a texture array, cross-fades territories over 200 units, pulses
    the lava cracks and draws the outpost conveyor, the nebula and two parallax star layers.
  - **Everything else** is instanced quads off one sprite atlas. Each picture is painted once with
    Canvas 2D the first time it is needed and then only stamped. Enemies, turrets and buildings
    are realistic: their bodies are cut from scanned CC0 materials (worn military paint, tread
    plate, concrete, cliff rock), painted in the enemy livery (gunmetal, darker armour, crimson
    stripes), lit from the top left with bevels, seams, rivets and glass canopies. The player's
    ship is built the same way in its own livery (light alloy, dark spine, cyan stripes, a cold blue
    burn) so it stands apart from the enemy at a glance. Each craft is a
    rig (`infrastructure/render/enemy-rigs.ts`): a still body plus the parts that move — engine
    plumes, blinking navigation lights and rotors, which the GPU spins — and a soft shadow cast on
    the ground below it, only where there is ground. Shots, beams and energy (shields, reactor
    glows) stay neon so they read on any surface. Rocks are lit in the shader so the light stays
    put while they tumble; the flak cross and the Hive core's rings turn on the GPU too.
  - **Per frame** the CPU writes only the camera and one instance array (position, turn, atlas
    cell, tint, hit flash), uploaded in a single write and drawn with one call per blend run.
    Measured with GPU timestamps on an Apple laptop, a frame with ~1,400 sprites (1,000 enemy
    shots over lava) costs 0.6 ms at the game's size and 0.65 ms full screen at 3456×1814.
  - Without WebGPU the game shows a notice instead of a canvas; there is no fallback renderer.

  Planet surfaces are CC0 scans from [Poly Haven](https://polyhaven.com) (dirt, ice-scarred rock,
  hull plating, lunar regolith, dunes, mossy rock, cracked mud for lava; a cliff for asteroids),
  lit from their normal maps and graded dark offline so the neon stays on top.
- **Progress** lives in local storage, parsed with zod; the hangar economy is pure functions
  (`domain/hangar/`).
