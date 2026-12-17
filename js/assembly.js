import * as THREE from 'three';

class AssemblySoundFX {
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

  // Som tátil firme de encaixe snap-fit
  playSnap() {
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;

    // Estalo curto de encaixe plástico
    const osc1 = this.ctx.createOscillator();
    const gain1 = this.ctx.createGain();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(260, now);
    osc1.frequency.exponentialRampToValueAtTime(920, now + 0.055);
    gain1.gain.setValueAtTime(0.26, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc1.connect(gain1);
    gain1.connect(this.ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.08);

    // Segundo clique de trava
    const osc2 = this.ctx.createOscillator();
    const gain2 = this.ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(540, now + 0.045);
    osc2.frequency.exponentialRampToValueAtTime(1180, now + 0.11);
    gain2.gain.setValueAtTime(0.18, now + 0.045);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc2.connect(gain2);
    gain2.connect(this.ctx.destination);
    osc2.start(now + 0.045);
    osc2.stop(now + 0.14);
  }

  // Som suave de bloqueio quando fora de ordem
  playBlocked() {
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.linearRampToValueAtTime(140, now + 0.14);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }
}

export function buildPartMesh(partData, options = {}) {
  const { ghost = false } = options;
  const group = new THREE.Group();

  const makeMat = (hex, roughness = 0.4, metalness = 0.1) => {
    if (ghost) {
      return new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        emissive: '#0284c7',
        emissiveIntensity: 0.45,
        transparent: true,
        opacity: 0.42,
        roughness: 0.25,
        metalness: 0.1,
        depthWrite: false
      });
    }
    return new THREE.MeshStandardMaterial({
      color: hex,
      roughness,
      metalness
    });
  };

  if (partData.geometryType === 'innerFrame') {
    const mat = makeMat(partData.color, partData.roughness, partData.metalness);
    const core = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.78, 0.85), mat);
    core.castShadow = !ghost;
    core.receiveShadow = !ghost;
    group.add(core);

    const neckPost = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.42, 16), mat);
    neckPost.position.set(0, 0.56, 0.04);
    neckPost.castShadow = !ghost;
    group.add(neckPost);

    const jointMat = makeMat('#334155', 0.45, 0.4);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.14, 16), jointMat);
    collar.position.set(0, -0.44, 0);
    collar.castShadow = !ghost;
    group.add(collar);
  } else if (partData.geometryType === 'chestPlate') {
    const mat = makeMat(partData.color, partData.roughness, partData.metalness);
    const main = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.32, 1.3), mat);
    main.castShadow = !ghost;
    main.receiveShadow = !ghost;
    group.add(main);

    const hatch = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.14, 0.65), makeMat('#e2e8f0', 0.35, 0.1));
    hatch.position.set(0, 0.2, 0.08);
    hatch.castShadow = !ghost;
    group.add(hatch);

    const ventMat = makeMat('#facc15', 0.4, 0.15);
    const ventL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.42), ventMat);
    ventL.position.set(-0.48, 0.18, -0.18);
    ventL.castShadow = !ghost;
    group.add(ventL);

    const ventR = ventL.clone();
    ventR.position.x = 0.48;
    group.add(ventR);
  } else {
    const mat = makeMat(partData.color, partData.roughness, partData.metalness);
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.24, 0.95), mat);
    base.castShadow = !ghost;
    base.receiveShadow = !ghost;
    group.add(base);

    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.55), makeMat('#ef4444', 0.35, 0.1));
    crest.position.set(0, 0.18, 0);
    crest.castShadow = !ghost;
    group.add(crest);
  }

  return group;
}

export class AssemblyManager {
  constructor(scene, camera, domElement, state, callbacks = {}) {
    this.scene = scene;
    this.camera = camera;
    this.domElement = domElement;
    this.state = state;
    this.callbacks = callbacks;
    this.sfx = new AssemblySoundFX();

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pointerDownPos = { x: 0, y: 0 };

    this.kitData = null;
    this.rigGroup = new THREE.Group();
    this.rigGroup.visible = false;
    this.scene.add(this.rigGroup);

    this.assembledGroup = new THREE.Group();
    this.rigGroup.add(this.assembledGroup);

    this.ghostGroup = new THREE.Group();
    this.ghostGroup.visible = false;
    this.rigGroup.add(this.ghostGroup);

    this.ghostHitMeshes = [];
    this.assembledMeshes = new Map();
    this.snappingAnims = [];
    this.pulseClock = 0;

    this.buildBaseStand();
    this.bindEvents();
  }

