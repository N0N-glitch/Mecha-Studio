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
      this.ctx.resume().catch(() => {});
    }
  }

  playSnap() {
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;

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
        emissiveIntensity: 0.5,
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
      metalness,
      envMapIntensity: metalness > 0.5 ? 1.45 : 0.9
    });
  };

  const cast = !ghost;
  const rec = !ghost;

  // Pivôs calibrados em torno do socket de cada peça para alinhamento frontal, lateral e traseiro
  if (partData.geometryType === 'innerFrame') {
    const mat = makeMat(partData.color, partData.roughness, partData.metalness);
    const darkJoint = makeMat('#1e293b', 0.45, 0.45);
    const accent = makeMat('#dc2626', 0.35, 0.15);

    const core = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.56, 0.54), mat);
    core.position.set(0, 0.04, 0);
    core.castShadow = cast;
    core.receiveShadow = rec;
    group.add(core);

    const backPack = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.48, 0.24), darkJoint);
    backPack.position.set(0, 0.06, -0.34);
    backPack.castShadow = cast;
    backPack.receiveShadow = rec;
    group.add(backPack);

    const thrusterL = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.16, 14), mat);
    thrusterL.rotation.x = Math.PI / 2;
    thrusterL.position.set(-0.2, 0.02, -0.48);
    thrusterL.castShadow = cast;
    group.add(thrusterL);

    const thrusterR = thrusterL.clone();
    thrusterR.position.x = 0.2;
    group.add(thrusterR);

    const neckPost = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.22, 16), darkJoint);
    neckPost.position.set(0, 0.36, 0.02);
    neckPost.castShadow = cast;
    group.add(neckPost);

    const reactor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.12), accent);
    reactor.position.set(0, 0.05, 0.28);
    reactor.castShadow = cast;
    group.add(reactor);

    const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.18, 20), darkJoint);
    waist.position.set(0, -0.32, 0);
    waist.castShadow = cast;
    group.add(waist);
  } else if (partData.geometryType === 'chestPlate') {
    const mat = makeMat(partData.color, partData.roughness, partData.metalness);
    const trim = makeMat('#f8fafc', 0.32, 0.08);
    const ventMat = makeMat('#facc15', 0.35, 0.15);

    const upperChest = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.28, 0.26), mat);
    upperChest.position.set(0, 0.1, 0);
    upperChest.castShadow = cast;
    upperChest.receiveShadow = rec;
    group.add(upperChest);

    const lowerAbdomen = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.22, 0.22), mat);
    lowerAbdomen.position.set(0, -0.14, -0.02);
    lowerAbdomen.castShadow = cast;
    lowerAbdomen.receiveShadow = rec;
    group.add(lowerAbdomen);

    const collarPlate = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.1, 0.22), trim);
    collarPlate.position.set(0, 0.27, -0.04);
    collarPlate.castShadow = cast;
    group.add(collarPlate);

    const intakeL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.1), ventMat);
    intakeL.position.set(-0.32, 0.11, 0.14);
    intakeL.castShadow = cast;
    group.add(intakeL);

    const intakeR = intakeL.clone();
    intakeR.position.x = 0.32;
    group.add(intakeR);
  } else if (partData.geometryType === 'visorShield') {
    const mat = makeMat(partData.color, partData.roughness, partData.metalness);
    const visorMat = makeMat('#facc15', 0.22, 0.25);
    const crestMat = makeMat('#dc2626', 0.3, 0.15);
    const chinMat = makeMat('#334155', 0.45, 0.3);

    const helmet = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.4, 0.48), mat);
    helmet.position.set(0, 0, 0);
    helmet.castShadow = cast;
    helmet.receiveShadow = rec;
    group.add(helmet);

    const cheekL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.22, 0.34), chinMat);
    cheekL.position.set(-0.23, -0.08, 0.06);
    cheekL.castShadow = cast;
    group.add(cheekL);

    const cheekR = cheekL.clone();
    cheekR.position.x = 0.23;
    group.add(cheekR);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.09, 0.08), visorMat);
    visor.position.set(0, 0.02, 0.25);
    group.add(visor);

    const vFinCenter = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.2), crestMat);
    vFinCenter.position.set(0, 0.23, 0.16);
    vFinCenter.rotation.x = 0.22;
    vFinCenter.castShadow = cast;
    group.add(vFinCenter);

    const finL = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.26, 0.065), crestMat);
    finL.position.set(-0.18, 0.24, 0.24);
    finL.rotation.z = 0.52;
    finL.rotation.x = 0.26;
    finL.castShadow = cast;
    group.add(finL);

    const finR = finL.clone();
    finR.position.x = 0.18;
    finR.rotation.z = -0.52;
    group.add(finR);
  } else if (partData.geometryType === 'armsUnit') {
    const armorMat = makeMat(partData.color, partData.roughness, partData.metalness);
    const jointMat = makeMat('#334155', 0.45, 0.35);
    const forearmMat = makeMat('#e2e8f0', 0.36, 0.12);

    // Encaixa direto nas laterais do torso em y = 2.34
    [-1, 1].forEach((side) => {
      const armGroup = new THREE.Group();
      armGroup.position.set(side * 0.58, 0, 0);

      const shoulderMain = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.32, 0.42), armorMat);
      shoulderMain.position.set(side * 0.06, 0.02, 0);
      shoulderMain.rotation.z = -side * 0.14;
      shoulderMain.castShadow = cast;
      shoulderMain.receiveShadow = rec;
      armGroup.add(shoulderMain);

      const shoulderCap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.46), jointMat);
      shoulderCap.position.set(side * 0.08, 0.18, 0);
      shoulderCap.rotation.z = -side * 0.14;
      shoulderCap.castShadow = cast;
      armGroup.add(shoulderCap);

      const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.28, 14), jointMat);
      upperArm.position.set(side * 0.09, -0.22, 0);
      upperArm.castShadow = cast;
      armGroup.add(upperArm);

      const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), jointMat);
      elbow.position.set(side * 0.09, -0.37, 0.02);
      armGroup.add(elbow);

      const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.25), forearmMat);
      forearm.position.set(side * 0.09, -0.56, 0.04);
      forearm.rotation.x = -0.1;
      forearm.castShadow = cast;
      forearm.receiveShadow = rec;
      armGroup.add(forearm);

      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.13, 0.17), jointMat);
      hand.position.set(side * 0.09, -0.76, 0.06);
      hand.castShadow = cast;
      armGroup.add(hand);

      group.add(armGroup);
    });
  } else if (partData.geometryType === 'legsUnit') {
    const legArmor = makeMat(partData.color, partData.roughness, partData.metalness);
    const frameMat = makeMat('#334155', 0.45, 0.35);
    const accentMat = makeMat('#2563eb', 0.36, 0.1);

    // Em socket y = 1.48, topo da cintura toca o torso em y = 1.82 e sola do pé fica em y = 0.54 (sobre a base)
    const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.2, 0.44), frameMat);
    pelvis.position.set(0, 0.26, 0);
    pelvis.castShadow = cast;
    pelvis.receiveShadow = rec;
    group.add(pelvis);

    const skirtFrontL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.1), accentMat);
    skirtFrontL.position.set(-0.18, 0.17, 0.24);
    skirtFrontL.rotation.x = -0.14;
    skirtFrontL.castShadow = cast;
    group.add(skirtFrontL);

    const skirtFrontR = skirtFrontL.clone();
    skirtFrontR.position.x = 0.18;
    group.add(skirtFrontR);

    const skirtBack = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.2, 0.1), frameMat);
    skirtBack.position.set(0, 0.17, -0.24);
    skirtBack.rotation.x = 0.12;
    skirtBack.castShadow = cast;
    group.add(skirtBack);

    [-1, 1].forEach((side) => {
      const legGroup = new THREE.Group();
      legGroup.position.set(side * 0.28, 0, 0);

      const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.26), legArmor);
      thigh.position.set(0, -0.02, 0);
      thigh.castShadow = cast;
      thigh.receiveShadow = rec;
      legGroup.add(thigh);

      const knee = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.13), accentMat);
      knee.position.set(0, -0.2, 0.15);
      knee.rotation.x = -0.12;
      knee.castShadow = cast;
      legGroup.add(knee);

      const shin = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.44, 0.32), legArmor);
      shin.position.set(0, -0.44, 0);
      shin.castShadow = cast;
      shin.receiveShadow = rec;
      legGroup.add(shin);

      const ankleGuard = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.3), frameMat);
      ankleGuard.position.set(0, -0.7, 0.02);
      ankleGuard.castShadow = cast;
      legGroup.add(ankleGuard);

      // Sola em -0.94 => 1.48 - 0.94 = 0.54 (apoiada exatamente na base)
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.52), accentMat);
      foot.position.set(0, -0.87, 0.08);
      foot.castShadow = cast;
      foot.receiveShadow = rec;
      legGroup.add(foot);

      group.add(legGroup);
    });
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
    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.42, 24), columnMat);
    column.position.y = 0.33;
    column.castShadow = true;
    column.receiveShadow = true;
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
    mesh.position.set(socket.x, socket.y + 0.35, socket.z + 0.25);
    mesh.scale.setScalar(1.08);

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
      const eased = 1 - Math.pow(1 - t, 3);

      anim.mesh.position.lerp(anim.targetPos, eased);
      const scaleVal = 1.08 - 0.08 * eased;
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
