# Render Bible — plan the whole system before writing a scene

The benchmark is **Ep6 (Don't Turn Around)**. Every episode must match its finish before it ships.

## 1. Look (matches Ep6)
- **Crisp image.** No film grain, no depth-of-field blur, no haze or vignette wash. Bloom only on real emissives: lamps, lasers, trophy. Light ambient occlusion for contact depth.
- **Exposure 1.1 with ACES tone mapping.** Light levels stay near Ep6: ambient ≈0.45, hemisphere ≈0.4, key light 1.0–2.4. Never flood the scene with ambient: that is what made Ep7 look washed out.
- **Colour.** Saturated character outfits against mid-to-dark, colour-keyed environments. One cool key (moon or sky) plus warm practicals (windows, bulbs, lamps). Large surfaces are never white or light grey: keep walls and floors mid-tone so faces and outfits pop.
- **Readable night.** A deep navy sky, a visible moon, warm lit windows, lamp pools. The ground gives a soft bounce.
- **Daytime** (obby). A saturated blue sky, a warm low-angle sun with strong shadows, low ambient so forms read in 3D.

## 2. Framing
- Close-ups are head and shoulders, like Ep6 (`face()` factor ×1.4). The face sits in the upper third.
- Action is always shown wide enough for full bodies plus the obstacle being beaten, with the camera 6–8 units away and 2–3 units up.
- Before any camera position is used, check it against the collision map: it must never sit inside or behind a wall, bars, a crate or a character. Leave at least 1.0 of clearance from any character body.
- Keep the camera on the same side as the lit faces; never shoot a character's unlit back for a line they speak.

## 3. Motion
- Every path is planned on the collision map. Character radius is 0.4. A path segment never crosses any footprint; route around corners with waypoints.
- Characters face their direction of travel, and turn to face the camera or their partner before they speak.
- Climbs, jumps and drops are continuous: no position pops between shots. Hand-offs between scenes use the same position.
- Obstacles are synchronised to the characters: kill bars sweep under a hop, lasers sit under the jump arc.

## 4. Ep7 Blackrock — collision map (world units)
| Object | Footprint | Height |
|---|---|---|
| Cell interior (CELL+) | x −2.2..2.2, z −2.0..1.9 (bars at z 2.05) | 3.2 |
| Bunk | centre (−1.5, −0.9), 1.3 × 2.2 | 0.5 |
| Vent | x −2.2, z 0.55..1.45 | 0.2..0.9 |
| Facade | z ≤ −5 | 9 |
| Crate 0 | (0.3, 2.6), 1.1 | 1.1 |
| Crate 1 | (1.4, 2.9), 0.9 | 0.9 |
| Crate 2 (stacked) | (0.7, 2.7) | top 1.8 |
| Searchlight tower | (8, −2), 1.2 | 9 |
| Outer wall | z 9.6..10.4 | top 4.5; rope at x 0.5; wire gap x −1.1..2.1 |
| Cliff ground | z 10.5..25.5, y 0 | — |

- **Paths:** vent (−3.4, −4.4) → waypoint (−1.9, 3.4) → hide (−0.6, 3.7). Jax: (−2.6, −4.3) → (−1.0, 3.6) → (0.5, 3.9).
- **Climb:** Jax on the rope at (0.5, y, 9.2), pulls up onto (0.5, 4.5, 10.0), then jumps to (0.5, 0, 11.6).

## 5. Ep8 Sky Obby — collision map
| Object | Footprint |
|---|---|
| Platforms (tops y 0) | 3.2 wide × 2.7 deep: A z 6, B z 2.5, C z −1, D z −4.5 (crumbles) |
| Trophy plateau E | z −9.5, top y 0.6, 4.2 × 4 |
| Trophy pedestal | (0, −10.6), 0.9 box |
| Kill bar on B | y 0.55, length 3, angle driven by the scene (`barAngle`): safe along z, crosses under them at the hop |
| Laser gate | C–D gap, z −2.75, y 0.45 (jump arc 0.9 clears it) |
