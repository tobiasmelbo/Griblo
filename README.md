# Griblo's Greed

A browser game about learning object-oriented Python. You write real Python to guide Griblo, a goblin wizard, through ASCII grid levels to collect gold. Along the way you learn methods, attributes, loops, inheritance, and what `_protected` and `__private` really mean.

The game is a static website. Everything runs in your browser and your code never leaves your computer.

## The levels

Three chapters, ten levels each. Every level has a reference solution in `tests/solutions/`.

1. **The Warehouse:** method calls, loops, `look()`, public and protected attributes, subclasses and constructors, a corridor-following algorithm, mana and potions, overriding with `super()`, and sneaking past guards.
2. **The Sewers:** Griblo's new staff summons golems. They push crates, walk over spikes and stop fireballs. The chapter ends with catching Hilbert the Hat-Thief.
3. **The Astral Bank:** the big heist. Nothing new is introduced; each level tests how well the earlier ideas can be combined. Examples are a nearest-first route planner, planning around mana potions, a right-hand-rule maze walker, a golem that sorts crates into holes, a breadth-first path finder, and a final escape.

## Running it

```sh
npm install
npm run dev      # play at http://localhost:5173
npm test         # engine tests + every level's solution run through real Python
npm run build    # static site in dist/ (works on GitHub Pages)
```

The tests and the game download Pyodide and Jedi from the jsDelivr CDN, so you need to be online the first time.

## How it works

```
main thread (UI)                         Web Worker
  CodeMirror editor + tabs  ── code ──▶    Pyodide (CPython in WebAssembly)
  ASCII map + replay        ◀─ frames ──     griblo package (Python)
  Griblo sticker (hints)                     Engine (TypeScript, has the final say)
                            ◀─ completions ─ Jedi
```

- **The engine is the rules.** `src/engine/engine.ts` owns the real state: position, mana, gold and guards. The Python classes in `python/griblo/` are thin wrappers, and every action goes through the engine, which checks it. Messing with Python objects can't fake mana or walk through walls.
- **Protected and private are enforced.** `python/griblo/entity.py` raises `ProtectedError` or `PrivateError` when code outside a class touches its `_protected` or `__private` attributes.
- **Run, then replay.** Your code runs to the end first, and the recorded frames are then played back on the map. Endless loops are stopped by a line budget, and if that fails the worker is killed after 8 seconds.
- **Code completion** comes from Jedi running inside the same Pyodide. It knows Griblo's methods, list methods, and your own classes.

| Path | What's there |
| --- | --- |
| `src/engine/` | Rules engine, map parser, shared types |
| `src/levels/` | Level definitions: `ch0.ts`, `ch1.ts`, `ch2.ts` (maps, starter code, hints) |
| `src/sim/` | Glue between Pyodide and the engine |
| `src/worker/` | The Web Worker that runs Python |
| `src/ui/` | Editor, map renderer, replay, sticker, storage |
| `python/griblo/` | The Python package players import |
| `tests/` | Vitest tests and a reference solution for each level |
| `public/assets/` | Sticker art (generated with Google Gemini; `scripts/sticker_art.py` turns `claude_context/griblos/*.jpg` into these) |

## Technologies and licenses

These are shipped with the game:

| Software | Used for | License |
| --- | --- | --- |
| [Pyodide](https://pyodide.org/) 0.27.7 | Running Python in the browser (loaded from jsDelivr at runtime) | MPL-2.0 |
| [CPython](https://www.python.org/) 3.12.7 | The Python interpreter inside Pyodide | PSF License 2.0 |
| [Jedi](https://github.com/davidhalter/jedi) 0.19.1 | Code completion (loaded from jsDelivr at runtime) | MIT |
| [parso](https://github.com/davidhalter/parso) 0.8.4 | Python parser used by Jedi | MIT |
| [CodeMirror 6](https://codemirror.net/) | Code editor (bundled) | MIT |
| [Lezer](https://lezer.codemirror.net/) | Syntax highlighting (bundled) | MIT |
| style-mod, w3c-keyname, crelt, find-cluster-break | Small helpers used by CodeMirror (bundled) | MIT |

These are only used to build and test it:

| Software | Used for | License |
| --- | --- | --- |
| [TypeScript](https://www.typescriptlang.org/) | Type checking | Apache-2.0 |
| [Vite](https://vite.dev/) | Dev server and bundler | MIT |
| [Vitest](https://vitest.dev/) | Tests | MIT |

The full license text of every bundled package goes into `public/THIRD_PARTY_LICENSES.txt`. `npm run licenses` regenerates it, and every build runs it too. The in-game **About** page (`about.html`) has the same list, plus what the game does and doesn't do with your data.

No fonts are downloaded. The game uses fonts already on your computer.

## License

Most of the game's code and content is written by [Claude](https://www.anthropic.com/claude) under the instruction of the author. No license has been chosen yet.
