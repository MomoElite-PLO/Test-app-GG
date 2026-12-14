# Ocean Drive realism asset pilot

This test branch starts from the Walking Speed draft, `ddbc5eafa32d374f4d954b6d955743a85e54d422`. It changes art around one Ocean Drive block without changing routes, collisions, camera settings, illumination settings, signing or the default launch position. The main branch and the Walking Speed draft are untouched.

## Source assets and where they appear

| Source | In-game placement |
| --- | --- |
| [Poly Haven Concrete Pavement](https://polyhaven.com/a/concrete_pavement) and [Worn Asphalt](https://polyhaven.com/a/worn_asphalt) | Existing sidewalk tops and a continuous hero street finish; separate color, normal and roughness maps. |
| [Poly Haven Painted Plaster Wall](https://polyhaven.com/a/painted_plaster_wall) and [Outdoor Table Chair Set 01](https://polyhaven.com/a/outdoor_table_chair_set_01) | Hero café façade and one patio set. Prior furniture remains a fallback if the model fails to load. |
| [Innerscene Street Furniture Kit](https://www.innerscene.com/tools/library/3d-parts/sidewalk-and-street-furniture-kit-1d4f6cc5) | One promenade bench and a hydrant and drain selected from the source assembly. The whole kit is not loaded. |
| [Mint Coconut Palm Tree](https://mint.gg/free-3d-models/coconut-palm-tree) | One foreground palm replaces the same procedural location, with a fallback. |
| [MakeHuman core mesh](https://www.makehumancommunity.org/about/license.html) | The head/upper-neck topology is retargeted into the existing dressed player rig near the pilot block. No full human-body or new apparel model is bundled. |

Exact CC0 provenance and transformations are recorded in the source notes and [asset inventory](../assets/ASSET_LICENSES.md). Roughly 2 MB of local, optimized files are added. No model or texture fetch is required from a public CDN at runtime.

## Compare the scene

- Serve the regular app locally; append `?walk=1` for the existing browser-only reference walk. The pilot assets appear by default in this branch; append `&assets=0` for a local fallback comparison. This visual switch is not saved.
- Use the same portrait/landscape orientation, camera anchor, time of day and Balanced quality on both versions. The screenshot comparison used the actual before and after branches in landscape Chromium, with external requests blocked.
- In the browser developer console, `VICE_GRID.realismReport()` lists individual asset readiness, including texture readiness, patio, each prop and whether the player currently uses the new head mesh. Player head adaptation is limited to walking near Ocean Drive.
- Validate motion, collision, actual iPhone rendering and frame timing yourself before widening the pilot. Browser and Xcode tests do not establish phone thermal performance.

Do not extrapolate the art kit across the city until the owner has reviewed the matched captures. See the existing [iPhone build instructions](../mobile/ios/README.md).
