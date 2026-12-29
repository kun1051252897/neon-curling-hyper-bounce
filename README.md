# neon-curling-hyper-bounce

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/kun1051252897/neon-curling-hyper-bounce/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/kun1051252897/neon-curling-hyper-bounce/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

**Neon Curling: Hyper Bounce**

A neon-soaked curling duel against the CPU. Real curling bones — a top-down
sheet, the house, four stones a side per end, the hammer, standard
closest-to-the-button scoring over four ends — with one twist: glowing
bumper posts on the ice. Bank a stone off a bumper and it ricochets with a
combo bonus, so a wild bounce can steal an end a perfect draw never would.

Drag to aim and set the weight, dial in side-spin so the stone curls around
guards, then sweep like mad to stretch the shot and hold its line. The CPU
draws, guards and throws take-out weight back at you.

Everything is drawn and synthesized in code: canvas vector art for the ice,
rings, stones and brush trails, WebAudio for the slide, clacks and chimes.
No image files, no fonts to load, no network requests — a static page.

## How to play

Open `game/index.html` in a browser, or serve the folder with any static
file server (for example `python3 -m http.server` inside `game/`).

| Input | Action |
| --- | --- |
| Drag mouse, release | Aim and throw (longer drag = more weight) |
| A / D or Left / Right | Set side-spin before the throw (curl left / right) |
| Hold Space or mouse while sliding | Sweep: stone runs farther and straighter |
| R | Restart the match |
| M | Mute |

Only the team closest to the button scores in an end, one point per stone
beating the opponent's best — plus up to 3 banked bumper-combo points.
The team that fails to score takes the hammer (last stone) next end.
Four ends; a tie goes to a sudden-death extra end.
