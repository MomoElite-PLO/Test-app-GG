# Ocean Drive pilot — asset provenance

All three production assets are derivatives of original Poly Haven assets,
distributed under [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/).
See [Poly Haven's asset license](https://polyhaven.com/license).

- **Painted Plaster Wall** by Amal Kumar:
  [asset page](https://polyhaven.com/a/painted_plaster_wall) ·
  [download manifest](https://api.polyhaven.com/files/painted_plaster_wall).
  The source 1K diffuse and OpenGL normal JPGs were checksum-checked against
  the official manifest, downsampled to 512² and compressed for offline mobile
  use. The diffuse's values were neutralized to preserve the project's warm
  art-direction tint while retaining the photographed wear. The neutral
  mortar-scale detail is placed at ~2 m per texture repeat on the café fascia.
- **Outdoor Table Chair Set 01** by James Ray Cock:
  [asset page](https://polyhaven.com/a/outdoor_table_chair_set_01) ·
  [download manifest](https://api.polyhaven.com/files/outdoor_table_chair_set_01).
  The 1K glTF, shared geometry buffer, and six surface texture inputs were
  checksum-checked. Embedded as one self-contained 572 KiB GLB with geometry
  unchanged and JPEG diffuse/ARM resized to 384² and normal maps to 256².
  The existing procedural patio batch remains the fallback until the local
  GLB loads successfully. Replaced only one café patio group; no collision
  changes, external runtime asset network calls, or storefront layout edits.
