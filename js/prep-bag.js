/**
 * Gerencia a etapa de Pré-Montagem: agrupa peças cortadas por saquinho
 * e permite abrir/rasgar cada saquinho passando o dedo ou cursor, variando
 * a abertura conforme velocidade, ângulo e direção do movimento.
 */
export class PrepBagManager {
  constructor(state, callbacks = {}) {
    this.state = state;
    this.callbacks = callbacks;

    this.bags = new Map(); // bagId -> { id, title, partIds, progress, tearPath, lastPoint, isOpen }
    this.activeBagId = null;
    this.isDragging = false;
  }

  buildBagsFromKit(kitData) {
    this.bags.clear();
    if (!kitData) return;

    const allParts = kitData.runners.flatMap((r) => r.parts);
    allParts.forEach((part, index) => {
      const bagId = part.bagLabel || `Saquinho • ${part.name}`;
      if (!this.bags.has(bagId)) {
        this.bags.set(bagId, {
          id: bagId,
          title: bagId,
          orderIndex: index,
          partIds: [],
          progress: 0, // 0..1
          tearPoints: [], // { x, y, width, angle }
          lastPos: null,
          lastTime: 0,
          isOpen: false
        });
      }
      this.bags.get(bagId).partIds.push(part.id);
    });
  }

  getDetachedBags() {
    const result = [];
    this.bags.forEach((bag) => {
      const hasDetachedPart = bag.partIds.some((id) => this.state.detachedParts.has(id));
      if (hasDetachedPart) {
        const alreadyOpened = bag.isOpen || this.state.openedBags.has(bag.id);
        result.push({
          ...bag,
          isOpen: alreadyOpened,
          progress: alreadyOpened ? 1 : bag.progress
        });
      }
    });
    return result;
  }

  startTear(bagId, x, y) {
    const bag = this.bags.get(bagId);
    if (!bag || bag.isOpen || this.state.openedBags.has(bagId)) return;

    this.activeBagId = bagId;
    this.isDragging = true;
    bag.lastPos = { x, y };
    bag.lastTime = performance.now();
    bag.tearPoints.push({ x, y, width: 6, angle: 0 });
  }

  // Avança o rasgo conforme distância, velocidade e direção do movimento
  moveTear(bagId, x, y) {
    if (!this.isDragging || this.activeBagId !== bagId) return;
    const bag = this.bags.get(bagId);
    if (!bag || bag.isOpen) return;

    const now = performance.now();
    const prev = bag.lastPos || { x, y };
    const dt = Math.max(now - (bag.lastTime || now), 8);

    const dx = x - prev.x;
    const dy = y - prev.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 1.5) return;

    const speed = dist / dt; // px/ms
    const angle = Math.atan2(dy, dx);

    // Movimento mais rápido ou mais amplo cria rasgo mais largo e maior avanço
    const tearWidth = Math.min(22, Math.max(5, 5 + speed * 14 + dist * 0.12));
    const gain = Math.min(0.18, (dist * (0.0028 + Math.min(speed, 2.5) * 0.0018)));

    bag.progress = Math.min(1, bag.progress + gain);
    bag.tearPoints.push({ x, y, width: tearWidth, angle });
    bag.lastPos = { x, y };
    bag.lastTime = now;

    if (this.callbacks.onTearUpdate) {
      this.callbacks.onTearUpdate(bag);
    }

    if (bag.progress >= 1) {
      this.completeBagOpen(bagId);
    }
  }

  endTear() {
    this.isDragging = false;
    this.activeBagId = null;
  }

  completeBagOpen(bagId) {
    const bag = this.bags.get(bagId);
    if (!bag) return;

    bag.progress = 1;
    bag.isOpen = true;
    this.isDragging = false;
    this.activeBagId = null;
    this.state.openedBags.add(bagId);

    if (this.callbacks.onBagOpened) {
      this.callbacks.onBagOpened(bag);
    }
  }

  areAllDetachedBagsOpen() {
    const detachedBags = this.getDetachedBags();
    if (detachedBags.length === 0) return false;
    return detachedBags.every((b) => b.isOpen);
  }
}
