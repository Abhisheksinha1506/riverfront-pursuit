# Riverfront Pursuit

![Concept art: An armoured interceptor fires missiles along the Chicago river at night as a rescue drop-ship descends.](docs/concept-art.svg)

Top-down driving combat along a city river: fight armed cars, rescue civilians and stop a giant war machine.

> Inspired by an older game. It is not affiliated with or endorsed by that game's creators or rights holders.

**Play it:** https://riverfront-pursuit.vercel.app

![riverfront-pursuit Architecture](docs/architecture.svg)

<details>
<summary>Technical Architecture &amp; Audit Flowchart (Mermaid)</summary>

```mermaid
flowchart TB
    subgraph Entry["1. Entry & Interface (JavaScript/HTML)"]
        UI["render.js, sim.js"]
    end
    subgraph Core["2. Audited Code Modules"]
        Logic["begin, street, mulberry32, newGame"]
    end
    subgraph Data["3. State, Assets & Integrations"]
        Store["Three.js"]
        Audit["[AUDIT] No CI/CD workflow (.github/workflows)"]
    end
    UI -->|"Invokes / Events"| Logic
    Logic -->|"Reads / Writes"| Store
    Logic -.->|"Audit Finding"| Audit
```

</details>

## Features

- **Arcade driving combat** — throttle, brake, and steer a sports interceptor up a scrolling Chicago street grid while enemy cars close in from ahead.
- **Zero dependencies** — plain HTML5 canvas and vanilla JavaScript.

## Getting Started

No installation is required.

```bash
# Option 1 — open directly
open game/index.html

# Option 2 — serve locally
cd game
python3 -m http.server 8000
# then visit http://localhost:8000
```

## How to Play / Controls

- **`W`/`↑`** accelerate, **`S`/`↓`** brake, **`A`/`D`** or arrow keys steer.
- **`SPACE`** fire the revolver; **`X`** launch a missile (▲ pickups grant +2).
- **`ENTER`** advances briefings, mission-complete screens, and restarts.
- Drive over **blue ✚ beacons** to rescue civilians; **green crosses** heal 25 HP.
- Watch the objective line (top-left): kills/civilians for patrol missions; Gideon HP and core count for the finale.
- Avoid **orange barrels** — they explode, and the blast chains to nearby enemies (and you).

## Game Content

| Mission | Setting | Objectives |
|---|---|---|
| River Patrol | Chicago north river grid | 8 kills + 2 rescues |
| Mire's Reach | Riverworks ambush zone | 10 kills + 2 rescues |
| Operation Gideon | Boss arena | 3 power cores → Gideon |

Enemy roster: Goons (ram-and-shoot muscle), Heavies (3-hit bruisers with burst fire), Mires (fast lunging grabbers), explosive barrels, and boss Gideon with periodic Cobalt gas attacks.

## Project Structure

```
game/
  index.html        entry point
  js/sim.js         driving, combat, AI, boss logic
  js/render.js      canvas renderer: streets, HUD, subtitles
  js/game.js        input and scene flow
  tests/smoke.js    headless Node smoke test (34 checks)
wiki/               project wiki pages
docs/               build plan, known issues, playtest notes
```

## Roadmap / Known Issues

Known limitations:

- **15 missions condensed to 3**; the two unique maps and remaining mission content are not reproduced.
- **No announcer voice** — subtitles only; no original audio.

See `docs/KNOWN_ISSUES.md` and `docs/BUILD_PLAN.md` for the full audit trail.

## Credits

- Code, art and text in this repository: the project author, with AI assistance.

## License

MIT, see [LICENSE](LICENSE). It covers this project's own code, art and text.
