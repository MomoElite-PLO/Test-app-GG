# Ocean Drive pilot props

All geometry and textures in this directory derive from the original publisher files linked below. Both publisher pages explicitly designate the downloads CC0; see the [CC0 dedication](https://creativecommons.org/publicdomain/zero/1.0/). Downloads inspected December 13/14, 2026. The runtime uses embedded local materials and textures only.

| Local model | Source | Adaptation |
|---|---|---|
| bench.glb | [Innerscene – Sidewalk and street furniture kit](https://www.innerscene.com/tools/library/3d-parts/sidewalk-and-street-furniture-kit-1d4f6cc5), Innerscene original, CC0 | Selected hardwood slats and the supporting metal in the bench bounds, rebased to the ground; repacked selected indices, attributes and materials. 331 triangles, no remaining city building, pavement or unrelated kit geometry. |
| hydrant.glb | Same Innerscene kit | Selected red hydrant and yellow cap, rebased, downsized texture maps and repacked. 316 triangles. |
| drain.glb | Same Innerscene kit | Selected the rectangular cast-iron inlet from the grouped metal mesh and rebased it, repacked one material. 12 triangles. |
| coconut-palm.glb | [Mint – Coconut Palm Tree GLB](https://mint.gg/free-3d-models/coconut-palm-tree), CC0 1.0 | Rebased at the trunk bottom, downsized three embedded texture maps to maximum 512 px, simplified then quantized. 17,000 triangles, one mesh, 837,380 bytes. KHR_mesh_quantization stores narrower vertex attributes; it does not depend on a separately fetched compression decoder. Used once near the promenade. |

Source SHA-256: Innerscene GLB `8bb832bae688a331aaf4b6a4a7288b29a7013732253445926c22f67b8605a27b`; Mint GLB `0d7ec0e181c5c94b5de2893368f6c65402f02a2c7dc919ca8ea80a3ad265006c`.

These are visual placements only. The base game seed, map geometry and collision rules are unchanged.
