// Unified desktop (WASD + Mouse) and mobile (Twin-Stick Touch) input handler

import { audio } from "../audio/audio.js";

export function createInput(canvas, callbacks) {
  const input = {
    keys: new Set(),
    mouseX: window.innerWidth / 2,
    mouseY: window.innerHeight / 2,
    mouseDown: false,
    isTouch: false,
    touchSensitivity: 1,
    haptic: false,
    cameraScale: 1,
    cameraShake: true,
    handbrake: false,
    moveX: 0,
    moveY: 0,
    aimX: 0,
    aimY: 0,
    aimFiring: false,
    justPressedCar: false,
    stickMove: { id: null, ox: 0, oy: 0, dx: 0, dy: 0 },
    stickAim: { id: null, ox: 0, oy: 0, dx: 0, dy: 0 },
  };

  const modalOpen = () => [...document.querySelectorAll(".modal-backdrop")].some(e=>!e.classList.contains("hidden"));
  const mobileControlsEl = document.getElementById("mobile-controls");
  const moveZone = document.getElementById("stick-move");
  const aimZone = document.getElementById("stick-aim");
  const moveKnob = moveZone.querySelector(".stick-knob");
  const aimKnob = aimZone.querySelector(".stick-knob");
  const btnMobileCar = document.getElementById("btn-mobile-car");

  function enableTouchUI() {
    if (!input.isTouch) {
      input.isTouch = true;
      mobileControlsEl.classList.remove("hidden");
    }
  }

  if ("ontouchstart" in window || navigator.maxTouchPoints > 0) {
    enableTouchUI();
  }

  // Keyboard listeners
  window.addEventListener("keydown", (e) => {
    audio.ensureContext();
    const k = e.key.toLowerCase();
    if (modalOpen() && k !== "escape" && k !== "m") return;
    input.keys.add(k);

    if (k === "e") {
      input.justPressedCar = true;
    } else if (k === "m") {
      callbacks.onToggleMap?.();
    } else if (k === "escape") {
      callbacks.onCloseModals?.();
    } else if (k >= "1" && k <= "9") {
      callbacks.onSelectWeapon?.(parseInt(k, 10) - 1);
    } else if (k === "0") {
      callbacks.onSelectWeapon?.(9);
    }
  });

  window.addEventListener("keyup", (e) => {
    input.keys.delete(e.key.toLowerCase());
  });

  // Mouse listeners
  canvas.addEventListener("mousemove", (e) => {
    input.mouseX = e.clientX;
    input.mouseY = e.clientY;
  });

  canvas.addEventListener("mousedown", (e) => {
    if (e.button === 0) {
      audio.ensureContext();
      input.mouseDown = true;
    }
  });

  window.addEventListener("mouseup", (e) => {
    if (e.button === 0) input.mouseDown = false;
  });

  canvas.addEventListener("wheel", (e) => {
    callbacks.onCycleWeapon?.(e.deltaY > 0 ? 1 : -1);
  }, { passive: true });

  // Touch stick helper
  function bindStick(zoneEl, knobEl, stickState, isAim) {
    const maxRadius = 42;

    zoneEl.addEventListener("touchstart", (e) => {
      e.preventDefault();
      audio.ensureContext();
      enableTouchUI();
      if (stickState.id !== null) return;
      const t = e.changedTouches[0];
      const rect = zoneEl.getBoundingClientRect();
      stickState.id = t.identifier;
      stickState.ox = t.clientX;
      stickState.oy = t.clientY;
      knobEl.parentElement.style.transform = 'translate('+(t.clientX-rect.left-rect.width/2)+'px,'+(t.clientY-rect.top-rect.height/2)+'px)';
      if (input.haptic && navigator.vibrate) navigator.vibrate(12);
      updateStick(t.clientX, t.clientY);
    }, { passive: false });

    zoneEl.addEventListener("touchmove", (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier === stickState.id) {
          updateStick(t.clientX, t.clientY);
        }
      }
    }, { passive: false });

    const endStick = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === stickState.id) {
          stickState.id = null;
          stickState.dx = 0;
          stickState.dy = 0;
          knobEl.style.transform = "translate(0px, 0px)";
          knobEl.parentElement.style.transform = "";
          if (isAim) input.aimFiring = false;
        }
      }
    };

    zoneEl.addEventListener("touchend", endStick);
    zoneEl.addEventListener("touchcancel", endStick);

    function updateStick(cx, cy) {
      let dx = cx - stickState.ox;
      let dy = cy - stickState.oy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxRadius) {
        dx = (dx / dist) * maxRadius;
        dy = (dy / dist) * maxRadius;
      }
      const sx = dx / maxRadius * input.touchSensitivity, sy = dy / maxRadius * input.touchSensitivity;
      const norm = Math.max(1, Math.hypot(sx, sy));
      stickState.dx = sx / norm;
      stickState.dy = sy / norm;
      knobEl.style.transform = `translate(${dx}px, ${dy}px)`;
      if (isAim) {
        input.aimFiring = dist > 14;
      }
    }
  }

  bindStick(moveZone, moveKnob, input.stickMove, false);
  bindStick(aimZone, aimKnob, input.stickAim, true);

  btnMobileCar.addEventListener("touchstart", (e) => {
    e.preventDefault();
    audio.ensureContext();
    input.justPressedCar = true;
  }, { passive: false });
  btnMobileCar.addEventListener("click", () => {
    input.justPressedCar = true;
  });

  window.addEventListener("blur",()=>{ input.keys.clear(); input.mouseDown=false; input.aimFiring=false; input.handbrake=false; input.justPressedCar=false; for(const [stick,knob] of [[input.stickMove,moveKnob],[input.stickAim,aimKnob]]){stick.id=null;stick.dx=stick.dy=0;knob.style.transform="";knob.parentElement.style.transform="";} });

  // Per-frame vector resolver
  input.sample = () => {
    if (modalOpen()) { input.moveX=input.moveY=input.aimX=input.aimY=0; input.justPressedCar=false; input.handbrake=false; return; }
    let mx = 0;
    let my = 0;
    if (input.keys.has("w") || input.keys.has("arrowup")) my -= 1;
    if (input.keys.has("s") || input.keys.has("arrowdown")) my += 1;
    if (input.keys.has("a") || input.keys.has("arrowleft")) mx -= 1;
    if (input.keys.has("d") || input.keys.has("arrowright")) mx += 1;

    if (Math.hypot(input.stickMove.dx, input.stickMove.dy) > 0.12) {
      mx = input.stickMove.dx;
      my = input.stickMove.dy;
    } else {
      const len = Math.hypot(mx, my);
      if (len > 1) {
        mx /= len;
        my /= len;
      }
    }

    input.moveX = mx;
    input.moveY = my;
    input.aimX = input.stickAim.dx;
    input.aimY = input.stickAim.dy;
  };

  input.isFiring = () => !modalOpen() && (input.mouseDown || input.keys.has(" ") || input.aimFiring);

  input.consumeCarPress = () => {
    const pressed = input.justPressedCar;
    input.justPressedCar = false;
    return pressed;
  };

  return input;
}
