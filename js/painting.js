import * as THREE from 'three';
import { buildPartMesh, buildSubAssemblyMesh } from './assembly.js';

export const PAINT_COLORS = [
  { id: 'mecha-white', name: 'Branco Estúdio', hex: '#f8fafc' },
  { id: 'cobalt-blue', name: 'Azul Cobalto', hex: '#2563eb' },
  { id: 'crimson-red', name: 'Vermelho Carmesim', hex: '#dc2626' },
  { id: 'signal-yellow', name: 'Amarelo Sinal', hex: '#facc15' },
  { id: 'gunmetal', name: 'Gunmetal', hex: '#475569' },
  { id: 'silver', name: 'Prata Metálico', hex: '#e2e8f0' },
  { id: 'gold', name: 'Dourado', hex: '#eab308' },
  { id: 'copper', name: 'Cobre', hex: '#c2410c' }
];

export const PAINT_FINISHES = [
  { id: 'matte', label: 'Fosco', roughness: 0.88, metalness: 0.02, envMapIntensity: 0.45 },
  { id: 'gloss', label: 'Brilhante', roughness: 0.12, metalness: 0.08, envMapIntensity: 1.35 },
  { id: 'metallic', label: 'Metálico', roughness: 0.24, metalness: 0.9, envMapIntensity: 1.75 }
];

class PaintSoundFX {
  constructor() {
    this.ctx = null;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  playStroke(mode = 'brush') {
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const duration = mode === 'airbrush' ? 0.15 : 0.045;
    const bufferSize = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      const env = Math.sin((i / bufferSize) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = mode === 'airbrush' ? 'highpass' : 'bandpass';
    filter.frequency.setValueAtTime(mode === 'airbrush' ? 1900 : 1200, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(mode === 'airbrush' ? 0.12 : 0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.004, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(now);
  }
}

export class PaintingManager {
  constructor(scene, camera, domElement, state, callbacks = {}) {
    this.scene = scene;
    this.camera = camera;
    this.domElement = domElement;
    this.state = state;
    this.callbacks = callbacks;
    this.sfx = new PaintSoundFX();

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pointerDownPos = { x: 0, y: 0 };
    this.isBrushing = false;
    this.lastSoundTime = 0;

    this.kitData = null;
    this.paintGroup = new THREE.Group();
    this.paintGroup.visible = false;
    this.scene.add(this.paintGroup);

    this.modelGroup = new THREE.Group();
    this.paintGroup.add(this.modelGroup);

    this.partSurfaces = new Map();
    this.hitMeshes = [];

    this.buildStand();
    this.bindEvents();
  }

  buildStand() {
    const baseMat = new THREE.MeshStandardMaterial({
      color: '#334155',
      roughness: 0.55,
      metalness: 0.25
    });
    const baseDisc = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.5, 0.12, 36), baseMat);
    baseDisc.position.y = 0.06;
    baseDisc.receiveShadow = true;
    baseDisc.castShadow = true;
    this.paintGroup.add(baseDisc);

    const columnMat = new THREE.MeshStandardMaterial({
      color: '#475569',
      roughness: 0.45,
      metalness: 0.35
    });
    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.45, 20), columnMat);
    column.position.y = 0.32;
    column.castShadow = true;
    this.paintGroup.add(column);
  }

  loadKit(kitData) {
    this.kitData = kitData;
    const { x, y, z } = kitData.assemblyRig.position;
    this.paintGroup.position.set(x, y, z);
  }

  findPartData(partId) {
    if (!this.kitData) return null;
    for (const runner of this.kitData.runners) {
      const found = runner.parts.find((p) => p.id === partId);
      if (found) return found;
    }
    return null;
  }

  getFinishSpec(finishId) {
    return PAINT_FINISHES.find((f) => f.id === finishId) || PAINT_FINISHES[0];
  }

  createPartSurface(group, partId, roughness = 0.35, metalness = 0.12) {
    const subEntries = [];
    const finishSpec = this.getFinishSpec(this.state.paintFinish);

    group.traverse((child) => {
      if (!child.isMesh || !child.material) return;

      const baseHex = `#${child.material.color.getHexString()}`;
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 4;

      child.material.dispose();
      child.material = new THREE.MeshStandardMaterial({
        map: texture,
        roughness: roughness ?? finishSpec.roughness,
        metalness: metalness ?? finishSpec.metalness,
        envMapIntensity: 1.0
      });
      child.userData.paintPartId = partId;
      this.hitMeshes.push(child);

      subEntries.push({ mesh: child, canvas, ctx, texture });
    });

    return { group, subEntries };
  }

