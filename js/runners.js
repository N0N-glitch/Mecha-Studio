import * as THREE from 'three';

export class RunnerManager {
  constructor(scene, camera, domElement, state, callbacks = {}) {
    this.scene = scene;
    this.camera = camera;
    this.domElement = domElement;
    this.state = state;
    this.callbacks = callbacks;

    this.runnerGroup = new THREE.Group();
    this.runnerGroup.name = 'RunnerCartelasGroup';
    this.scene.add(this.runnerGroup);

    this.runnerViews = [];
    this.gateMeshes = [];
    this.partMeshes = new Map();
    this.detachedAnimations = [];

    this.raycaster = new THREE.Raycaster();
    this.pointerNdc = new THREE.Vector2();
    this.pointerDownPos = null;

    this._bindEvents();
  }

  _bindEvents() {
    if (!this.domElement) return;
    this.domElement.addEventListener('pointerdown', (e) => {
      if (this.state.viewMode !== 'workbench' || this.state.currentStep !== 'cut') return;
      if (!this.runnerGroup.visible) return;
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
    });

    this.domElement.addEventListener('pointerup', (e) => {
      if (!this.pointerDownPos) return;
      const dx = e.clientX - this.pointerDownPos.x;
      const dy = e.clientY - this.pointerDownPos.y;
      this.pointerDownPos = null;
      if (Math.hypot(dx, dy) > 9) return;

      if (this.state.viewMode !== 'workbench' || this.state.currentStep !== 'cut') return;
      if (!this.runnerGroup.visible) return;

      const activeGates = this.gateMeshes.filter((g) => g.visible && !g.userData.isCut);
      if (activeGates.length === 0) return;

      const rect = this.domElement.getBoundingClientRect();
      this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      this.raycaster.setFromCamera(this.pointerNdc, this.camera);
      const hits = this.raycaster.intersectObjects(activeGates, false);
      if (hits.length > 0) {
        const hitMesh = hits[0].object;
        this._cutGate(hitMesh);
      }
    });
  }

  _clearGroup() {
    while (this.runnerGroup.children.length > 0) {
      this.runnerGroup.remove(this.runnerGroup.children[0]);
    }
    this.runnerViews = [];
    this.gateMeshes = [];
    this.partMeshes.clear();
    this.detachedAnimations = [];
  }

  _buildPartShape(partData) {
    const group = new THREE.Group();
    group.name = `runner-part-${partData.id}`;

    const baseMat = new THREE.MeshStandardMaterial({
      color: partData.color || '#f8fafc',
      roughness: partData.roughness ?? 0.36,
      metalness: partData.metalness ?? 0.1
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      roughness: 0.35,
      metalness: 0.1
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: '#334155',
      roughness: 0.42,
      metalness: 0.18
    });

    const addBox = (w, h, d, pos, rot, mat = baseMat) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      if (pos) m.position.set(pos[0], pos[1], pos[2]);
      if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
      m.castShadow = true;
      m.receiveShadow = true;
      group.add(m);
      return m;
    };

