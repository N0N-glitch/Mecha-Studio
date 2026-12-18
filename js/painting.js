import * as THREE from 'three';

export const FINISH_PRESETS = {
  standard: {
    id: 'standard',
    label: 'Padrão',
    roughness: 0.45,
    metalness: 0.08
  },
  matte: {
    id: 'matte',
    label: 'Fosco',
    roughness: 0.92,
    metalness: 0.02
  },
  glossy: {
    id: 'glossy',
    label: 'Brilhante',
    roughness: 0.14,
    metalness: 0.12
  },
  metallic: {
    id: 'metallic',
    label: 'Metálico',
    roughness: 0.24,
    metalness: 0.88
  }
};

export const PAINT_PALETTE = [
  '#f8fafc', '#cbd5e1', '#64748b', '#1e293b', '#0f172a', '#ef4444',
  '#f97316', '#f59e0b', '#facc15', '#84cc16', '#22c55e', '#10b981',
  '#06b6d4', '#38bdf8', '#2563eb', '#4f46e5', '#8b5cf6', '#ec4899'
];

const DRAG_TOLERANCE_PX = 6;

export class PaintManager {
  constructor(scene, camera, domElement, controls, state, targetGroup, callbacks = {}) {
    this.scene = scene;
    this.camera = camera;
    this.domElement = domElement;
    this.controls = controls;
    this.state = state;
    this.targetGroup = targetGroup;
    this.callbacks = callbacks;

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.enabled = false;

    this.pointerDownInfo = null;
    this.isDrawing = false;
    this.activeMesh = null;
    this.activeMatIndex = 0;
    this.lastUV = null;
    this.strokeBeforeSnapshot = null;

    this.undoStack = [];
    this.redoStack = [];
    this.maxHistory = 40;

    this.bindEvents();
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled) {
      this.endStroke();
      this.pointerDownInfo = null;
      if (this.controls) this.controls.enabled = true;
      this.domElement.style.cursor = 'grab';
    } else {
      this.updateCursor();
    }
  }

  updateCursor() {
    if (!this.enabled) {
      this.domElement.style.cursor = 'grab';
      return;
    }
    this.domElement.style.cursor = this.state.paintTool === 'brush' ? 'crosshair' : 'pointer';
  }

  getFinishProps(finishKey) {
    return FINISH_PRESETS[finishKey] || FINISH_PRESETS.standard;
  }

  getMaterialSlotCount(mesh) {
    if (mesh.geometry && mesh.geometry.type === 'BoxGeometry') {
      return 6;
    }
    return Array.isArray(mesh.material) ? mesh.material.length : 1;
  }

  resolveMaterialIndex(mesh, hit) {
    const slotCount = this.getMaterialSlotCount(mesh);
    if (slotCount <= 1) return 0;
    const rawIdx = hit && hit.face && typeof hit.face.materialIndex === 'number'
      ? hit.face.materialIndex
      : 0;
    return Math.max(0, Math.min(slotCount - 1, rawIdx));
  }

  ensureFaceCanvas(mesh, matIndex) {
    if (!mesh.userData.facePaintData) {
      mesh.userData.facePaintData = {};
    }

    const slotCount = this.getMaterialSlotCount(mesh);
    const sourceMaterials = Array.isArray(mesh.material)
      ? mesh.material
      : Array.from({ length: slotCount }, () => mesh.material);

    if (!Array.isArray(mesh.material) && slotCount > 1) {
      mesh.material = sourceMaterials.map((m) => m.clone());
    }

    const targetMat = Array.isArray(mesh.material)
      ? (mesh.material[matIndex] || mesh.material[0])
      : mesh.material;

    if (!mesh.userData.facePaintData[matIndex]) {
      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');

      const baseColorHex = '#' + targetMat.color.getHexString();
      ctx.fillStyle = baseColorHex;
      ctx.fillRect(0, 0, size, size);

      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.needsUpdate = true;

      targetMat.color.set('#ffffff');
      targetMat.map = texture;
      targetMat.needsUpdate = true;

      mesh.userData.facePaintData[matIndex] = {
        canvas,
        ctx,
        texture,
        material: targetMat
      };
    }

    return mesh.userData.facePaintData[matIndex];
  }

  getPaintableMeshes() {
    const meshes = [];
    this.targetGroup.traverse((obj) => {
      if (obj.isMesh && obj.visible) {
        meshes.push(obj);
      }
    });
    return meshes;
  }

  updatePointer(event) {
    const rect = this.domElement.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }

  raycastTarget(event) {
    this.updatePointer(event);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const meshes = this.getPaintableMeshes();
    if (meshes.length === 0) return null;
    const hits = this.raycaster.intersectObjects(meshes, false);
    return hits.length > 0 ? hits[0] : null;
  }

  drawStamp(ctx, x, y, size, color, shape) {
    ctx.save();
    ctx.fillStyle = color;

    if (shape === 'square') {
      const half = size / 2;
      ctx.fillRect(x - half, y - half, size, size);
    } else if (shape === 'triangle') {
      const h = size * 0.95;
      ctx.beginPath();
      ctx.moveTo(x, y - h * 0.6);
      ctx.lineTo(x + size * 0.6, y + h * 0.45);
      ctx.lineTo(x - size * 0.6, y + h * 0.45);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(x, y, size / 2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  drawSegment(mesh, matIndex, fromUV, toUV) {
    const faceData = this.ensureFaceCanvas(mesh, matIndex);
    const { canvas, ctx, texture, material } = faceData;
    if (!canvas || !ctx || !texture || !material) return;

    const size = Math.max(4, Number(this.state.brushSize) || 18);
    const color = this.state.paintColor || '#2563eb';
    const shape = this.state.brushShape || 'circle';

    const x0 = fromUV.x * canvas.width;
    const y0 = (1 - fromUV.y) * canvas.height;
    const x1 = toUV.x * canvas.width;
    const y1 = (1 - toUV.y) * canvas.height;

    const dist = Math.hypot(x1 - x0, y1 - y0);
    const step = Math.max(1, size * 0.22);
    const steps = Math.max(1, Math.ceil(dist / step));

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = x0 + (x1 - x0) * t;
      const y = y0 + (y1 - y0) * t;
      this.drawStamp(ctx, x, y, size, color, shape);
    }

    const finish = this.getFinishProps(this.state.paintFinish);
    material.roughness = finish.roughness;
    material.metalness = finish.metalness;
    texture.needsUpdate = true;
  }

  captureSnapshot(mesh, matIndex) {
    const faceData = this.ensureFaceCanvas(mesh, matIndex);
    const { canvas, ctx, material } = faceData;
    return {
      mesh,
      matIndex,
      colorHex: '#' + material.color.getHexString(),
      roughness: material.roughness,
      metalness: material.metalness,
      imageData: ctx.getImageData(0, 0, canvas.width, canvas.height)
    };
  }

  pushHistory(entry) {
    this.undoStack.push(entry);
    if (this.undoStack.length > this.maxHistory) {
      this.undoStack.shift();
    }
    this.redoStack.length = 0;
    this.notifyHistoryChange();
  }

  notifyHistoryChange() {
    if (this.callbacks.onHistoryChange) {
      this.callbacks.onHistoryChange({
        canUndo: this.undoStack.length > 0,
        canRedo: this.redoStack.length > 0
      });
    }
  }

  applyAirbrush(mesh, matIndex) {
    if (!mesh) return;

    const finish = this.getFinishProps(this.state.paintFinish);
    const before = this.captureSnapshot(mesh, matIndex);
    const faceData = this.ensureFaceCanvas(mesh, matIndex);
    const { canvas, ctx, texture, material } = faceData;

    ctx.fillStyle = this.state.paintColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    texture.needsUpdate = true;

    material.color.set('#ffffff');
    material.roughness = finish.roughness;
    material.metalness = finish.metalness;
    material.needsUpdate = true;

    const after = this.captureSnapshot(mesh, matIndex);
    this.pushHistory({ type: 'airbrush', before, after });

    if (this.callbacks.onAirbrush) {
      this.callbacks.onAirbrush(mesh, finish, matIndex);
    }
  }

  restoreSnapshot(snapshot) {
    if (!snapshot || !snapshot.mesh) return;
    const faceData = this.ensureFaceCanvas(snapshot.mesh, snapshot.matIndex ?? 0);
    const { ctx, texture, material } = faceData;

    if (snapshot.imageData && ctx && texture) {
      ctx.putImageData(snapshot.imageData, 0, 0);
      texture.needsUpdate = true;
    }

    if (snapshot.colorHex !== undefined) {
      material.color.set(snapshot.colorHex);
    }
    if (snapshot.roughness !== undefined) {
      material.roughness = snapshot.roughness;
    }
    if (snapshot.metalness !== undefined) {
      material.metalness = snapshot.metalness;
    }
    material.needsUpdate = true;
  }

  undo() {
    if (this.undoStack.length === 0) return false;
    const entry = this.undoStack.pop();
    this.restoreSnapshot(entry.before);
    this.redoStack.push(entry);
    this.notifyHistoryChange();
    return true;
  }

  redo() {
    if (this.redoStack.length === 0) return false;
    const entry = this.redoStack.pop();
    this.restoreSnapshot(entry.after);
    this.undoStack.push(entry);
    this.notifyHistoryChange();
    return true;
  }

  handlePointerDown = (event) => {
    if (!this.enabled) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;

    const hit = this.raycastTarget(event);
    this.pointerDownInfo = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      movedBeyondTolerance: false,
      hit
    };
  };

  handlePointerMove = (event) => {
    if (!this.enabled) return;

    if (this.pointerDownInfo && this.pointerDownInfo.pointerId === event.pointerId) {
      const dist = Math.hypot(
        event.clientX - this.pointerDownInfo.startX,
        event.clientY - this.pointerDownInfo.startY
      );
      if (dist > DRAG_TOLERANCE_PX) {
        this.pointerDownInfo.movedBeyondTolerance = true;
      }
    }

    if (this.state.paintTool !== 'brush') return;

    if (event.pointerType === 'mouse' && (event.buttons & 1) === 0) {
      this.endStroke();
      return;
    }

    if (
      !this.isDrawing &&
      this.pointerDownInfo &&
      this.pointerDownInfo.pointerId === event.pointerId &&
      this.pointerDownInfo.movedBeyondTolerance &&
      this.pointerDownInfo.hit &&
      this.pointerDownInfo.hit.uv
    ) {
      const startHit = this.pointerDownInfo.hit;
      const mesh = startHit.object;
      const matIndex = this.resolveMaterialIndex(mesh, startHit);

      this.strokeBeforeSnapshot = this.captureSnapshot(mesh, matIndex);
      this.isDrawing = true;
      this.activeMesh = mesh;
      this.activeMatIndex = matIndex;
      this.lastUV = startHit.uv.clone();
      if (this.controls) this.controls.enabled = false;

      this.drawSegment(this.activeMesh, this.activeMatIndex, this.lastUV, this.lastUV);
    }

    if (!this.isDrawing) return;

    const hit = this.raycastTarget(event);
    if (!hit || !hit.uv || hit.object !== this.activeMesh) return;

    const hitMatIndex = this.resolveMaterialIndex(hit.object, hit);
    if (hitMatIndex !== this.activeMatIndex) {
      this.lastUV = hit.uv.clone();
      return;
    }

    this.drawSegment(this.activeMesh, this.activeMatIndex, this.lastUV, hit.uv);
    this.lastUV = hit.uv.clone();
  };

  endStroke() {
    if (!this.isDrawing) return;

    if (this.activeMesh && this.strokeBeforeSnapshot) {
      const afterSnapshot = this.captureSnapshot(this.activeMesh, this.activeMatIndex);
      this.pushHistory({
        type: 'brush',
        before: this.strokeBeforeSnapshot,
        after: afterSnapshot
      });
    }

    this.isDrawing = false;
    this.activeMesh = null;
    this.activeMatIndex = 0;
    this.lastUV = null;
    this.strokeBeforeSnapshot = null;
    if (this.controls) this.controls.enabled = true;
  }

  handlePointerUp = (event) => {
    if (!this.enabled) return;

    const downInfo = this.pointerDownInfo;
    this.pointerDownInfo = null;

    if (this.state.paintTool === 'airbrush' && downInfo && downInfo.pointerId === event.pointerId) {
      const dist = Math.hypot(
        event.clientX - downInfo.startX,
        event.clientY - downInfo.startY
      );
      if (!downInfo.movedBeyondTolerance && dist <= DRAG_TOLERANCE_PX && downInfo.hit) {
        const mesh = downInfo.hit.object;
        const matIndex = this.resolveMaterialIndex(mesh, downInfo.hit);
        this.applyAirbrush(mesh, matIndex);
      }
      return;
    }

    if (this.state.paintTool === 'brush') {
      this.endStroke();
    }
  };

  handlePointerCancel = () => {
    this.pointerDownInfo = null;
    this.endStroke();
  };

  bindEvents() {
    this.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.domElement.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerCancel);
  }
}
