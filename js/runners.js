import * as THREE from 'three';

function toFiniteNumber(val, fallback = 0) {
  const num = typeof val === 'number' ? val : Number(val);
  return Number.isFinite(num) ? num : fallback;
}

function toPositiveNumber(val, fallback = 0.1, minVal = 0.005) {
  const num = toFiniteNumber(val, fallback);
  return num > minVal ? num : Math.max(minVal, fallback);
}

function toVec3(vec, fallback = [0, 0, 0]) {
  const fb = Array.isArray(fallback) ? fallback : [0, 0, 0];
  if (Array.isArray(vec)) {
    return [
      toFiniteNumber(vec[0], toFiniteNumber(fb[0], 0)),
      toFiniteNumber(vec[1], toFiniteNumber(fb[1], 0)),
      toFiniteNumber(vec[2], toFiniteNumber(fb[2], 0))
    ];
  }
  if (vec && typeof vec === 'object') {
    return [
      toFiniteNumber(vec.x, toFiniteNumber(fb[0], 0)),
      toFiniteNumber(vec.y, toFiniteNumber(fb[1], 0)),
      toFiniteNumber(vec.z, toFiniteNumber(fb[2], 0))
    ];
  }
  return [
    toFiniteNumber(fb[0], 0),
    toFiniteNumber(fb[1], 0),
    toFiniteNumber(fb[2], 0)
  ];
}

function toScale3(scale, fallback = [1, 1, 1]) {
  const [sx, sy, sz] = toVec3(scale, fallback);
  return [
    toPositiveNumber(sx, 1, 0.05),
    toPositiveNumber(sy, 1, 0.05),
    toPositiveNumber(sz, 1, 0.05)
  ];
}

function createSafeBox(w, h, d) {
  return new THREE.BoxGeometry(
    toPositiveNumber(w, 0.4, 0.01),
    toPositiveNumber(h, 0.4, 0.01),
    toPositiveNumber(d, 0.2, 0.01)
  );
}

function createSafeCylinder(rTop, rBottom, height, radialSegments = 16) {
  return new THREE.CylinderGeometry(
    toPositiveNumber(rTop, 0.05, 0.005),
    toPositiveNumber(rBottom, 0.05, 0.005),
    toPositiveNumber(height, 0.2, 0.01),
    Math.max(6, Math.floor(toFiniteNumber(radialSegments, 16)))
  );
}

function applySafePosition(obj, pos, fallback = [0, 0, 0]) {
  if (!obj || !obj.position) return;
  const [x, y, z] = toVec3(pos, fallback);
  obj.position.set(x, y, z);
}

function applySafeScale(obj, scale, fallback = [1, 1, 1]) {
  if (!obj || !obj.scale) return;
  const [sx, sy, sz] = toScale3(scale, fallback);
  obj.scale.set(sx, sy, sz);
}

export class RunnerManager {
  constructor(scene, camera, domElement, state, callbacks = {}) {
    this.scene = scene;
    this.camera = camera;
    this.domElement = domElement;
    this.state = state;
    this.callbacks = callbacks || {};

    this.runnerGroup = new THREE.Group();
    this.runnerGroup.name = 'RunnerGroup';
    if (this.scene) {
      this.scene.add(this.runnerGroup);
    }

    this.kit = null;
    this.partMeshes = new Map();
    this.pinMeshes = [];
    this.detachedAnimations = [];

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pointerDownPos = { x: 0, y: 0 };

    this._onPointerDown = this._onPointerDown.bind(this);
    this._onPointerUp = this._onPointerUp.bind(this);
    if (this.domElement) {
      this.domElement.addEventListener('pointerdown', this._onPointerDown);
      this.domElement.addEventListener('pointerup', this._onPointerUp);
    }
  }

  dispose() {
    if (this.domElement) {
      this.domElement.removeEventListener('pointerdown', this._onPointerDown);
      this.domElement.removeEventListener('pointerup', this._onPointerUp);
    }
    this._clearGroup();
    if (this.scene && this.runnerGroup) {
      this.scene.remove(this.runnerGroup);
    }
  }

  _clearGroup() {
    while (this.runnerGroup.children.length > 0) {
      const child = this.runnerGroup.children[0];
      this.runnerGroup.remove(child);
    }
    this.partMeshes.clear();
    this.pinMeshes = [];
    this.detachedAnimations = [];
  }

