// HUD controller, weapon bar/drawer, and extensible plugin button/modal registry.
// Parallel Branch Tip: Call hud.registerHudAction() to add a new menu button without editing index.html!

import { audio } from "../audio/audio.js";
import { events } from "../core/events.js";
import { selectWeapon, getActiveWeapon } from "../weapons/selection.js";
import { respawnPlayer } from "../player/health.js";

export function createHud(state, minimap) {
  const wantedEl = document.getElementById("wanted-stars");
  const cashEl = document.getElementById("cash-val");
  const killsEl = document.getElementById("kills-val");
  const hpBar = document.getElementById("hp-bar");
  const hpText = document.getElementById("hp-text");
  const armorBar = document.getElementById("armor-bar");
  const armorText = document.getElementById("armor-text");
  const weaponBar = document.getElementById("weapon-bar");
  const activeWeaponName = document.getElementById("active-weapon-name");
  const activeWeaponTag = document.getElementById("active-weapon-tag");
  const toastEl = document.getElementById("toast-banner");
  const interactEl = document.getElementById("interact-prompt");

  const weaponDrawer = document.getElementById("weapon-drawer");
  const weaponGrid = document.getElementById("weapon-grid");
  const wastedOverlay = document.getElementById("wasted-overlay");
  const wastedSummary = document.getElementById("wasted-summary");
  const pluginActionsEl = document.getElementById("hud-plugin-actions");
  const pluginModal = document.getElementById("plugin-modal");
  const pluginModalTitle = document.getElementById("plugin-modal-title");
  const pluginModalBody = document.getElementById("plugin-modal-body");

  let toastTimer = null;
  const setText=(el,text)=>{text=String(text);if(el.textContent!==text)el.textContent=text;};
  const setWidth=(el,value)=>{if(el.style.width!==value)el.style.width=value;};

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add("hidden"), 2600);
  }

  function renderWanted(stars) {
    wantedEl.innerHTML = "";
    for (let i = 1; i <= 5; i++) {
      const span = document.createElement("span");
      span.className = "star" + (i <= stars ? " active" : "") + (stars >= 2 && i <= stars ? " flashing" : "");
      span.textContent = "★";
      wantedEl.appendChild(span);
    }
  }

  function buildWeaponUI() {
    weaponBar.innerHTML = "";
    weaponGrid.innerHTML = "";

    state.weapons.forEach((w, idx) => {
      const slot = document.createElement("button");
      slot.className = "w-slot" + (idx === state.player.weaponIndex ? " active" : "");
      slot.innerHTML = `<span class="w-key">${w.key}</span>${w.short}`;
      slot.addEventListener("click", () => selectWeapon(state, idx));
      weaponBar.appendChild(slot);

      const card = document.createElement("button");
      card.className = "weapon-card" + (idx === state.player.weaponIndex ? " active" : "");
      card.innerHTML = `
        <h3>${w.key}. ${w.name}</h3>
        <div class="w-role">${w.role}</div>
        <p>${w.description}</p>
      `;
      card.addEventListener("click", () => {
        selectWeapon(state, idx);
        weaponDrawer.classList.add("hidden");
      });
      weaponGrid.appendChild(card);
    });
  }

  function syncActiveWeapon() {
    const w = getActiveWeapon(state);
    activeWeaponName.textContent = w.name;
    activeWeaponTag.textContent = w.role;
    [...weaponBar.children].forEach((el, idx) => {
      el.classList.toggle("active", idx === state.player.weaponIndex);
    });
    [...weaponGrid.children].forEach((el, idx) => {
      el.classList.toggle("active", idx === state.player.weaponIndex);
    });
  }

  // Button bindings
  const btnMute = document.getElementById("btn-mute");
  btnMute.addEventListener("click", () => {
    const muted = audio.toggleMute();
    btnMute.classList.toggle("muted", muted);
    btnMute.textContent = muted ? "MUTE" : "SFX";
  });

  document.getElementById("btn-map").addEventListener("click", () => minimap.toggleFullMap());
  document.getElementById("minimap-wrap").addEventListener("click", () => minimap.toggleFullMap());
  document.getElementById("close-fullmap").addEventListener("click", () => minimap.closeFullMap());

  document.getElementById("btn-weapons").addEventListener("click", () => {
    weaponDrawer.classList.toggle("hidden");
  });
  document.getElementById("close-weapon-drawer").addEventListener("click", () => {
    weaponDrawer.classList.add("hidden");
  });
  document.getElementById("close-plugin-modal").addEventListener("click", () => {
    pluginModal.classList.add("hidden");
  });
  document.getElementById("btn-respawn").addEventListener("click", () => {
    wastedOverlay.classList.add("hidden");
    respawnPlayer(state);
  });

  // EventBus subscriptions
  events.on("hud:toast", showToast);
  events.on("weapon:changed", syncActiveWeapon);
  events.on("wanted:changed", ({ stars }) => renderWanted(stars));
  events.on("player:wasted", ({ penalty }) => {
    wastedSummary.textContent = `Hospital bills deducted $${penalty}. Your remaining cash and upgrades are safe.`;
    wastedOverlay.classList.remove("hidden");
  });

  buildWeaponUI();
  syncActiveWeapon();
  renderWanted(state.player.wanted);

  return {
    update() {
      const p = state.player;
      setText(cashEl,Math.floor(p.cash));
      setText(killsEl,p.kills);
      const hpPct = Math.max(0, (p.hp / p.maxHp) * 100);
      const armorPct = Math.max(0, (p.armor / p.maxArmor) * 100);
      setWidth(hpBar,`${hpPct}%`);
      setText(hpText,`HP ${Math.ceil(p.hp)}`);
      setWidth(armorBar,`${armorPct}%`);
      setText(armorText,`ARMOR ${Math.ceil(p.armor)}`);

      const pad = state.world.pads.find(q => Math.hypot(q.x-p.x,q.y-p.y) < q.r);
      const prompt = state.interactText || (pad ? (pad.id === 'safehouse' ? 'SAFE HOUSE · HEAL / SAVE' : 'AMMU-NATION · RESUPPLY') : '');
      if (prompt) {
        interactEl.textContent = prompt;
        interactEl.classList.remove("hidden");
      } else {
        interactEl.classList.add("hidden");
      }
    },

    isMenuOpen(){return !pluginModal.classList.contains("hidden")||!weaponDrawer.classList.contains("hidden")||!document.getElementById("fullmap-modal").classList.contains("hidden");},
    closeAllModals() {
      weaponDrawer.classList.add("hidden");
      pluginModal.classList.add("hidden");
      minimap.closeFullMap();
    },

    /**
     * Extension hook so parallel branches can add HUD buttons cleanly.
     */
    registerHudAction({ id, label, onClick }) {
      const existing = document.getElementById(`plugin-btn-${id}`);
      if (existing) existing.remove();
      const btn = document.createElement("button");
      btn.id = `plugin-btn-${id}`;
      btn.className = "icon-btn";
      btn.textContent = label;
      btn.addEventListener("click", onClick);
      pluginActionsEl.appendChild(btn);
      return btn;
    },

    openPluginModal(title, contentNodeOrHtml) {
      pluginModalTitle.textContent = title;
      if (typeof contentNodeOrHtml === "string") {
        pluginModalBody.innerHTML = contentNodeOrHtml;
      } else {
        pluginModalBody.innerHTML = "";
        pluginModalBody.appendChild(contentNodeOrHtml);
      }
      pluginModal.classList.remove("hidden");
    },

    closePluginModal() {
      pluginModal.classList.add("hidden");
    },
  };
}
