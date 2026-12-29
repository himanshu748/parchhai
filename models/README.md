# The collection

Chutki and Tara were created for Parchhai with Meshy Pro. Each used a separate reference design and image-to-3D task. The earlier Keeper study, Golden Candle Lantern and Helioprism carry [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Keep the attribution and license with those three models. See [sources.json](sources.json) for the task IDs.

| Meshy asset | Role | Original triangles | Game triangles | Height | Texture |
| --- | --- | ---: | ---: | ---: | ---: |
| Chutki | Sun sister, lamp carrier | 14,806 | 14,806 | 1.62 m | 1024 × 1024 |
| Tara | Moon sister, lotus carrier | 13,714 | 13,714 | 1.68 m | 1024 × 1024 |
| Little Crimson Lantern Keeper | Early character study in the collection | 252,284 | 12,500 | 1.54 m | 1024 × 1024 |
| Golden Candle Lantern | Ordinary light pickups | 84,368 | 2,600 | 0.76 m | 512 × 512 |
| Helioprism | Rotating gate lock, named the Sunstone in the story | 1,050,478 | 10,000 | 1.19 m | 768 × 768 |

All five exports use Y up, with the origin centred at the base. The game instances and scales the models to fit each stone. The files contain no rig or baked clips. Foot motion comes from the game code. A circle of light marks a valid destination.

## Adaptations

The first three assets were simplified. The sisters retain the triangle counts of their smart-topology exports. Each model uses one embedded base colour texture and a custom material for warm light. Normal and metalness maps were removed. A single shared geometry is used for the lanterns. The Keeper has a separate copy of its position data for motion so the gallery stays still.

The game builds directly from these optimized GLBs. The optional preparation script requires the original exports from the task IDs listed in sources.json. The description fields reproduce metadata returned by the service and may be abbreviated. The large source downloads and temporary download URLs are excluded.

To reproduce optimization from those exports, place them in raw/ using the source names in sources.json, then run the commands below from the project root in a working copy.

```sh
npm ci --prefix prepare
node prepare/optimize.mjs
node build.mjs
```

The inspection report records the geometry, texture sizes, checksums and bounds of this release. The earlier records use Meshy CLI 1.1.1. The two newer records come from the GLB accessors, embedded images and file hashes.