  _buildRunnerFrame(runner, runnerColor) {
    const frameGroup = new THREE.Group();
    frameGroup.name = 'RunnerFrame';

    const frameMat = new THREE.MeshStandardMaterial({
      color: runnerColor,
      roughness: 0.48,
      metalness: 0.35
    });

    const accentMat = new THREE.MeshStandardMaterial({
      color: '#334155',
      roughness: 0.55,
      metalness: 0.4
    });

    // Moldura externa da cartela
    const topBar = new THREE.Mesh(createSafeBox(2.4, 0.08, 0.08), frameMat);
    topBar.position.set(0, 1.05, 0);
    frameGroup.add(topBar);

    const botBar = new THREE.Mesh(createSafeBox(2.4, 0.08, 0.08), frameMat);
    botBar.position.set(0, -1.05, 0);
    frameGroup.add(botBar);

    const leftBar = new THREE.Mesh(createSafeBox(0.08, 2.18, 0.08), frameMat);
    leftBar.position.set(-1.16, 0, 0);
    frameGroup.add(leftBar);

    const rightBar = new THREE.Mesh(createSafeBox(0.08, 2.18, 0.08), frameMat);
    rightBar.position.set(1.16, 0, 0);
    frameGroup.add(rightBar);

    // Trilhos internos estruturais da cartela
    const midHoriz = new THREE.Mesh(createSafeBox(2.24, 0.055, 0.06), frameMat);
    midHoriz.position.set(0, 0.05, 0);
    frameGroup.add(midHoriz);

    const midVert = new THREE.Mesh(createSafeBox(0.055, 2.02, 0.06), accentMat);
    midVert.position.set(0, 0, 0);
    frameGroup.add(midVert);

    // Base / suporte de apoio da cartela na bancada
    const standBase = new THREE.Mesh(createSafeBox(1.4, 0.07, 0.5), accentMat);
    standBase.position.set(0, -1.14, 0.06);
    frameGroup.add(standBase);

    const standPostLeft = new THREE.Mesh(createSafeBox(0.07, 0.24, 0.07), frameMat);
    standPostLeft.position.set(-0.48, -1.05, 0.04);
    frameGroup.add(standPostLeft);

    const standPostRight = new THREE.Mesh(createSafeBox(0.07, 0.24, 0.07), frameMat);
    standPostRight.position.set(0.48, -1.05, 0.04);
    frameGroup.add(standPostRight);

    // Placa identificadora da cartela no topo esquerdo
    const tagPlate = new THREE.Mesh(createSafeBox(0.38, 0.16, 0.09), accentMat);
    tagPlate.position.set(-0.92, 1.05, 0.03);
    frameGroup.add(tagPlate);

    const tagBadge = new THREE.Mesh(createSafeBox(0.24, 0.09, 0.1), frameMat);
    tagBadge.position.set(-0.92, 1.05, 0.04);
    frameGroup.add(tagBadge);

    return frameGroup;
  }

