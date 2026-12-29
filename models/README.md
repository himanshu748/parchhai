# The collection

Each model was retrieved from an existing Meshy task. Meshy reports [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) for each source. Keep the model credits and license link with redistributions.

| Meshy asset | Role | Original triangles | Game triangles | Height | Texture |
| --- | --- | ---: | ---: | ---: | ---: |
| Little Crimson Lantern Keeper | Playable character and projected silhouette | 252,284 | 12,500 | 1.54 m | 1024 × 1024 |
| Golden Candle Lantern | Ordinary light pickups | 84,368 | 2,600 | 0.76 m | 512 × 512 |
| Helioprism | Rotating gate lock, named the Sunstone in the story | 1,050,478 | 10,000 | 1.19 m | 768 × 768 |

All three exports use Y up, with the origin centred at the base. The game instances and scales the models to fit each stone. The files contain no rig or baked clips. Foot motion comes from the game code. A circle of light marks a valid destination.

## Adaptations

The game copies use fewer triangles, one resized embedded base colour texture each, and a custom material for warm light. Normal and metalness maps were removed. A single shared geometry is used for the lanterns. The Keeper has a separate copy of its position data for motion so the gallery stays still.

The game builds directly from these optimized GLBs. The optional preparation script requires the original exports from the task IDs listed in sources.json. The description fields reproduce metadata returned by the service and may be abbreviated. The large source downloads and temporary download URLs are excluded.

To reproduce optimization from those exports, place them in raw/ using the source names in sources.json, then run the commands below from the project root in a working copy.

```sh
npm ci --prefix prepare
node prepare/optimize.mjs
node build.mjs
```

The inspection report records the geometry, texture sizes, checksums and bounds of this release. It was generated from Meshy CLI 1.1.1 local inspection and the matching GLB files.
