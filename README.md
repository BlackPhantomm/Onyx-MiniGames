# Onyx Minigames

Created by BlckPhantom

Skill checks for FasterMP that any script can start with one call and get a plain
won or lost back. Made for the Onyx framework, but it needs nothing from Onyx: it
runs on any FasterMP server.

Status: early. The games are tested in a real browser, where a test player wins
each one. The scripts for the game and the server have not been run yet, and
nothing has been tested in the game.

## The games

| Name | What it is | Good for |
| --- | --- | --- |
| `tension` | A lock picked by feel: each pin trembles and ticks near the height where it binds | doors, cars, mailboxes |
| `echo` | A safe opened by ear: the dial pings and the echo climbs as you get close, each number from the other side | safes, vaults |
| `splice` | Lay your wave over a drifting signal and hold it there | trackers, cameras, radios |
| `relay` | Hop through a network along links that switch on and off while a trace follows your path | hacks |
| `lift` | Ease a wallet out of a swaying pocket, and freeze while they look | pickpocketing |
| `mirror` | Flip mirrors until the beam reaches the receiver | laser grids, alarms |
| `overload` | Keep every charging cell inside the band: vent too early and it drops out, too late and it blows | fuse boxes, power |
| `bore` | Drill through a door, steering to stay on the vein and letting go before the bit burns out | vaults, safes, ATMs |
| `reels` | Stop each spinning reel on its code sign, every one faster than the last | keypads, code locks |
| `steady` | Tilt a beam to keep the charge on it while the floor shakes | explosives, carrying loot |
| `defuse` | Work out the one order the notes allow, then cut the wires in it | bombs, alarms |
| `sneak` | Walk a marker across the floor between moving lights | cameras, guards |

Every game takes `time` (ms), `sound = false`, `intro = false` (skip the second that
shows the name), `title`, and `freeze = false` (don't hold the player still). Its own
options, with what they are when you leave them out:

- `tension`: `pins = 4`, `lives = 3`, `band = 0.15` (how wide the right height is), `showCuts = false` (true marks it: easy)
- `echo`: `numbers = 3`, `tolerance = 9` (degrees), `hold = 700` (ms)
- `splice`: `stages = 3`, `tolerance = 0.07`, `hold = 1400` (ms), `drift = 1`
- `relay`: `cols = 6`, `rows = 4`, `walls = 3`, `traceDelay = 2500` (ms), `traceStep = 650` (ms for each hop), `pulse = 1`
- `lift`: `sway = 1`, `watch = 1` (how often they look), `width = 40`
- `mirror`: `cols = 8`, `rows = 5`, `turns = 4`, `decoys = 4`
- `overload`: `cells = 4`, `hold = 9000` (ms inside the band), `lives = 2`, `speed = 1`
- `bore`: `depth = 1`, `heat = 1`, `wander = 1`
- `reels`: `reels = 4`, `lives = 3`, `speed = 1`
- `steady`: `survive = 12000` (ms), `gust = 1`
- `defuse`: `wires = 4` (3 to 6), `lives = 2`
- `sneak`: `lights = 4`, `speed = 1`, `radius = 62`

## Install

Put the `onyx_minigames` folder in your server's `resources` folder and start it.
`/minigame <name>` lets anybody try a game (`config.luau` turns it off).

## Use it in your script

Copy `onyx_minigames/sdk/minigames.luau` into your resource and list it first.

On the server, before you give anything:

```lua
Minigames.Start(source, "tension", { pins = 5 }, function(won)
    if won then
        -- your own checks again (distance, items, cooldown), then the reward
    end
end)
```

In the game, when nothing depends on it:

```lua
Minigames.Start("mirror", { time = 20000 }, function(won) end)
```

Both give `true` when the game started, or `nil` and why: `unknown_game`,
`bad_options`, `playing`, `busy` (a menu or the chat is open), `no_page`, `not_running`.

Without the file: `call("onyx_minigames", "Start", ...)` gives an id, and
`call("onyx_minigames", "Result", id)` gives `"playing"`, `"won"` or `"lost"`. There
are also `IsPlaying`, `Stop` and, in the game, `List`.

The game runs on the player's PC, so a cheat can claim a win. The server only takes
an answer from the player it asked, once, not sooner than anybody could win and not
after the time is up. Keep your reward behind your own checks too.

## Add a game

One file in `ui/games/`, listed in `ui/index.html` and `resource.toml`, and one line
in `games.luau`. `ui/games/mirror.js` is a short one to copy.

## Tests

```
node --test tests/page.test.mjs
```

Needs Playwright. `SHOTS=<folder>` also saves pictures.