  _buildPartVisual(partData, mat) {
    const type = (partData && partData.partType) || 'generic';
    const grp = new THREE.Group();
    grp.name = `part-visual-${partData.id}`;

    const accentMat = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      roughness: 0.4,
      metalness: 0.5
    });

    if (type === 'head') {
      const dome = new THREE.Mesh(createSafeBox(0.44, 0.34, 0.42), mat);
      grp.add(dome);
      const crest = new THREE.Mesh(createSafeBox(0.1, 0.14, 0.46), accentMat);
      crest.position.set(0, 0.2, 0.02);
      grp.add(crest);
      const visorMat = new THREE.MeshStandardMaterial({
        color: '#fbbf24',
        emissive: '#f59e0b',
        emissiveIntensity: 0.55
      });
      const visor = new THREE.Mesh(createSafeBox(0.36, 0.1, 0.08), visorMat);
      visor.position.set(0, -0.02, 0.22);
      grp.add(visor);
      return grp;
    }

    if (type === 'torso') {
      const chest = new THREE.Mesh(createSafeBox(0.7, 0.56, 0.48), mat);
      grp.add(chest);
      const core = new THREE.Mesh(createSafeBox(0.26, 0.22, 0.1), accentMat);
      core.position.set(0, 0.04, 0.25);
      grp.add(core);
      const skirtLeft = new THREE.Mesh(createSafeBox(0.32, 0.26, 0.44), mat);
      skirtLeft.position.set(-0.2, -0.38, 0.02);
      grp.add(skirtLeft);
      const skirtRight = new THREE.Mesh(createSafeBox(0.32, 0.26, 0.44), mat);
      skirtRight.position.set(0.2, -0.38, 0.02);
      grp.add(skirtRight);
      return grp;
    }

    if (type === 'leg_right' || type === 'leg_left') {
      const thigh = new THREE.Mesh(createSafeBox(0.34, 0.42, 0.36), mat);
      thigh.position.set(0, 0.26, 0);
      grp.add(thigh);
      const knee = new THREE.Mesh(createSafeBox(0.28, 0.16, 0.12), accentMat);
      knee.position.set(0, 0.04, 0.2);
      grp.add(knee);
      const shin = new THREE.Mesh(createSafeBox(0.42, 0.48, 0.44), mat);
      shin.position.set(0, -0.2, 0.02);
      grp.add(shin);
      const foot = new THREE.Mesh(createSafeBox(0.46, 0.16, 0.6), mat);
      foot.position.set(0, -0.5, 0.08);
      grp.add(foot);
      return grp;
    }

    if (type === 'arm_right' || type === 'arm_left') {
      const shoulder = new THREE.Mesh(createSafeBox(0.46, 0.36, 0.44), mat);
      shoulder.position.set(0, 0.22, 0);
      grp.add(shoulder);
      const forearm = new THREE.Mesh(createSafeBox(0.28, 0.36, 0.3), accentMat);
      forearm.position.set(0, -0.06, 0.08);
      grp.add(forearm);
      const barrel = new THREE.Mesh(createSafeCylinder(0.11, 0.14, 0.62, 16), mat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, -0.14, 0.2);
      grp.add(barrel);
      return grp;
    }

    const block = new THREE.Mesh(createSafeBox(0.46, 0.44, 0.34), mat);
    grp.add(block);
    const trim = new THREE.Mesh(createSafeBox(0.3, 0.12, 0.08), accentMat);
    trim.position.set(0, 0, 0.18);
    grp.add(trim);
    return grp;
  }

  loadKit(kit) {
    this.kit = kit || { runners: [] };
    this._clearGroup();

    const runners = Array.isArray(this.kit.runners) ? this.kit.runners : [];
    runners.forEach((runner, rIdx) => {
      if (!runner) return;

      const rGroup = new THREE.Group();
      rGroup.name = runner.id || `runner-${rIdx}`;
      applySafePosition(rGroup, runner.origin, [0, 0, 0]);

      const runnerColor = runner.color || '#64748b';
      const frame = this._buildRunnerFrame(runner, runnerColor);
      rGroup.add(frame);

      const sprueMat = new THREE.MeshStandardMaterial({
        color: runnerColor,
        roughness: 0.5,
        metalness: 0.3
      });

      const parts = Array.isArray(runner.parts) ? runner.parts : [];
      parts.forEach((partData, pIdx) => {
        if (!partData) return;

        const safePart = {
          ...partData,
          id: partData.id || `part-${rIdx}-${pIdx}`,
          name: partData.name || `Peça ${pIdx + 1}`,
          color: partData.color || runnerColor,
          runnerPos: toVec3(partData.runnerPos, [0, 0, 0]),
          localOffset: toVec3(partData.localOffset, [0, 0, 0]),
          scale: toScale3(partData.scale, [1, 1, 1])
        };

        const pHolder = new THREE.Group();
        pHolder.name = `part-holder-${safePart.id}`;
        applySafePosition(pHolder, safePart.runnerPos, [0, 0, 0]);
        applySafeScale(pHolder, safePart.scale, [1, 1, 1]);

        const bodyMat = new THREE.MeshStandardMaterial({
          color: safePart.color,
          roughness: 0.42,
          metalness: 0.32
        });

        const mesh = this._buildPartVisual(safePart, bodyMat);
        mesh.userData.partId = safePart.id;
        pHolder.add(mesh);

        // Haste de conexão (sprue) conectando a peça ao trilho superior/inferior da cartela
        const sprueGeo = createSafeCylinder(0.032, 0.032, 0.44, 10);
        const sprueMesh = new THREE.Mesh(sprueGeo, sprueMat);
        sprueMesh.position.set(0, 0.38, 0);
        pHolder.add(sprueMesh);

        // Pino de corte (gate) destacado em laranja
        const gateGeo = createSafeCylinder(0.05, 0.05, 0.24, 14);
        const gateMat = new THREE.MeshStandardMaterial({
          color: '#f97316',
          emissive: '#ea580c',
          emissiveIntensity: 0.4,
          roughness: 0.35
        });
        const gatePin = new THREE.Mesh(gateGeo, gateMat);
        gatePin.position.set(0, 0.56, 0.04);
        gatePin.userData.partId = safePart.id;
        gatePin.userData.isGatePin = true;
        pHolder.add(gatePin);
        this.pinMeshes.push(gatePin);

        rGroup.add(pHolder);
        this.partMeshes.set(safePart.id, {
          holder: pHolder,
          mesh,
          gatePin,
          sprueMesh,
          partData: safePart,
          runnerIndex: rIdx
        });
      });

      this.runnerGroup.add(rGroup);
    });

    this.selectRunner(0);
  }

  selectRunner(index) {
    const runners = (this.kit && Array.isArray(this.kit.runners)) ? this.kit.runners : [];
    if (runners.length === 0) return;

    const safeIndex = Math.max(0, Math.min(runners.length - 1, toFiniteNumber(index, 0)));
    if (this.state) {
      this.state.activeRunnerIndex = safeIndex;
    }

    this.runnerGroup.children.forEach((child, idx) => {
      if (!child) return;
      const isActive = idx === safeIndex;
      child.visible = isActive;
      if (isActive) {
        applySafePosition(child, runners[idx] && runners[idx].origin, [0, 0, 0]);
      }
    });
  }

  _onPointerDown(e) {
    if (!e) return;
    this.pointerDownPos = {
      x: toFiniteNumber(e.clientX, 0),
      y: toFiniteNumber(e.clientY, 0)
    };
  }

  _onPointerUp(e) {
    if (!e || !this.state || !this.camera || !this.domElement) return;
    if (this.state.currentStep !== 'cut' || !this.runnerGroup.visible) return;

    const dx = toFiniteNumber(e.clientX, 0) - this.pointerDownPos.x;
    const dy = toFiniteNumber(e.clientY, 0) - this.pointerDownPos.y;
    if (Math.hypot(dx, dy) > 8) return;

    const rect = this.domElement.getBoundingClientRect();
    if (!rect || !rect.width || !rect.height) return;

    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointer, this.camera);
    const targets = [];
    this.partMeshes.forEach((entry, partId) => {
      if (!entry || !entry.holder) return;
      const isDetached = this.state.detachedParts && this.state.detachedParts.has(partId);
      if (!isDetached && entry.holder.parent && entry.holder.parent.visible) {
        targets.push(entry.holder);
      }
    });

    const hits = this.raycaster.intersectObjects(targets, true);
    if (!hits || hits.length === 0) return;

    let obj = hits[0].object;
    let foundPartId = null;
    while (obj) {
      if (obj.userData && obj.userData.partId) {
        foundPartId = obj.userData.partId;
        break;
      }
      obj = obj.parent;
    }

    if (foundPartId && this.state.detachedParts && !this.state.detachedParts.has(foundPartId)) {
      this.detachPart(foundPartId);
    }
  }

  detachPart(partId) {
    if (!partId) return;
    const entry = this.partMeshes.get(partId);
    if (!entry || !entry.holder) return;

    if (this.state && this.state.detachedParts) {
      this.state.detachedParts.add(partId);
    }
    if (entry.gatePin) {
      entry.gatePin.visible = false;
    }

    this.detachedAnimations.push({
      holder: entry.holder,
      elapsed: 0,
      duration: 0.45
    });

    if (typeof this.callbacks.onPartDetached === 'function') {
      this.callbacks.onPartDetached(entry.partData);
    }
  }

  update(dt) {
    const safeDt = Math.max(0, Math.min(0.1, toFiniteNumber(dt, 0.016)));
    for (let i = this.detachedAnimations.length - 1; i >= 0; i--) {
      const anim = this.detachedAnimations[i];
      if (!anim || !anim.holder || !anim.holder.position) {
        this.detachedAnimations.splice(i, 1);
        continue;
      }

      anim.elapsed += safeDt;
      const t = Math.min(1, anim.elapsed / toPositiveNumber(anim.duration, 0.45, 0.05));
      anim.holder.position.z = toFiniteNumber(anim.holder.position.z, 0) + safeDt * 0.85;
      anim.holder.position.y = toFiniteNumber(anim.holder.position.y, 0) + safeDt * 0.45;
      const s = Math.max(0.15, 1 - t * 0.35);
      anim.holder.scale.setScalar(s);

      if (t >= 1) {
        anim.holder.visible = false;
        this.detachedAnimations.splice(i, 1);
      }
    }
  }
}
