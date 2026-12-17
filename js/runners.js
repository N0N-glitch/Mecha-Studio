import * as THREE from 'three';

class SoundFX {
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

  playSnip() {
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const bufferSize = this.ctx.sampleRate * 0.045;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.2));
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2200, now);
    filter.Q.setValueAtTime(2.5, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.045);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(now);
  }

  playDetach() {
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.09);

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }
}

function createRunnerLabelMesh(text, colorHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = colorHex;
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 112, 112);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 76px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 64, 68);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.BoxGeometry(0.55, 0.06, 0.55);
  const sideMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.45 });
  const topMat = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.4 });

  return new THREE.Mesh(geo, [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]);
}

function createPartMesh(partData) {
  const group = new THREE.Group();

  if (partData.geometryType === 'innerFrame') {
    const mat = new THREE.MeshStandardMaterial({
      color: partData.color,
      roughness: partData.roughness,
      metalness: partData.metalness
    });
    const core = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.24, 1.15), mat);
    core.castShadow = true;
    core.receiveShadow = true;
    group.add(core);

    const accentMat = new THREE.MeshStandardMaterial({
      color: '#ef4444',
      roughness: 0.35,
      metalness: 0.12
    });
    const coreCap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.52), accentMat);
    coreCap.position.set(0, 0.16, 0);
    coreCap.castShadow = true;
    group.add(coreCap);
  } else if (partData.geometryType === 'chestPlate') {
    const mat = new THREE.MeshStandardMaterial({
      color: partData.color,
      roughness: partData.roughness,
      metalness: partData.metalness
    });
    const main = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.32, 1.3), mat);
    main.castShadow = true;
    main.receiveShadow = true;
    group.add(main);

    const accentMat = new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      roughness: 0.35,
      metalness: 0.1
    });
    const hatch = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.14, 0.65), accentMat);
    hatch.position.set(0, 0.2, 0.08);
    hatch.castShadow = true;
    group.add(hatch);

    const ventMat = new THREE.MeshStandardMaterial({
      color: '#facc15',
      roughness: 0.4,
      metalness: 0.15
    });
    const ventL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.42), ventMat);
    ventL.position.set(-0.48, 0.18, -0.18);
    ventL.castShadow = true;
    group.add(ventL);

    const ventR = ventL.clone();
    ventR.position.x = 0.48;
    group.add(ventR);
  } else {
    const mat = new THREE.MeshStandardMaterial({
      color: partData.color,
      roughness: partData.roughness,
      metalness: partData.metalness
    });
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.24, 0.95), mat);
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    const crestMat = new THREE.MeshStandardMaterial({
      color: '#ef4444',
      roughness: 0.35,
      metalness: 0.1
    });
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.55), crestMat);
    crest.position.set(0, 0.18, 0);
    crest.castShadow = true;
    group.add(crest);
  }

  return group;
}

export class RunnerManager {
  constructor(scene, camera, domElement, state, callbacks = {}) {
    this.scene = scene;
    this.camera = camera;
    this.domElement = domElement;
    this.state = state;
    this.callbacks = callbacks;
    this.sfx = new SoundFX();

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pointerDownPos = { x: 0, y: 0 };

    this.gateMeshes = [];
    this.hoveredGate = null;
    this.partMeshes = new Map();
    this.partToGates = new Map();
    this.detachingAnims = [];
    this.runnerGroup = new THREE.Group();
    this.scene.add(this.runnerGroup);

    this.bindEvents();
  }

  loadKit(kitData) {
    this.runnerGroup.clear();
    this.gateMeshes = [];
    this.partMeshes.clear();
    this.partToGates.clear();
    this.detachingAnims = [];

    const runner = kitData.runners[0];
    const frameMat = new THREE.MeshStandardMaterial({
      color: runner.color,
      roughness: 0.42,
      metalness: 0.08
    });

    const w = runner.width;
    const d = runner.depth;
    const t = runner.thickness;
    const hw = w / 2;
    const hd = d / 2;

    const topBar = new THREE.Mesh(new THREE.CylinderGeometry(t / 2, t / 2, w, 12), frameMat);
    topBar.rotation.z = Math.PI / 2;
    topBar.position.set(0, 0.1, -hd);
    topBar.castShadow = true;

    const bottomBar = topBar.clone();
    bottomBar.position.z = hd;

    const leftBar = new THREE.Mesh(new THREE.CylinderGeometry(t / 2, t / 2, d, 12), frameMat);
    leftBar.rotation.x = Math.PI / 2;
    leftBar.position.set(-hw, 0.1, 0);
    leftBar.castShadow = true;

    const rightBar = leftBar.clone();
    rightBar.position.x = hw;

    // Hastes divisórias posicionadas fora do centro das peças
    const leftDivBar = leftBar.clone();
    leftDivBar.position.x = -1.05;

    const rightDivBar = leftBar.clone();
    rightDivBar.position.x = 1.05;

    const labelMesh = createRunnerLabelMesh(runner.label, '#0f766e');
    labelMesh.position.set(-hw + 0.35, 0.18, -hd - 0.32);
    labelMesh.castShadow = true;

    this.runnerGroup.add(
      topBar,
      bottomBar,
      leftBar,
      rightBar,
      leftDivBar,
      rightDivBar,
      labelMesh
    );

    runner.parts.forEach((part) => {
      const partMesh = createPartMesh(part);
      partMesh.position.set(part.position.x, part.position.y, part.position.z);
      partMesh.userData = { partId: part.id, partData: part };
      this.runnerGroup.add(partMesh);
      this.partMeshes.set(part.id, partMesh);

      const gateIds = [];

      part.gates.forEach((gate) => {
        const start = new THREE.Vector3(...gate.start);
        const end = new THREE.Vector3(...gate.end);
        const dir = new THREE.Vector3().subVectors(end, start);
        const length = dir.length();

        const gateGeo = new THREE.CylinderGeometry(0.065, 0.065, length, 12);
        const gateMat = new THREE.MeshStandardMaterial({
          color: '#f97316',
          emissive: '#ea580c',
          emissiveIntensity: 0.35,
          roughness: 0.32
        });

        const gateMesh = new THREE.Mesh(gateGeo, gateMat);
        gateMesh.position.copy(start).addScaledVector(dir, 0.5);
        gateMesh.position.y = Math.max(gateMesh.position.y, 0.22);
        gateMesh.quaternion.setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          dir.clone().normalize()
        );
        gateMesh.castShadow = true;

        // Hit-box invisível maior para facilitar toque no celular e clique preciso
        const hitGeo = new THREE.CylinderGeometry(0.18, 0.18, Math.max(length, 0.35), 10);
        const hitMat = new THREE.MeshBasicMaterial({ visible: false });
        const hitMesh = new THREE.Mesh(hitGeo, hitMat);
        hitMesh.position.copy(gateMesh.position);
        hitMesh.quaternion.copy(gateMesh.quaternion);
        hitMesh.userData = {
          gateId: gate.id,
          partId: part.id,
          partData: part,
          visualMesh: gateMesh
        };

        gateMesh.userData = {
          gateId: gate.id,
          partId: part.id,
          partData: part,
          visualMesh: gateMesh
        };

        this.runnerGroup.add(gateMesh);
        this.runnerGroup.add(hitMesh);
        this.gateMeshes.push(hitMesh);
        gateIds.push(gate.id);
      });

      this.partToGates.set(part.id, gateIds);
    });

