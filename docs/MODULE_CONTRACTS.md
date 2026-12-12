# Module contracts

## State and units
World coordinates are Canvas pixels; angles are radians; dt is seconds capped at 0.05 by the existing loop. GRID_COLS/ROWS=10, CELL_SIZE=416, WORLD_SIZE=4160 in core/config.js. Geometry or coordinate changes require map/physics/vehicles/NPC/UI integration. Buildings are {x,y,w,h}; pads {id,x,y,r,label,color}; preserve existing barrel shape.

State remains mutable for compatibility. Logical owners: player fields (player); wantedHeat/wanted/wantedDecayTimer (police); weaponIndex/fireTimer/spinUp/projectiles (weapons; NPCs produce enemy projectiles); vehicles (vehicles/shared combat); enemies (NPCs/shared combat); cash/pickups (economy with existing player/NPC reward paths); effects (effects); camera/time (core). Use exported operations where available. Do not rename fields or replace arrays across lanes without review.

Persistence retains vice_grid_vi_save_v1 and existing cash, kills, appearance, weaponIndex fields. Attachments/perks are not currently persisted. Future versions must handle older saves and malformed data.

## Canonical interfaces
- map/map.js: generateWorld(state), renderWorld(ctx,state,view).
- map/districts.js: getDistrictAt(x,y), getDistrictForCell(col,row), getGridLabelAt(x,y).
- physics/collision.js: pointInAnyBuilding(x,y,buildings,padding=0), resolveCircleBuildings(entity,buildings).
- player/player.js: updatePlayer(state,input,dt,canvas), renderPlayer(ctx,state), setPlayerAppearance(state,partial).
- player/health.js: damagePlayer(state,amount), respawnPlayer(state).
- weapons/selection.js: getActiveWeapon(state), selectWeapon(state,index).
- weapons/weapons.js: updateWeapons(state,input,dt), renderWeapons(ctx,state).
- core/combat.js: damageVehicle(state,vehicle,amount), triggerExplosion(state,x,y,radius,maxDamage).
- vehicles/vehicles.js: spawnInitialVehicles, getActiveVehicle, tryToggleVehicle, updateVehicles, renderVehicles.
- npcs/enemies.js: damageEnemy, updateEnemies, renderEnemies.
- police/wanted.js: addWantedHeat(state,amount), updateWanted(state,dt), clearWanted(state).
- economy/pickups.js: collectPickups(state,dt), called in the existing player update order.
- persistence/profile.js: saveProfile(state), loadSavedProfile(state).
- ui/hud.js: registerHudAction({id,label,onClick}), openPluginModal(title,contentNodeOrHtml), closePluginModal(), closeAllModals(). Prefer DOM nodes/textContent for dynamic or untrusted content. IDs must be unique.
- core/events.js: events.on(name,handler) returns unsubscribe; events.emit(name,payload) notifies synchronously. Do not mutate payloads.

## Existing events
| Event | Payload |
| --- | --- |
| player:shoot | {weapon,x,y}; baseline flame path does not emit |
| player:appearanceChanged | appearance object |
| player:wasted | {penalty} |
| weapon:changed | {index,weapon} |
| enemy:killed | {enemy} |
| wanted:changed | {stars}; also emitted on clear |
| vehicle:toggle | {inVehicle,vehicle?} |
| explosion | {x,y,radius} |
| hud:toast | string |

New events use lane:action naming, additive documented payloads and unsubscribe on disposal. Breaking changes need integration review.

LOCKED mobile aim: input.aim3d is transient {origin:{x,y,z},direction:{x,y,z},cross}; direction unit vector, z height in world pixels. Optional projectile/flame z/vz extend legacy fields; absence retains planar update. triggerExplosion optional sixth height argument is world pixels; absent preserves baseline splash. No save schema change.
