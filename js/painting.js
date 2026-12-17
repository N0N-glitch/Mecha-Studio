import * as THREE from 'three';
import { buildPartMesh } from './assembly.js';

export const PAINT_COLORS = [
  { id: 'mecha-white', name: 'Branco Estúdio', hex: '#f1f5f9' },
  { id: 'cobalt-blue', name: 'Azul Cobalto', hex: '#2563eb' },
  { id: 'crimson-red', name: 'Vermelho Carmesim', hex: '#dc2626' },
  { id: 'signal-yellow', name: 'Amarelo Sinal', hex: '#facc15' },
  { id: 'gunmetal', name: 'Gunmetal', hex: '#475569' },
  { id: 'silver', name: 'Prata Metálico', hex: '#e2e8f0' },
  { id: 'gold', name: 'Dourado', hex: '#eab308' },
  { id: 'copper', name: 'Cobre', hex: '#c2410c' }
];

export const PAINT_FINISHES = [
  { id: 'matte', label: 'Fosco', roughness: 0.78, metalness: 0.04 },
  { id: 'gloss', label: 'Brilhante', roughness: 0.16, metalness: 0.12 },
  { id: 'metallic', label: 'Metálico', roughness: 0.28, metalness: 0.82 }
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
      this.ctx.resume();
    }
  }

  playSpray(mode = 'airbrush') {
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const duration = mode === 'airbrush' ? 0.14 : 0.07;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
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
    filter.frequency.setValueAtTime(mode === 'airbrush' ? 1800 : 1100, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(mode === 'airbrush' ? 0.12 : 0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.005, now + duration);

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

    this.kitData = null;
    this.paintGroup = new THREE.Group();
    this.paintGroup.visible = false;
    this.scene.add(this.paintGroup);

    this.modelGroup = new THREE.Group();
    this.paintGroup.add(this.modelGroup);

    this.partMeshes = new Map();
    this.hitMeshes = [];
    this.hoveredPartId = null;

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
    this.rebuildAssembledModel();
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

  applyPaintStyleToMesh(group, partId, partData) {
    const custom = this.state.paintedParts.get(partId);
    const finishSpec = custom ? this.getFinishSpec(custom.finish) : null;

    group.traverse((child) => {
      if (!child.isMesh || !child.material) return;

      if (!child.userData.baseColor) {
        child.userData.baseColor = child.material.color.getHexString();
        child.userData.baseRoughness = child.material.roughness;
        child.userData.baseMetalness = child.material.metalness;
      }

      if (custom) {
        child.material.color.set(custom.color);
        child.material.roughness = finishSpec.roughness;
        child.material.metalness = finishSpec.metalness;
      } else {
        child.material.color.set(`#${child.userData.baseColor}`);
        child.material.roughness = child.userData.baseRoughness ?? partData.roughness;
        child.material.metalness = child.userData.baseMetalness ?? partData.metalness;
      }
      child.material.needsUpdate = true;
    });
  }

  rebuildAssembledModel() {
    this.modelGroup.clear();
    this.partMeshes.clear();
    this.hitMeshes = [];

    if (!this.kitData) return;

    this.state.assembledParts.forEach((partId) => {
      const partData = this.findPartData(partId);
      const socket = this.kitData.assemblyRig.sockets[partId];
      if (!partData || !socket) return;

      const mesh = buildPartMesh(partData, { ghost: false });
      mesh.position.set(socket.x, socket.y, socket.z);
      if (partData.geometryType === 'chestPlate') {
        mesh.rotation.x = Math.PI / 2;
      }

      this.applyPaintStyleToMesh(mesh, partId, partData);

      mesh.traverse((child) => {
        if (child.isMesh) {
          child.userData.paintPartId = partId;
          this.hitMeshes.push(child);
        }
      });

      this.modelGroup.add(mesh);
      this.partMeshes.set(partId, mesh);
    });
  }

  setActive(active) {
    this.paintGroup.visible = active;
    if (active) {
      this.rebuildAssembledModel();
      this.domElement.style.cursor = 'grab';
    } else {
      this.hoveredPartId = null;
    }
  }

  paintPart(partId) {
    if (!this.state.assembledParts.has(partId)) {
      if (this.callbacks.onNotify) {
        this.callbacks.onNotify('Apenas peças já montadas podem ser pintadas.');
      }
      return;
    }

    const partData = this.findPartData(partId);
    if (!partData) return;

    const prevEntry = this.state.paintedParts.get(partId) || null;
    this.state.paintHistory.push({
      partId,
      prevEntry: prevEntry ? { ...prevEntry } : null
    });

    const newEntry = {
      color: this.state.paintColor,
      finish: this.state.paintFinish,
      tool: this.state.activeTool
    };

    this.state.paintedParts.set(partId, newEntry);
    this.state.selectedPartId = partId;

    const mesh = this.partMeshes.get(partId);
    if (mesh) {
      this.applyPaintStyleToMesh(mesh, partId, partData);
      mesh.scale.setScalar(1.05);
      setTimeout(() => {
        if (mesh) mesh.scale.setScalar(1);
      }, 110);
    }

    this.sfx.playSpray(this.state.activeTool);

    const finishLabel = this.getFinishSpec(this.state.paintFinish).label;
    if (this.callbacks.onPaintApplied) {
      this.callbacks.onPaintApplied(partData, finishLabel);
    }
  }

  undoPaint() {
    const last = this.state.paintHistory.pop();
    if (!last) {
      if (this.callbacks.onNotify) {
        this.callbacks.onNotify('Nada para desfazer na pintura.');
      }
      return;
    }

    if (last.prevEntry) {
      this.state.paintedParts.set(last.partId, last.prevEntry);
    } else {
      this.state.paintedParts.delete(last.partId);
    }

    const partData = this.findPartData(last.partId);
    const mesh = this.partMeshes.get(last.partId);
    if (partData && mesh) {
      this.applyPaintStyleToMesh(mesh, last.partId, partData);
    }

    this.sfx.playSpray('brush');
    if (this.callbacks.onPaintChanged) {
      this.callbacks.onPaintChanged('Pintura desfeita.');
    }
  }

  resetAllPaint() {
    this.state.paintedParts.clear();
    this.state.paintHistory = [];
    this.rebuildAssembledModel();
    this.sfx.playSpray('brush');
    if (this.callbacks.onPaintChanged) {
      this.callbacks.onPaintChanged('Pintura resetada para o plástico original.');
    }
  }

  updatePointer(event) {
    const rect = this.domElement.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }

  handlePointerMove = (event) => {
    if (this.state.currentStep !== 'paint') return;

    this.updatePointer(event);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.hitMeshes, false);

    if (hits.length > 0) {
      this.hoveredPartId = hits[0].object.userData.paintPartId;
      this.domElement.style.cursor = 'pointer';
    } else {
      this.hoveredPartId = null;
      this.domElement.style.cursor = 'grab';
    }
  };

  handlePointerDown = (event) => {
    if (event.button !== 0) return;
    this.pointerDownPos = { x: event.clientX, y: event.clientY };
  };

  handlePointerUp = (event) => {
    if (event.button !== 0 || this.state.currentStep !== 'paint') return;

    const dist = Math.hypot(
      event.clientX - this.pointerDownPos.x,
      event.clientY - this.pointerDownPos.y
    );
    if (dist > 8) return;

    this.updatePointer(event);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.hitMeshes, false);

    if (hits.length > 0) {
      const targetId = hits[0].object.userData.paintPartId;
      if (targetId) {
        this.paintPart(targetId);
      }
    }
  };

  bindEvents() {
    this.domElement.addEventListener('pointermove', this.handlePointerMove);
    this.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.domElement.addEventListener('pointerup', this.handlePointerUp);
  }
}
