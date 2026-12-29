# Leaf to Wings

![Concept art: A plump little caterpillar munches a glowing leaf in a sunlit morning garden as a ladybug approaches.](docs/concept-art.svg)

Help a hungry caterpillar eat its way through three gardens and become a butterfly.

> Inspired by an older game. It is not affiliated with or endorsed by that game's creators or rights holders.

**Play it:** https://leaf-to-wings.vercel.app

![leaf-to-wings Architecture](docs/architecture.svg)

<details>
<summary>Technical Architecture &amp; Audit Flowchart (Mermaid)</summary>

```mermaid
flowchart TB
    subgraph Entry["1. Entry & Interface (JavaScript/HTML)"]
        UI["render.js, fx.js"]
    end
    subgraph Core["2. Audited Code Modules"]
        Logic["stageOf, isWall, border, paintGarden"]
    end
    subgraph Data["3. State, Assets & Integrations"]
        Store["Local Runtime"]
        Audit["[AUDIT] No CI/CD workflow (.github/workflows)"]
    end
    UI -->|"Invokes / Events"| Logic
    Logic -->|"Reads / Writes"| Store
    Logic -.->|"Audit Finding"| Audit
```

</details>

## Features
- **Snake-chain caterpillar** — the head steers, body segments trail at fixed
  spacing; eating leaves grows the chain up to 8 segments.
- **3 hand-tuned gardens** — Morning Garden, Leafy Greenhouse, Secret Garden —
  generated deterministically with scattered flower-bed walls.
- **4 pest types** — ladybugs, spiders, birds, and frogs roam with wandering
  AI; a head hit costs one of 3 lives.
- **Leaf-collect goal** — eat every leaf in a garden to advance; finish all
  three for the butterfly ending.
- **Score & progression** — leaf points, pest bonuses, level-clear bonus,
  lives, and per-level progress pips in the HUD.
- **Headless sim core** — `sim.js` runs under Node; 17 smoke checks verify
  movement, growth, hazards, level flow, win and lose paths.

## How to play
Open `game/index.html` in any modern browser — no build, no dependencies.

- **WASD / Arrow keys** — steer the caterpillar (it cannot reverse instantly)
- **Enter** — start / return to title

Eat every glowing leaf to clear a garden. Avoid pest contact — three hits end
the run. Clear the Secret Garden for the Flutterby ending.

## Getting started

```bash
open game/index.html            # macOS
python3 -m http.server -d game 8000   # or serve statically

node game/tests/smoke.js        # 17 headless checks
```

## Game content
Each garden places 6–10 leaves among flower-bed walls with 4–13 pests. The
caterpillar starts at 3 segments; each leaf adds one (max 8). Hazards wander
and bounce off walls; contact with the head costs a life while body segments
are safe. Completing a garden awards a bonus and loads the next.

## Project structure

```
game/js/data.js     — levels (deterministic generator), pests, tuning
game/js/sim.js      — pure sim: chain movement, leaves, hazards, lives
game/js/render.js   — canvas garden renderer + HUD
game/js/game.js     — input + loop
game/tests/smoke.js — 17 headless checks
```

## Design notes
The caterpillar uses snake-style movement rather than free 8-directional steering: the head commits to a cardinal direction and the body follows a fixed gap behind it, which keeps collisions readable and the chain visually coherent. Leaf collection both scores points and grows the chain, so the player is always trading safety (a longer body is easier to steer but the head remains the only vulnerable point) against efficiency. Lives rather than instant death keep short garden runs forgiving, matching the likely audience suggested by the title. Level generation is deterministic (seed-based), so every player sees the same gardens while the code stays compact and the smoke tests can rely on fixed layouts.

## Roadmap / known issues
See `docs/KNOWN_ISSUES.md`. Possible extensions: smoother turning, skin variants, sound, and seasonal palettes (all in `TODO.md`).

## Credits

- Code, art and text in this repository: the project author, with AI assistance.

## License

MIT, see [LICENSE](LICENSE). It covers this project's own code, art and text.