    const addCyl = (rt, rb, h, seg, pos, rot, mat = baseMat) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
      if (pos) m.position.set(pos[0], pos[1], pos[2]);
      if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
      m.castShadow = true;
      m.receiveShadow = true;
      group.add(m);
      return m;
    };

    switch (partData.geometryType) {
      case 'footLeft':
      case 'footRight': {
        const side = partData.geometryType === 'footLeft' ? -1 : 1;
        addBox(0.38, 0.08, 0.66, [0, 0.04, 0], null, darkMat);
        addBox(0.34, 0.12, 0.4, [0, 0.12, 0.11], null, baseMat);
        addBox(0.12, 0.11, 0.22, [side * 0.11, 0.14, -0.14], null, accentMat);
        break;
      }
      case 'shinLeft':
      case 'shinRight': {
        addBox(0.32, 0.1, 0.64, [0, 0.05, 0], null, baseMat);
        addBox(0.24, 0.11, 0.18, [0, 0.12, 0.22], null, baseMat);
        addBox(0.24, 0.09, 0.46, [0, 0.11, -0.05], null, accentMat);
        break;
      }
      case 'thighLeft':
      case 'thighRight': {
        addCyl(0.14, 0.13, 0.46, 14, [0, 0.08, 0], [Math.PI / 2, 0, 0], baseMat);
        addCyl(0.12, 0.12, 0.36, 14, [0, 0.11, -0.18], [0, 0, Math.PI / 2], darkMat);
        break;
      }
      case 'waist': {
        addBox(0.66, 0.12, 0.38, [0, 0.06, 0], null, baseMat);
        addBox(0.22, 0.14, 0.44, [0, 0.07, 0.02], null, accentMat);
        break;
      }
      case 'torsoMain': {
        addBox(0.76, 0.12, 0.54, [0, 0.06, 0], null, baseMat);
        addCyl(0.2, 0.22, 0.12, 16, [0, 0.13, -0.12], null, accentMat);
        addBox(0.24, 0.1, 0.14, [0, 0.12, 0.14], null, darkMat);
        break;
      }
      case 'chestPlate': {
        addBox(0.78, 0.1, 0.26, [0, 0.05, 0], null, baseMat);
        addBox(0.18, 0.09, 0.14, [-0.24, 0.09, 0.04], null, accentMat);
        addBox(0.18, 0.09, 0.14, [0.24, 0.09, 0.04], null, accentMat);
        break;
      }
      case 'skirtFront': {
        addBox(0.28, 0.08, 0.3, [-0.17, 0.04, 0], null, baseMat);
        addBox(0.28, 0.08, 0.3, [0.17, 0.04, 0], null, baseMat);
        addBox(0.12, 0.1, 0.24, [0, 0.05, 0], null, baseMat);
        break;
      }
      case 'skirtSideLeft':
      case 'skirtSideRight': {
        addBox(0.12, 0.08, 0.42, [0, 0.04, 0], null, baseMat);
        addBox(0.14, 0.09, 0.3, [0, 0.06, -0.06], null, accentMat);
        break;
      }
      case 'headMain': {
        addBox(0.34, 0.12, 0.36, [0, 0.06, 0], null, baseMat);
        addBox(0.38, 0.1, 0.2, [0, 0.1, 0.05], null, accentMat);
        addBox(0.24, 0.1, 0.12, [0, 0.1, -0.14], null, darkMat);
        break;
      }
      case 'visor': {
        addBox(0.34, 0.08, 0.14, [0, 0.04, 0], null, baseMat);
        addBox(0.36, 0.05, 0.06, [0, 0.07, 0.05], null, accentMat);
        break;
      }
      case 'crest': {
        addBox(0.1, 0.08, 0.24, [0, 0.04, 0], null, baseMat);
        addBox(0.05, 0.07, 0.26, [-0.14, 0.05, 0.04], [0, -0.35, 0], baseMat);
        addBox(0.05, 0.07, 0.26, [0.14, 0.05, 0.04], [0, 0.35, 0], baseMat);
        break;
      }
      case 'shoulderLeft':
      case 'shoulderRight': {
        addBox(0.38, 0.11, 0.38, [0, 0.055, 0], null, baseMat);
        addBox(0.12, 0.11, 0.32, [0, 0.08, 0], null, accentMat);
        break;
      }
      case 'bicepLeft':
      case 'bicepRight': {
        addCyl(0.1, 0.1, 0.34, 14, [0, 0.09, 0], [Math.PI / 2, 0, 0], baseMat);
        addCyl(0.08, 0.08, 0.22, 14, [0, 0.11, 0.14], [0, 0, Math.PI / 2], darkMat);
        break;
      }
      case 'forearmLeft':
      case 'forearmRight': {
        addBox(0.24, 0.1, 0.36, [0, 0.05, 0], null, baseMat);
        addCyl(0.09, 0.09, 0.22, 14, [0, 0.09, 0.15], [0, 0, Math.PI / 2], accentMat);
        break;
      }
      case 'handLeft':
      case 'handRight': {
        addBox(0.18, 0.09, 0.2, [0, 0.045, 0], null, baseMat);
        addBox(0.16, 0.08, 0.12, [0, 0.06, 0.08], null, accentMat);
        break;
      }
      case 'backpack': {
        addBox(0.62, 0.11, 0.24, [0, 0.055, 0.04], null, baseMat);
        addCyl(0.08, 0.12, 0.2, 14, [-0.2, 0.09, -0.1], [Math.PI / 2, 0, 0], darkMat);
        addCyl(0.08, 0.12, 0.2, 14, [0.2, 0.09, -0.1], [Math.PI / 2, 0, 0], darkMat);
        break;
      }
      case 'weapon':
      default: {
        addBox(0.16, 0.1, 0.64, [0, 0.05, -0.04], null, baseMat);
        addBox(0.09, 0.08, 0.22, [0, 0.11, -0.06], null, accentMat);
        addCyl(0.045, 0.045, 0.3, 12, [0, 0.06, 0.36], [Math.PI / 2, 0, 0], darkMat);
        break;
      }
    }

    const pos = partData.position || { x: 0, y: 0.18, z: 0 };
    group.position.set(pos.x, pos.y, pos.z);
    return group;
  }

  _createSprueGateRod(startVec, endVec, gateMat) {
    const dir = new THREE.Vector3().subVectors(endVec, startVec);
    const len = Math.max(dir.length(), 0.24);
    const barGeo = new THREE.BoxGeometry(0.13, 0.12, len);
    const gMesh = new THREE.Mesh(barGeo, gateMat.clone());

    const mid = new THREE.Vector3().addVectors(startVec, endVec).multiplyScalar(0.5);
    mid.y = Math.max(mid.y, 0.19);
    gMesh.position.copy(mid);

    const lookTarget = new THREE.Vector3(endVec.x, mid.y, endVec.z);
    if (lookTarget.distanceToSquared(new THREE.Vector3(startVec.x, mid.y, startVec.z)) > 1e-6) {
      gMesh.lookAt(lookTarget);
    }

    gMesh.castShadow = true;
    gMesh.receiveShadow = true;
    return gMesh;
  }

  _buildSingleRunner(runnerData, runnerIndex) {
    const singleGroup = new THREE.Group();
    singleGroup.name = `runner-sheet-${runnerData.id}`;

    const width = runnerData.width || 7.4;
    const depth = runnerData.depth || 5.0;
    const thickness = runnerData.thickness || 0.16;
    const rx = runnerData.position?.x ?? 0;
    const ry = runnerData.position?.y ?? 0.12;
    const rz = runnerData.position?.z ?? 0;
    singleGroup.position.set(rx, ry, rz);

    // Moldura externa escura da cartela dentro da base verde
    const frameMat = new THREE.MeshStandardMaterial({
      color: '#0f172a',
      roughness: 0.55,
      metalness: 0.15
    });
    const borderThick = 0.16;
    const borderHeight = thickness;

    const topBar = new THREE.Mesh(
      new THREE.BoxGeometry(width, borderHeight, borderThick),
      frameMat
    );
    topBar.position.set(0, borderHeight / 2, -depth / 2 + borderThick / 2);

    const botBar = new THREE.Mesh(
      new THREE.BoxGeometry(width, borderHeight, borderThick),
      frameMat
    );
    botBar.position.set(0, borderHeight / 2, depth / 2 - borderThick / 2);

    const leftBar = new THREE.Mesh(
      new THREE.BoxGeometry(borderThick, borderHeight, depth),
      frameMat
    );
    leftBar.position.set(-width / 2 + borderThick / 2, borderHeight / 2, 0);

    const rightBar = new THREE.Mesh(
      new THREE.BoxGeometry(borderThick, borderHeight, depth),
      frameMat
    );
    rightBar.position.set(width / 2 - borderThick / 2, borderHeight / 2, 0);

    // Divisor horizontal central leve entre fileira superior e inferior (longe das peças)
    const midDivider = new THREE.Mesh(
      new THREE.BoxGeometry(width - borderThick * 2, borderHeight * 0.65, 0.08),
      frameMat
    );
    midDivider.position.set(0, borderHeight * 0.35, -0.05);

    singleGroup.add(topBar, botBar, leftBar, rightBar, midDivider);

    const gateMat = new THREE.MeshStandardMaterial({
      color: '#f97316',
      emissive: '#ea580c',
      emissiveIntensity: 0.28,
      roughness: 0.32,
      metalness: 0.12
    });

    const parts = runnerData.parts || [];
    parts.forEach((partData) => {
      const partMesh = this._buildPartShape(partData);
      const isDetached = this.state.detachedParts.has(partData.id);
      partMesh.visible = !isDetached;
      singleGroup.add(partMesh);
      this.partMeshes.set(partData.id, partMesh);

      const gates = partData.gates || [];
      gates.forEach((gateData) => {
        const [sx, sy, sz] = Array.isArray(gateData.start) ? gateData.start : [0, 0.19, 0];
        const [ex, ey, ez] = Array.isArray(gateData.end) ? gateData.end : [sx, sy, sz];
        const startVec = new THREE.Vector3(sx, sy, sz);
        const endVec = new THREE.Vector3(ex, ey, ez);

        const gMesh = this._createSprueGateRod(startVec, endVec, gateMat);
        const isCut = this.state.cutGates.has(gateData.id);
        gMesh.visible = !isCut && !isDetached;
        gMesh.userData = {
          gateId: gateData.id,
          partId: partData.id,
          runnerId: runnerData.id,
          runnerIndex,
          isCut
        };

        singleGroup.add(gMesh);
        this.gateMeshes.push(gMesh);
      });
    });

    this.runnerGroup.add(singleGroup);
    this.runnerViews.push({
      runnerId: runnerData.id,
      runnerIndex,
      group: singleGroup,
      partIds: parts.map((p) => p.id)
    });
  }

  loadKit(kit) {
    this._clearGroup();
    const runners = kit?.runners || [];
    runners.forEach((runner, idx) => {
      this._buildSingleRunner(runner, idx);
    });
    const initialIdx = Number.isInteger(this.state.activeRunnerIndex)
      ? this.state.activeRunnerIndex
      : 0;
    this.setActiveRunner(initialIdx);
  }

  setActiveRunner(index) {
    if (this.runnerViews.length === 0) return;
    const clampedIdx = Math.max(0, Math.min(index, this.runnerViews.length - 1));
    this.state.activeRunnerIndex = clampedIdx;

    this.runnerViews.forEach((view, idx) => {
      const isCurrent = idx === clampedIdx;
      view.group.visible = isCurrent;
      view.partIds.forEach((partId) => {
        const pMesh = this.partMeshes.get(partId);
        if (pMesh) {
          pMesh.visible = isCurrent && !this.state.detachedParts.has(partId);
        }
      });
    });

    this.gateMeshes.forEach((gMesh) => {
      const isCurrentRunner = gMesh.userData.runnerIndex === clampedIdx;
      const isCut = this.state.cutGates.has(gMesh.userData.gateId);
      const isDetached = this.state.detachedParts.has(gMesh.userData.partId);
      gMesh.userData.isCut = isCut;
      gMesh.visible = isCurrentRunner && !isCut && !isDetached;
    });
  }

  _cutGate(gateMesh) {
    const { gateId, partId, runnerId, runnerIndex } = gateMesh.userData;
    if (!gateId || !partId) return;

    this.state.cutGates.add(gateId);
    gateMesh.userData.isCut = true;
    gateMesh.visible = false;

    const runnerView = this.runnerViews.find((rv) => rv.id === runnerId || rv.runnerIndex === runnerIndex);
    const runnerObj = runnerView ? this.runnerViews[runnerIndex] : null;
    const partGates = this.gateMeshes.filter((g) => g.userData.partId === partId);
    const allGatesCut = partGates.length > 0 && partGates.every((g) => this.state.cutGates.has(g.userData.gateId));

    if (allGatesCut && !this.state.detachedParts.has(partId)) {
      this.state.detachedParts.add(partId);
      partGates.forEach((g) => {
        g.visible = false;
      });

      const pMesh = this.partMeshes.get(partId);
      if (pMesh && runnerObj) {
        this.detachedAnimations.push({
          mesh: pMesh,
          progress: 0
        });
      }

      const kitParts = this.runnerViews.flatMap((rv) => rv.partIds);
      if (kitParts.includes(partId) && typeof this.callbacks.onPartDetached === 'function') {
        const partData = this._findPartDataById(partId);
        if (partData) {
          this.callbacks.onPartDetached(partData);
        }
      }
    }
  }

  _findPartDataById(partId) {
    for (const rv of this.runnerViews) {
      const found = rv.group.children.find((c) => c.name === `runner-part-${partId}`);
      if (found) {
        return {
          id: partId,
          name: partId
            .replace(/^rx01-[a-e]-/, '')
            .replace(/-/g, ' ')
            .replace(/\b\w/g, (ch) => ch.toUpperCase())
        };
      }
    }
    return null;
  }

  update(dt = 0.016) {
    if (this.detachedAnimations.length === 0) return;
    for (let i = this.detachedAnimations.length - 1; i >= 0; i--) {
      const anim = this.detachedAnimations[i];
      anim.progress += dt * 3.2;
      if (anim.progress >= 1) {
        anim.mesh.visible = false;
        this.detachedAnimations.splice(i, 1);
      } else {
        anim.mesh.position.y += dt * 1.1;
        anim.mesh.rotation.z += dt * 2.4;
      }
    }
  }
}
