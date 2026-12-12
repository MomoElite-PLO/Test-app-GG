import { audio } from "../audio/audio.js";
import { spawnFloatingText, spawnParticles } from "../effects/effects.js";
import { saveProfile } from "../persistence/profile.js";

export function collectPickups(state, dt) {
  const p = state.player;
  // Collect pickups (cash, medkits, armor)
  for (let i = state.pickups.length - 1; i >= 0; i--) {
    const pk = state.pickups[i];
    pk.life -= dt;
    if (pk.life <= 0) {
      state.pickups.splice(i, 1);
      continue;
    }
    if (Math.hypot(p.x - pk.x, p.y - pk.y) < p.radius + 18) {
      if (pk.type === "cash") {
        p.cash += pk.amount;
        audio.playCash();
        spawnFloatingText(state, pk.x, pk.y, `+$${pk.amount}`, "#5dff9e");
        saveProfile(state);
      } else if (pk.type === "hp") {
        p.hp = Math.min(p.maxHp, p.hp + 25);
        audio.playCash();
        spawnFloatingText(state, pk.x, pk.y, "+25 HP", "#ff6b8b");
      } else if (pk.type === "armor") {
        p.armor = Math.min(p.maxArmor, p.armor + 25);
        audio.playCash();
        spawnFloatingText(state, pk.x, pk.y, "+25 ARMOR", "#62f5ff");
      }
      spawnParticles(state, pk.x, pk.y, 6, "#ffffff", 80, 0.25);
      state.pickups.splice(i, 1);
    }
  }
}