    this.runnerGroup.position.set(
      runner.position.x,
      runner.position.y,
      runner.position.z
    );
  }

  updatePointer(event) {
    const rect = this.domElement.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }

  resetHover() {
    if (this.hoveredGate && this.hoveredGate.userData.visualMesh) {
      const vis = this.hoveredGate.userData.visualMesh;
      vis.material.color.set('#f97316');
      vis.material.emissive.set('#ea580c');
      vis.material.emissiveIntensity = 0.35;
      vis.scale.set(1, 1, 1);
    }
    this.hoveredGate = null;
    this.domElement.style.cursor = 'grab';
  }

  handlePointerMove = (event) => {
    if (this.state.currentStep !== 'cut') {
      this.resetHover();
      return;
    }

    this.updatePointer(event);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.gateMeshes, false);

    this.resetHover();

    if (hits.length > 0) {
      const hitObj = hits[0].object;
      this.hoveredGate = hitObj;
      const vis = hitObj.userData.visualMesh;
      if (vis) {
        vis.material.color.set('#fde047');
        vis.material.emissive.set('#eab308');
        vis.material.emissiveIntensity = 0.7;
        vis.scale.set(1.25, 1, 1.25);
      }
      this.domElement.style.cursor = 'crosshair';
    }
  };

  handlePointerDown = (event) => {
    if (event.button !== 0) return;
    this.pointerDownPos = { x: event.clientX, y: event.clientY };
  };

  handlePointerUp = (event) => {
    if (event.button !== 0 || this.state.currentStep !== 'cut') return;

    const dist = Math.hypot(
      event.clientX - this.pointerDownPos.x,
      event.clientY - this.pointerDownPos.y
    );
    if (dist > 8) return;

    this.updatePointer(event);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.gateMeshes, false);

    if (hits.length > 0) {
      this.cutGate(hits[0].object);
    }
  };

  cutGate(hitMesh) {
    const { gateId, partId, partData, visualMesh } = hitMesh.userData;
    if (this.state.cutGates.has(gateId)) return;

    this.state.cutGates.add(gateId);
    this.sfx.playSnip();

    if (visualMesh) {
      this.runnerGroup.remove(visualMesh);
    }
    this.runnerGroup.remove(hitMesh);
    this.gateMeshes = this.gateMeshes.filter((m) => m !== hitMesh);

    if (this.hoveredGate === hitMesh) {
      this.hoveredGate = null;
      this.domElement.style.cursor = 'grab';
    }

    const allGateIds = this.partToGates.get(partId) || [];
    const allCut = allGateIds.every((id) => this.state.cutGates.has(id));

    if (allCut && !this.state.detachedParts.has(partId)) {
      this.state.detachedParts.add(partId);
      this.sfx.playDetach();

      const partMesh = this.partMeshes.get(partId);
      if (partMesh) {
        this.detachingAnims.push({
          mesh: partMesh,
          progress: 0,
          startY: partMesh.position.y
        });
      }

      if (this.callbacks.onPartDetached) {
        this.callbacks.onPartDetached(partData);
      }
    }
  }

  update(dt) {
    for (let i = this.detachingAnims.length - 1; i >= 0; i--) {
      const anim = this.detachingAnims[i];
      anim.progress += dt * 1.9;
      const t = Math.min(anim.progress, 1);

      anim.mesh.position.y = anim.startY + t * 1.6;
      anim.mesh.rotation.y = t * Math.PI * 0.65;
      const s = 1 - t * 0.9;
      anim.mesh.scale.set(s, s, s);

      if (t >= 1) {
        this.runnerGroup.remove(anim.mesh);
        this.detachingAnims.splice(i, 1);
      }
    }
  }

  bindEvents() {
    this.domElement.addEventListener('pointermove', this.handlePointerMove);
    this.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.domElement.addEventListener('pointerup', this.handlePointerUp);
  }
}
