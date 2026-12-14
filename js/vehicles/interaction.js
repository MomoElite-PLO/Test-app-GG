// Shared eligibility rules for the touch prompt and actual boarding.
import { isTerrainSegmentClear, pointInAnyBuilding, staticObstacleHit, circleVehicleHit } from "../physics/collision.js";

export function canBoardVehicle(world, player, vehicle, vehicles=[]) {
  if (vehicle.wrecked || Math.hypot(vehicle.x-player.x, vehicle.y-player.y) >= 64) return false;
  const radius = player.radius ?? 15;
  if (!isTerrainSegmentClear(world, player, vehicle, "foot", radius)) return false;
  const distance = Math.hypot(vehicle.x-player.x, vehicle.y-player.y);
  const samples = Math.max(1, Math.ceil(distance / 5));
  for (let i = 1; i <= samples; i++) {
    const t = i / samples;
    if(vehicles.some(other=>other!==vehicle&&circleVehicleHit(player.x+(vehicle.x-player.x)*t,player.y+(vehicle.y-player.y)*t,radius,other)))return false;
    if (pointInAnyBuilding(player.x + (vehicle.x-player.x)*t, player.y + (vehicle.y-player.y)*t, world.buildings ?? [], radius)||staticObstacleHit(world,player.x+(vehicle.x-player.x)*t,player.y+(vehicle.y-player.y)*t,radius)) return false;
  }
  return true;
}

export function nearestBoardableVehicle(state) {
  let nearest = null, distance = 64;
  for (const vehicle of state.vehicles) {
    const d = Math.hypot(vehicle.x-state.player.x, vehicle.y-state.player.y);
    if (d < distance && canBoardVehicle(state.world, state.player, vehicle,state.vehicles)) {
      nearest = vehicle;
      distance = d;
    }
  }
  return nearest;
}

export function exitClearOfOtherCars(car, target, vehicles, radius) {
  const distance = Math.hypot(target.x-car.x, target.y-car.y);
  const samples = Math.max(1, Math.ceil(distance / 4));
  for (const other of vehicles) {
    if (other === car || Math.hypot(other.x-car.x, other.y-car.y) > distance + (other.w||52)/2 + radius + 5) continue;
    const cos = Math.cos(other.angle || 0), sin = Math.sin(other.angle || 0);
    for (let i = 1; i <= samples; i++) {
      const dx = car.x + (target.x-car.x)*i/samples-other.x;
      const dy = car.y + (target.y-car.y)*i/samples-other.y;
      const along = Math.max(0, Math.abs(dx*cos + dy*sin) - (other.w||52)/2);
      const across = Math.max(0, Math.abs(-dx*sin + dy*cos) - (other.h||25)/2);
      if (Math.hypot(along, across) < radius + 2) return false;
    }
  }
  return true;
}
