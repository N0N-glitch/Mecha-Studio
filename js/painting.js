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

    this.isDrawing = false;
    this.activeMesh = null;
    this.lastUV = null;
    this.strokeBeforeImage = null;

    this.undoStack = [];
    this.redoStack = [];
    this.maxHistory = 40;

    this.bindEvents();
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled) {
      this.endStroke();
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

  ensureMeshCanvas(mesh) {
    if (mesh.userData.paintCanvas && mesh.userData.paintCtx && mesh.userData.paintTexture) {
      return;
    }

    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    const baseColorHex = '#' + mesh.material.color.getHexString();
    ctx.fillStyle = baseColorHex;
    ctx.fillRect(0, 0, size, size);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;

    mesh.material = mesh.material.clone();
    mesh.material.color.set('#ffffff');
    mesh.material.map = texture;
    mesh.material.needsUpdate = true;

    mesh.userData.paintCanvas = canvas;
    mesh.userData.paintCtx = ctx;
    mesh.userData.paintTexture = texture;
    mesh.userData.baseColorHex = baseColorHex;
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

  drawSegment(mesh, fromUV, toUV) {
    const canvas = mesh.userData.paintCanvas;
    const ctx = mesh.userData.paintCtx;
    const texture = mesh.userData.paintTexture;
    if (!canvas || !ctx || !texture) return;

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
    mesh.material.roughness = finish.roughness;
    mesh.material.metalness = finish.metalness;
    texture.needsUpdate = true;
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

  applyAirbrush(mesh) {
    if (!mesh || !mesh.material) return;

    const finish = this.getFinishProps(this.state.paintFinish);
    const hasCanvas = Boolean(mesh.userData.paintCanvas && mesh.userData.paintCtx);

    const before = {
      type: 'airbrush',
      mesh,
      colorHex: '#' + mesh.material.color.getHexString(),
      roughness: mesh.material.roughness,
      metalness: mesh.material.metalness,
      imageData: hasCanvas
        ? mesh.userData.paintCtx.getImageData(
            0,
            0,
            mesh.userData.paintCanvas.width,
            mesh.userData.paintCanvas.height
          )
        : null
    };

    if (hasCanvas) {
      const { paintCanvas, paintCtx, paintTexture } = mesh.userData;
      paintCtx.fillStyle = this.state.paintColor;
      paintCtx.fillRect(0, 0, paintCanvas.width, paintCanvas.height);
      paintTexture.needsUpdate = true;
      mesh.material.color.set('#ffffff');
    } else {
      mesh.material = mesh.material.clone();
      mesh.material.color.set(this.state.paintColor);
    }

    mesh.material.roughness = finish.roughness;
    mesh.material.metalness = finish.metalness;
    mesh.material.needsUpdate = true;

    const after = {
      type: 'airbrush',
      mesh,
      colorHex: '#' + mesh.material.color.getHexString(),
      roughness: mesh.material.roughness,
      metalness: mesh.material.metalness,
      imageData: hasCanvas
        ? mesh.userData.paintCtx.getImageData(
            0,
            0,
            mesh.userData.paintCanvas.width,
            mesh.userData.paintCanvas.height
          )
        : null
    };

    this.pushHistory({ type: 'airbrush', before, after });

    if (this.callbacks.onAirbrush) {
      this.callbacks.onAirbrush(mesh, finish);
    }
  }

  restoreSnapshot(snapshot) {
    if (!snapshot || !snapshot.mesh) return;
    const mesh = snapshot.mesh;

    if (snapshot.imageData && mesh.userData.paintCtx && mesh.userData.paintTexture) {
      mesh.userData.paintCtx.putImageData(snapshot.imageData, 0, 0);
      mesh.userData.paintTexture.needsUpdate = true;
    }

    if (snapshot.colorHex !== undefined) {
      mesh.material.color.set(snapshot.colorHex);
    }
    if (snapshot.roughness !== undefined) {
      mesh.material.roughness = snapshot.roughness;
    }
    if (snapshot.metalness !== undefined) {
      mesh.material.metalness = snapshot.metalness;
    }
    mesh.material.needsUpdate = true;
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
    if (!hit) return;

    if (this.state.paintTool === 'airbrush') {
      this.applyAirbrush(hit.object);
      return;
    }

    if (this.state.paintTool === 'brush' && hit.uv) {
      const mesh = hit.object;
      this.ensureMeshCanvas(mesh);

      const { paintCanvas, paintCtx } = mesh.userData;
      this.strokeBeforeImage = {
        type: 'brush',
        mesh,
        colorHex: '#' + mesh.material.color.getHexString(),
        roughness: mesh.material.roughness,
        metalness: mesh.material.metalness,
        imageData: paintCtx.getImageData(0, 0, paintCanvas.width, paintCanvas.height)
      };

      this.isDrawing = true;
      this.activeMesh = mesh;
      this.lastUV = hit.uv.clone();
      if (this.controls) this.controls.enabled = false;

      this.drawSegment(mesh, this.lastUV, this.lastUV);
    }
  };

  handlePointerMove = (event) => {
    if (!this.enabled || !this.isDrawing || this.state.paintTool !== 'brush') return;
    if (event.pointerType === 'mouse' && (event.buttons & 1) === 0) {
      this.endStroke();
      return;
    }

    const hit = this.raycastTarget(event);
    if (!hit || !hit.uv || hit.object !== this.activeMesh) return;

    this.drawSegment(this.activeMesh, this.lastUV, hit.uv);
    this.lastUV = hit.uv.clone();
  };

  endStroke() {
    if (!this.isDrawing) return;

    if (this.activeMesh && this.strokeBeforeImage) {
      const { paintCanvas, paintCtx } = this.activeMesh.userData;
      const afterSnapshot = {
        type: 'brush',
        mesh: this.activeMesh,
        colorHex: '#' + this.activeMesh.material.color.getHexString(),
        roughness: this.activeMesh.material.roughness,
        metalness: this.activeMesh.material.metalness,
        imageData: paintCtx.getImageData(0, 0, paintCanvas.width, paintCanvas.height)
      };
      this.pushHistory({
        type: 'brush',
        before: this.strokeBeforeImage,
        after: afterSnapshot
      });
    }

    this.isDrawing = false;
    this.activeMesh = null;
    this.lastUV = null;
    this.strokeBeforeImage = null;
    if (this.controls) this.controls.enabled = true;
  }

  handlePointerUp = () => {
    this.endStroke();
  };

  bindEvents() {
    this.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.domElement.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
  }
}