  rebuildAssembledModel() {
    this.modelGroup.clear();
    this.partSurfaces.clear();
    this.hitMeshes = [];

    if (!this.kitData) return;

    if (this.kitData.hasPrep) {
      this.state.assembledParts.forEach((subId) => {
        const sub = (this.kitData.subAssemblies || []).find((s) => s.id === subId);
        const socket = sub ? this.kitData.assemblyRig.sockets[sub.targetSocketId] : null;
        if (!sub || !socket) return;

        const mesh = buildSubAssemblyMesh(this.kitData, subId, { ghost: false });
        mesh.position.set(socket.x, socket.y, socket.z);
        const surface = this.createPartSurface(mesh, subId, 0.34, 0.15);
        this.modelGroup.add(mesh);
        this.partSurfaces.set(subId, surface);
      });
      return;
    }

    this.state.assembledParts.forEach((partId) => {
      const partData = this.findPartData(partId);
      const socket = this.kitData.assemblyRig.sockets[partId];
      if (!partData || !socket) return;

      const mesh = buildPartMesh(partData, { ghost: false });
      mesh.position.set(socket.x, socket.y, socket.z);
      const surface = this.createPartSurface(mesh, partId, partData.roughness, partData.metalness);
      this.modelGroup.add(mesh);
      this.partSurfaces.set(partId, surface);
    });
  }

  setActive(active) {
    this.paintGroup.visible = active;
    this.isBrushing = false;
    if (this.callbacks.onOrbitLockChange) {
      this.callbacks.onOrbitLockChange(false);
    }
    if (active) {
      this.rebuildAssembledModel();
      this.domElement.style.cursor = 'grab';
    }
  }

  captureSnapshot(partId) {
    const surface = this.partSurfaces.get(partId);
    if (!surface) return null;
    return surface.subEntries.map((entry) => ({
      mesh: entry.mesh,
      dataUrl: entry.canvas.toDataURL(),
      roughness: entry.mesh.material.roughness,
      metalness: entry.mesh.material.metalness,
      envMapIntensity: entry.mesh.material.envMapIntensity
    }));
  }

  restoreSnapshot(snapList) {
    snapList.forEach((snap) => {
      const entry = this.partSurfaces
        .get(snap.mesh.userData.paintPartId)
        ?.subEntries.find((e) => e.mesh === snap.mesh);
      if (!entry) return;

      const img = new Image();
      img.onload = () => {
        entry.ctx.clearRect(0, 0, entry.canvas.width, entry.canvas.height);
        entry.ctx.drawImage(img, 0, 0);
        entry.mesh.material.roughness = snap.roughness;
        entry.mesh.material.metalness = snap.metalness;
        entry.mesh.material.envMapIntensity = snap.envMapIntensity ?? 1.0;
        entry.texture.needsUpdate = true;
      };
      img.src = snap.dataUrl;
    });
  }

  getTargetLabel(partId) {
    const partData = this.findPartData(partId);
    if (partData) return partData.name;
    const sub = (this.kitData?.subAssemblies || []).find((s) => s.id === partId);
    return sub ? sub.name : partId;
  }

  paintWholePart(partId, recordHistory = true) {
    if (!this.state.assembledParts.has(partId)) {
      if (this.callbacks.onNotify) {
        this.callbacks.onNotify('Apenas peças/subconjuntos já montados podem ser pintados.');
      }
      return;
    }

    const surface = this.partSurfaces.get(partId);
    if (!surface) return;

    if (recordHistory) {
      this.state.paintHistory.push({
        partId,
        snapshots: this.captureSnapshot(partId)
      });
    }

    const finishSpec = this.getFinishSpec(this.state.paintFinish);

    surface.subEntries.forEach((entry) => {
      entry.ctx.fillStyle = this.state.paintColor;
      entry.ctx.fillRect(0, 0, entry.canvas.width, entry.canvas.height);
      entry.mesh.material.roughness = finishSpec.roughness;
      entry.mesh.material.metalness = finishSpec.metalness;
      entry.mesh.material.envMapIntensity = finishSpec.envMapIntensity;
      entry.texture.needsUpdate = true;
    });

    this.state.paintedParts.add(partId);
    this.state.selectedPartId = partId;
    this.sfx.playStroke('airbrush');

    if (this.callbacks.onPaintApplied) {
      this.callbacks.onPaintApplied(
        this.getTargetLabel(partId),
        `peça inteira • ${finishSpec.label}`
      );
    }
  }