  buildBaseStand() {
    // Pedestal circular de montagem na bancada
    const baseMat = new THREE.MeshStandardMaterial({
      color: '#334155',
      roughness: 0.55,
      metalness: 0.25
    });
    const baseDisc = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.5, 0.12, 36), baseMat);
    baseDisc.position.y = 0.06;
    baseDisc.receiveShadow = true;
    baseDisc.castShadow = true;
    this.rigGroup.add(baseDisc);

    const columnMat = new THREE.MeshStandardMaterial({
      color: '#475569',
      roughness: 0.45,
      metalness: 0.35
    });
    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.45, 20), columnMat);
    column.position.y = 0.32;
    column.castShadow = true;
    this.rigGroup.add(column);
  }

  loadKit(kitData) {
    this.kitData = kitData;
    const { x, y, z } = kitData.assemblyRig.position;
    this.rigGroup.position.set(x, y, z);
    this.refreshGhostGuide();
  }

  setActive(active) {
    this.rigGroup.visible = active;
    if (active) {
      this.refreshGhostGuide();
      this.domElement.style.cursor = 'grab';
    } else {
      this.clearGhostGuide();
    }
  }

  findPartData(partId) {
    if (!this.kitData) return null;
    for (const runner of this.kitData.runners) {
      const found = runner.parts.find((p) => p.id === partId);
      if (found) return found;
    }
    return null;
  }

  selectPart(partId) {
    if (!partId) {
      this.state.selectedPartId = null;
      this.clearGhostGuide();
      return;
    }

    if (this.state.assembledParts.has(partId)) {
      this.state.selectedPartId = null;
      this.clearGhostGuide();
      if (this.callbacks.onNotify) {
        this.callbacks.onNotify('Esta peça já está montada no robô.');
      }
      return;
    }

    if (!this.state.detachedParts.has(partId)) {
      if (this.callbacks.onNotify) {
        this.callbacks.onNotify('Corte a peça da cartela primeiro na Etapa 1.');
      }
      return;
    }

    const partData = this.findPartData(partId);
    if (!partData) return;

    const missingReqs = (partData.requires || []).filter(
      (reqId) => !this.state.assembledParts.has(reqId)
    );

    if (missingReqs.length > 0) {
      this.sfx.playBlocked();
      const missingNames = missingReqs
        .map((id) => this.findPartData(id)?.name || id)
        .join(', ');
      if (this.callbacks.onNotify) {
        this.callbacks.onNotify(
          `Ordem de montagem: encaixe primeiro ${missingNames} antes de ${partData.name}.`
        );
      }
      return;
    }

    this.state.selectedPartId = partId;
    this.refreshGhostGuide();

    if (this.callbacks.onSelectionChange) {
      this.callbacks.onSelectionChange(partId);
    }
    if (this.callbacks.onNotify) {
      this.callbacks.onNotify(
        `Guia ativo para "${partData.name}". Clique na silhueta azul para encaixar!`
      );
    }
  }

  clearGhostGuide() {
    this.ghostGroup.clear();
    this.ghostGroup.visible = false;
    this.ghostHitMeshes = [];
  }

  refreshGhostGuide() {
    this.clearGhostGuide();
    if (!this.kitData || !this.state.selectedPartId || this.state.currentStep !== 'assemble') {
      return;
    }

    const partData = this.findPartData(this.state.selectedPartId);
    const socket = this.kitData.assemblyRig.sockets[this.state.selectedPartId];
    if (!partData || !socket) return;

    const ghostMesh = buildPartMesh(partData, { ghost: true });
    ghostMesh.position.set(socket.x, socket.y, socket.z);

    if (partData.geometryType === 'chestPlate') {
      ghostMesh.rotation.x = Math.PI / 2;
    }

    ghostMesh.traverse((child) => {
      if (child.isMesh) {
        child.userData = { targetPartId: partData.id };
        this.ghostHitMeshes.push(child);
      }
    });

    this.ghostGroup.add(ghostMesh);
    this.ghostGroup.visible = true;
  }

  snapPart(partId) {
    if (!this.kitData || this.state.assembledParts.has(partId)) return;

    const partData = this.findPartData(partId);
    const socket = this.kitData.assemblyRig.sockets[partId];
    if (!partData || !socket) return;

    // Valida novamente pré-requisitos por segurança
    const missingReqs = (partData.requires || []).filter(
      (reqId) => !this.state.assembledParts.has(reqId)
    );
    if (missingReqs.length > 0) {
      this.sfx.playBlocked();
      if (this.callbacks.onNotify) {
        this.callbacks.onNotify('Não é possível encaixar fora da ordem lógica!');
      }
      return;
    }

    const mesh = buildPartMesh(partData, { ghost: false });
    const targetRotX = partData.geometryType === 'chestPlate' ? Math.PI / 2 : 0;

    // Começa ligeiramente afastado e com escala maior para efeito snap-fit
    mesh.position.set(socket.x, socket.y + 0.55, socket.z + 0.45);
    mesh.rotation.x = targetRotX;
    mesh.scale.setScalar(1.14);

    this.assembledGroup.add(mesh);
    this.assembledMeshes.set(partId, mesh);

    this.snappingAnims.push({
      mesh,
      targetPos: new THREE.Vector3(socket.x, socket.y, socket.z),
      progress: 0
    });

    this.state.assembledParts.add(partId);
    if (this.state.selectedPartId === partId) {
      this.state.selectedPartId = null;
    }
    this.clearGhostGuide();
    this.sfx.playSnap();

    if (this.callbacks.onPartAssembled) {
      this.callbacks.onPartAssembled(partData);
    }
  }

  updatePointer(event) {
    const rect = this.domElement.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }

  handlePointerMove = (event) => {
    if (this.state.currentStep !== 'assemble' || !this.ghostGroup.visible) return;

    this.updatePointer(event);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.ghostHitMeshes, false);

    this.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
  };

  handlePointerDown = (event) => {
    if (event.button !== 0) return;
    this.pointerDownPos = { x: event.clientX, y: event.clientY };
  };

  handlePointerUp = (event) => {
    if (event.button !== 0 || this.state.currentStep !== 'assemble') return;

    const dist = Math.hypot(
      event.clientX - this.pointerDownPos.x,
      event.clientY - this.pointerDownPos.y
    );
    if (dist > 6) return;

    if (!this.ghostGroup.visible || !this.state.selectedPartId) return;

    this.updatePointer(event);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.ghostHitMeshes, false);

    if (hits.length > 0) {
      const targetPartId = hits[0].object.userData.targetPartId;
      this.snapPart(targetPartId);
    }
  };

  update(dt) {
    this.pulseClock += dt * 4.2;

    if (this.ghostGroup.visible) {
      const pulse = 0.32 + (Math.sin(this.pulseClock) * 0.5 + 0.5) * 0.28;
      this.ghostGroup.traverse((child) => {
        if (child.isMesh && child.material) {
          child.material.opacity = pulse;
        }
      });
    }

    for (let i = this.snappingAnims.length - 1; i >= 0; i--) {
      const anim = this.snappingAnims[i];
      anim.progress += dt * 6.5;
      const t = Math.min(anim.progress, 1);
      // Curva ease-out com leve firmeza no final
      const eased = 1 - Math.pow(1 - t, 3);

      anim.mesh.position.lerp(anim.targetPos, eased);
      const scaleVal = 1.14 - 0.14 * eased;
      anim.mesh.scale.setScalar(scaleVal);

      if (t >= 1) {
        anim.mesh.position.copy(anim.targetPos);
        anim.mesh.scale.setScalar(1);
        this.snappingAnims.splice(i, 1);
      }
    }
  }

  bindEvents() {
    this.domElement.addEventListener('pointermove', this.handlePointerMove);
    this.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.domElement.addEventListener('pointerup', this.handlePointerUp);
  }
}
