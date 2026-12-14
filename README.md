# Furry Monsters

A cozy puzzle game built entirely from one sprite sheet (`assets/source-sheet.jpg`). Plain HTML, CSS and JavaScript: no build step, works from any static host.

**The idea.** Three monsters each hold a different tool, so the trail can only be mended together. Ember's pick turns rocks into stones, Honey's axe turns trees into logs, Moss's shovel digs up buried things and opens burrows. One log bridges one square of gap; two stones make steps up a ledge. Materials are limited, so the puzzle is where to spend them. Rusty tools are the starting kit, iron ones unlock boulders, tall pines and burrows. Night camps need every lantern lit. Flowers are the optional challenge.

**Controls.** Arrows/WASD walk, walking into something uses your tool, Space builds, 1 2 3 or Tab switch, G gather, H hint, Z undo, R restart. Or tap everything.

| File | What it does |
| --- | --- |
| `js/levels.js` | The nine maps, as text. The key is at the top. |
| `js/engine.js` | Rules and solver (also powers the Hint button) |
| `js/game.js` | Drawing, input, screens |
| `js/sound.js` | Synthesised effects and music |
| `tools/verify.js` | `node tools/verify.js` proves every level can be finished with every flower. Run it after editing a map. |
| `tools/cut_sprites.py`, `tools/make_title.py` | Rebuild `assets/atlas.png` and the title (need pillow, numpy, scipy) |

Run locally: `python3 -m http.server 8431`, then open http://localhost:8431

Play it: https://junkerfamily.github.io/furry-monsters/
