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
      roughness: partData.roughness ?? 0.34,
      metalness: partData.metalness ?? 0.12
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      roughness: 0.34,
      metalness: 0.12
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: '#334155',
      roughness: 0.4,
      metalness: 0.2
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
        addBox(0.36, 0.08, 0.62, [0, 0.04, 0], null, darkMat);
        addBox(0.3, 0.11, 0.36, [0, 0.11, 0.1], null, baseMat);
        addBox(0.14, 0.1, 0.2, [side * 0.08, 0.12, -0.14], null, accentMat);
        break;
      }
      case 'shinLeft':
      case 'shinRight': {
        addBox(0.3, 0.1, 0.58, [0, 0.05, 0], null, baseMat);
        addBox(0.22, 0.1, 0.18, [0, 0.11, 0.2], null, accentMat);
        addBox(0.22, 0.08, 0.42, [0, 0.1, -0.05], null, darkMat);
        break;
      }
      case 'thighLeft':
      case 'thighRight': {
        addCyl(0.13, 0.12, 0.44, 14, [0, 0.08, 0], [Math.PI / 2, 0, 0], baseMat);
        addCyl(0.11, 0.11, 0.32, 14, [0, 0.1, -0.16], [0, 0, Math.PI / 2], darkMat);
        break;
      }
      case 'waist': {
        addBox(0.62, 0.11, 0.36, [0, 0.055, 0], null, baseMat);
        addBox(0.2, 0.12, 0.42, [0, 0.07, 0.02], null, accentMat);
        break;
      }
      case 'torsoMain': {
        addBox(0.7, 0.11, 0.48, [0, 0.055, 0], null, baseMat);
        addCyl(0.18, 0.2, 0.11, 16, [0, 0.12, -0.1], null, accentMat);
        addBox(0.22, 0.09, 0.12, [0, 0.11, 0.13], null, darkMat);
        break;
      }
      case 'chestPlate': {
        addBox(0.72, 0.1, 0.24, [0, 0.05, 0], null, baseMat);
        addBox(0.16, 0.08, 0.12, [-0.22, 0.08, 0.04], null, accentMat);
        addBox(0.16, 0.08, 0.12, [0.22, 0.08, 0.04], null, accentMat);
        break;
      }
      case 'skirtFront': {
        addBox(0.26, 0.08, 0.28, [-0.15, 0.04, 0], null, baseMat);
        addBox(0.26, 0.08, 0.28, [0.15, 0.04, 0], null, baseMat);
        addBox(0.11, 0.09, 0.22, [0, 0.05, 0], null, accentMat);
        break;
      }
      case 'skirtSideLeft':
      case 'skirtSideRight': {
        addBox(0.11, 0.08, 0.38, [0, 0.04, 0], null, baseMat);
        addBox(0.13, 0.08, 0.26, [0, 0.05, -0.05], null, accentMat);
        break;
      }
      case 'headMain': {
        addBox(0.32, 0.11, 0.34, [0, 0.055, 0], null, baseMat);
        addBox(0.35, 0.09, 0.18, [0, 0.09, 0.04], null, accentMat);
        addBox(0.22, 0.09, 0.12, [0, 0.09, -0.12], null, darkMat);
        break;
      }
      case 'visor': {
        addBox(0.3, 0.08, 0.12, [0, 0.04, 0], null, baseMat);
        addBox(0.32, 0.05, 0.06, [0, 0.06, 0.04], null, accentMat);
        break;
      }
      case 'crest': {
        addBox(0.09, 0.08, 0.22, [0, 0.04, 0], null, baseMat);
        addBox(0.045, 0.065, 0.24, [-0.12, 0.05, 0.04], [0, -0.35, 0], baseMat);
        addBox(0.045, 0.065, 0.24, [0.12, 0.05, 0.04], [0, 0.35, 0], baseMat);
        break;
      }
      case 'shoulderLeft':
      case 'shoulderRight': {
        addBox(0.34, 0.1, 0.36, [0, 0.05, 0], null, baseMat);
        addBox(0.11, 0.1, 0.3, [0, 0.07, 0], null, accentMat);
        break;
      }
      case 'bicepLeft':
      case 'bicepRight': {
        addCyl(0.095, 0.095, 0.32, 14, [0, 0.08, 0], [Math.PI / 2, 0, 0], baseMat);
        addCyl(0.08, 0.08, 0.2, 14, [0, 0.1, 0.12], [0, 0, Math.PI / 2], darkMat);
        break;
      }
      case 'forearmLeft':
      case 'forearmRight': {
        addBox(0.22, 0.1, 0.34, [0, 0.05, 0], null, baseMat);
        addCyl(0.085, 0.085, 0.2, 14, [0, 0.08, 0.14], [0, 0, Math.PI / 2], accentMat);
        break;
      }
      case 'handLeft':
      case 'handRight': {
        addBox(0.16, 0.08, 0.18, [0, 0.04, 0], null, baseMat);
        addBox(0.14, 0.07, 0.11, [0, 0.05, 0.07], null, accentMat);
        break;
      }
      case 'backpack': {
        addBox(0.56, 0.1, 0.22, [0, 0.05, 0.03], null, baseMat);
        addCyl(0.07, 0.1, 0.18, 14, [-0.18, 0.08, -0.09], [Math.PI / 2, 0, 0], darkMat);
        addCyl(0.07, 0.1, 0.18, 14, [0.18, 0.08, -0.09], [Math.PI / 2, 0, 0], darkMat);
        break;
      }
      case 'weapon':
      default: {
        addBox(0.15, 0.09, 0.56, [0, 0.045, -0.03], null, baseMat);
        addBox(0.08, 0.07, 0.2, [0, 0.09, -0.05], null, accentMat);
        addCyl(0.04, 0.04, 0.26, 12, [0, 0.05, 0.32], [Math.PI / 2, 0, 0], darkMat);
        break;
      }
    }

    const pos = partData.position || { x: 0, y: 0.16, z: 0 };
    group.position.set(pos.x, Math.max(pos.y, 0.17), pos.z);
    return group;
  }

  _resolveDirectionAnchor(partCenter, dirKey, width, depth, borderThick) {
    const halfW = width / 2 - borderThick / 2;
    const halfD = depth / 2 - borderThick / 2;
    const colLeftX = -width / 6;
    const colRightX = width / 6;
    const midZ = 0;

    if (partCenter.z < midZ) {
      let leftWall = -halfW;
      let rightWall = halfW;
      if (partCenter.x < colLeftX) {
        leftWall = -halfW;
        rightWall = colLeftX;
      } else if (partCenter.x < colRightX) {
        leftWall = colLeftX;
        rightWall = colRightX;
      } else {
        leftWall = colRightX;
        rightWall = halfW;
      }

      if (dirKey === 'left') return new THREE.Vector3(leftWall, 0.065, partCenter.z);
      if (dirKey === 'right') return new THREE.Vector3(rightWall, 0.065, partCenter.z);
      if (dirKey === 'up') return new THREE.Vector3(partCenter.x, 0.065, -halfD);
      return new THREE.Vector3(partCenter.x, 0.065, midZ);
    }

    // Metade inferior com divisão central em x = 0 e bordas externas/centrais
    let leftWall = -halfW;
    let rightWall = halfW;
    if (partCenter.x < 0) {
      leftWall = -halfW;
      rightWall = 0;
    } else {
      leftWall = 0;
      rightWall = halfW;
    }

    if (dirKey === 'left') return new THREE.Vector3(leftWall, 0.065, partCenter.z);
    if (dirKey === 'right') return new THREE.Vector3(rightWall, 0.065, partCenter.z);
    if (dirKey === 'up') return new THREE.Vector3(partCenter.x, 0.065, midZ);
    return new THREE.Vector3(partCenter.x, 0.065, halfD);
  }

  _createSprueGateRod(startVec, endVec, gateMat) {
    const gateY = 0.065;
    const p0 = new THREE.Vector3(startVec.x, gateY, startVec.z);
    const p1 = new THREE.Vector3(endVec.x, gateY, endVec.z);
    const dir = new THREE.Vector3().subVectors(p1, p0);
    const len = Math.max(dir.length(), 0.24);

    // Conector baixo e discreto para ficar abaixo da estrutura preta superior e das peças
    const barGeo = new THREE.BoxGeometry(0.08, 0.065, len);
    const gMesh = new THREE.Mesh(barGeo, gateMat.clone());

    const mid = new THREE.Vector3().addVectors(p0, p1).multiplyScalar(0.5);
    mid.y = gateY;
    gMesh.position.copy(mid);

    if (p0.distanceToSquared(p1) > 1e-6) {
      gMesh.lookAt(new THREE.Vector3(p1.x, gateY, p1.z));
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

    const frameMat = new THREE.MeshStandardMaterial({
      color: '#0f172a',
      roughness: 0.5,
      metalness: 0.18
    });
    const borderThick = 0.16;
    const borderHeight = thickness;
    const halfW = width / 2 - borderThick / 2;
    const halfD = depth / 2 - borderThick / 2;
    const halfSpanDepth = depth / 2 - borderThick;

    const topBar = new THREE.Mesh(
      new THREE.BoxGeometry(width, borderHeight, borderThick),
      frameMat
    );
    topBar.position.set(0, borderHeight / 2, -halfD);

    const botBar = new THREE.Mesh(
      new THREE.BoxGeometry(width, borderHeight, borderThick),
      frameMat
    );
    botBar.position.set(0, borderHeight / 2, halfD);

    const leftBar = new THREE.Mesh(
      new THREE.BoxGeometry(borderThick, borderHeight, depth),
      frameMat
    );
    leftBar.position.set(-halfW, borderHeight / 2, 0);

    const rightBar = new THREE.Mesh(
      new THREE.BoxGeometry(borderThick, borderHeight, depth),
      frameMat
    );
    rightBar.position.set(halfW, borderHeight / 2, 0);

    // Divisórias verticais da metade superior (3 divisões)
    const upperLeftStrut = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, borderHeight, halfSpanDepth),
      frameMat
    );
    upperLeftStrut.position.set(-width / 6, borderHeight / 2, -depth / 4);

    const upperRightStrut = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, borderHeight, halfSpanDepth),
      frameMat
    );
    upperRightStrut.position.set(width / 6, borderHeight / 2, -depth / 4);

    // Divisão central na metade inferior
    const lowerMidStrut = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, borderHeight, halfSpanDepth),
      frameMat
    );
    lowerMidStrut.position.set(0, borderHeight / 2, depth / 4);

    // Faixa horizontal central contínua separando metade superior e inferior
    const midDivider = new THREE.Mesh(
      new THREE.BoxGeometry(width - borderThick * 2, borderHeight, 0.13),
      frameMat
    );
    midDivider.position.set(0, borderHeight / 2, 0);

    singleGroup.add(
      topBar,
      botBar,
      leftBar,
      rightBar,
      upperLeftStrut,
      upperRightStrut,
      lowerMidStrut,
      midDivider
    );

    const gateMat = new THREE.MeshStandardMaterial({
      color: '#f97316',
      emissive: '#ea580c',
      emissiveIntensity: 0.24,
      roughness: 0.34,
      metalness: 0.12
    });

    const fallbackDirsByPart = [
      ['left'],
      ['up', 'right'],
      ['left', 'down', 'right'],
      ['up', 'left', 'down', 'right'],
      ['up', 'right']
    ];

    const parts = runnerData.parts || [];
    parts.forEach((partData, pIdx) => {
      const partMesh = this._buildPartShape(partData);
      const isDetached = this.state.detachedParts.has(partData.id);
      partMesh.visible = !isDetached;
      singleGroup.add(partMesh);
      this.partMeshes.set(partData.id, partMesh);

      const px = partData.position?.x ?? 0;
      const pz = partData.position?.z ?? 0;
      const partCenter = new THREE.Vector3(px, 0.065, pz);

      const gates = partData.gates || [];
      const fallbackDirs =
        fallbackDirsByPart[(pIdx + runnerIndex) % fallbackDirsByPart.length];

      gates.forEach((gateData, gIdx) => {
        const dirKey =
          gateData.side ||
          gateData.dir ||
          fallbackDirs[gIdx % fallbackDirs.length] ||
          'right';
        const endVec = this._resolveDirectionAnchor(
          partCenter,
          dirKey,
          width,
          depth,
          borderThick
        );

        const gMesh = this._createSprueGateRod(partCenter, endVec, gateMat);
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