  paintDetailAtHit(hit, isNewStroke = false) {
    const partId = hit.object?.userData?.paintPartId;
    if (!partId || !this.state.assembledParts.has(partId)) return;

    const surface = this.partSurfaces.get(partId);
    if (!surface) return;

    if (isNewStroke) {
      this.state.paintHistory.push({
        partId,
        snapshots: this.captureSnapshot(partId)
      });
    }

    const finishSpec = this.getFinishSpec(this.state.paintFinish);
    const targetEntry = surface.subEntries.find((e) => e.mesh === hit.object) || surface.subEntries[0];
    if (!targetEntry) return;

    const w = targetEntry.canvas.width;
    const h = targetEntry.canvas.height;

    let px = w * 0.5;
    let py = h * 0.5;
    if (hit.uv) {
      px = hit.uv.x * w;
      py = (1 - hit.uv.y) * h;
    } else if (hit.point) {
      const localPt = hit.object.worldToLocal(hit.point.clone());
      px = (((localPt.x || 0) + 1) * 0.5) * w;
      py = (((localPt.y || 0) + 1) * 0.5) * h;
    }

    const radius = 14;
    targetEntry.ctx.save();
    targetEntry.ctx.fillStyle = this.state.paintColor;
    targetEntry.ctx.beginPath();
    targetEntry.ctx.arc(px, py, radius, 0, Math.PI * 2);
    targetEntry.ctx.fill();

    targetEntry.ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    targetEntry.ctx.lineWidth = 1.5;
    targetEntry.ctx.stroke();
    targetEntry.ctx.restore();

    targetEntry.mesh.material.roughness = finishSpec.roughness;
    targetEntry.mesh.material.metalness = finishSpec.metalness;
    targetEntry.mesh.material.envMapIntensity = finishSpec.envMapIntensity;
    targetEntry.texture.needsUpdate = true;

    this.state.paintedParts.add(partId);
    this.state.selectedPartId = partId;

    const now = performance.now();
    if (now - this.lastSoundTime > 70) {
      this.sfx.playStroke('brush');
      this.lastSoundTime = now;
    }

    if (isNewStroke && this.callbacks.onPaintApplied) {
      this.callbacks.onPaintApplied(
        this.getTargetLabel(partId),
        `detalhe com pincel • ${finishSpec.label}`
      );
    }
  }

  undoPaint() {
    const last = this.state.paintHistory.pop();
    if (!last || !last.snapshots) {
      if (this.callbacks.onNotify) {
        this.callbacks.onNotify('Nada para desfazer na pintura.');
      }
      return;
    }

    this.restoreSnapshot(last.snapshots);
    this.sfx.playStroke('brush');
    if (this.callbacks.onPaintChanged) {
      this.callbacks.onPaintChanged('Última pincelada/pintura desfeita.');
    }
  }

  resetAllPaint() {
    this.state.paintedParts.clear();
    this.state.paintHistory = [];
    this.rebuildAssembledModel();
    this.sfx.playStroke('brush');
    if (this.callbacks.onPaintChanged) {
      this.callbacks.onPaintChanged('Pintura resetada para o plástico original.');
    }
  }

  updatePointer(event) {
    const rect = this.domElement.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }

  raycastPart() {
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.hitMeshes, false);
    return hits.length > 0 ? hits[0] : null;
  }

  handlePointerMove = (event) => {
    if (this.state.currentStep !== 'paint') return;

    this.updatePointer(event);

    if (this.isBrushing && this.state.activeTool === 'brush') {
      const hit = this.raycastPart();
      if (hit) {
        this.paintDetailAtHit(hit, false);
      }
      return;
    }

    const hit = this.raycastPart();
    this.domElement.style.cursor = hit ? 'pointer' : 'grab';
  };

  handlePointerDown = (event) => {
    if (this.state.currentStep !== 'paint' || event.button !== 0) return;
    this.pointerDownPos = { x: event.clientX, y: event.clientY };
    this.updatePointer(event);

    if (this.state.activeTool === 'brush') {
      const hit = this.raycastPart();
      if (hit) {
        this.isBrushing = true;
        if (this.callbacks.onOrbitLockChange) {
          this.callbacks.onOrbitLockChange(true);
        }
        this.paintDetailAtHit(hit, true);
      }
    }
  };

  handlePointerUp = (event) => {
    if (this.state.currentStep !== 'paint' || event.button !== 0) return;

    if (this.isBrushing) {
      this.isBrushing = false;
      if (this.callbacks.onOrbitLockChange) {
        this.callbacks.onOrbitLockChange(false);
      }
      return;
    }

    const dist = Math.hypot(
      event.clientX - this.pointerDownPos.x,
      event.clientY - this.pointerDownPos.y
    );
    if (dist > 8) return;

    this.updatePointer(event);
    const hit = this.raycastPart();
    if (!hit) return;

    const targetId = hit.object?.userData?.paintPartId;
    if (!targetId) return;

    if (this.state.activeTool === 'airbrush') {
      this.paintWholePart(targetId, true);
    } else {
      this.paintDetailAtHit(hit, true);
    }
  };

  bindEvents() {
    this.domElement.addEventListener('pointermove', this.handlePointerMove);
    this.domElement.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointerup', this.handlePointerUp);
  }
}
