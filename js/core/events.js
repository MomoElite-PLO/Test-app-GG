// Lightweight Pub/Sub EventBus to decouple modules across parallel branches.
// Example:
//   events.on("enemy:killed", ({ enemy, cash }) => { ... });
//   events.emit("weapon:changed", { weapon });

class EventBus {
  constructor() {
    this.listeners = new Map();
  }

  on(eventName, handler) {
    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, new Set());
    }
    this.listeners.get(eventName).add(handler);
    return () => this.off(eventName, handler);
  }

  off(eventName, handler) {
    const set = this.listeners.get(eventName);
    if (set) set.delete(handler);
  }

  emit(eventName, payload) {
    const set = this.listeners.get(eventName);
    if (!set) return;
    for (const handler of set) {
      try {
        handler(payload);
      } catch (err) {
        console.error(`[EventBus:${eventName}]`, err);
      }
    }
  }
}

export const events = new EventBus();
