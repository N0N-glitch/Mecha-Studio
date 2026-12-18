import * as THREE from 'three';

function toFiniteNumber(val, fallback = 0) {
  const num = typeof val === 'number' ? val : Number(val);
  return Number.isFinite(num) ? num : fallback;
}

function toPositiveNumber(val, fallback = 0.1, minVal = 0.001) {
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
  const width = toPositiveNumber(w, 0.4, 0.01);
  const height = toPositiveNumber(h, 0.4, 0.01);
  const depth = toPositiveNumber(d, 0.2, 0.01);
  return new THREE.BoxGeometry(width, height, depth);
}

function createSafeCylinder(rTop, rBottom, height, radialSegments = 16) {
  const rt = toPositiveNumber(rTop, 0.05, 0.005);
  const rb = toPositiveNumber(rBottom, 0.05, 0.005);
  const h = toPositiveNumber(height, 0.2, 0.01);
  const segs = Math.max(6, Math.floor(toFiniteNumber(radialSegments, 16)));
  return new THREE.CylinderGeometry(rt, rb, h, segs);
}

function applySafePosition(obj, pos, fallback = [0, 0, 0]) {
  const [x, y, z] = toVec3(pos, fallback);
  obj.position.set(x, y, z);
}

function applySafeScale(obj, scale, fallback = [1, 1, 1]) {
  const [sx, sy, sz] = toScale3(scale, fallback);
  obj.scale.set(sx, sy, sz);
}

export class RunnerManager {
  constructor(scene, camera, domElement, state, callbacks = {}) {
    this.scene = scene;
    this.camera = camera;
    this.domElement = domElement;
    this.state = state;
    this.callbacks = callbacks;

    this.runnerGroup = new THREE.Group();
    this.runnerGroup.name = 'RunnerGroup';
    this.scene.add(this.runnerGroup);

    this.kit = null;
    this.partMeshes = new Map();
    this.pinMeshes = [];
    this.detachedAnimations = [];

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pointerDownPos = { x: 0, y: 0 };

    this._onPointerDown = this._onPointerDown.bind(this);
    this._onPointerUp = this._onPointerUp.bind(this);
    this.domElement.addEventListener('pointerdown', this._onPointerDown);
    this.domElement.addEventListener('pointerup', this._onPointerUp);
  }

  dispose() {
    this.domElement.removeEventListener('pointerdown', this._onPointerDown);
    this.domElement.removeEventListener('pointerup', this._onPointerUp);
    this._clearGroup();
    this.scene.remove(this.runnerGroup);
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

  loadKit(kit) {
    this.kit = kit || { runners: [] };
    this._clearGroup();

    const runners = Array.isArray(this.kit.runners) ? this.kit.runners : [];
    runners.forEach((runner, rIdx) => {
      const rGroup = new THREE.Group();
      rGroup.name = runner && runner.id ? runner.id : `runner-${rIdx}`;
      applySafePosition(rGroup, runner && runner.origin, [0, 0, 0]);

      const runnerColor = (runner && runner.color) || '#64748b';
      const frameMat = new THREE.MeshStandardMaterial({
        color: runnerColor,
        roughness: 0.55,
        metalness: 0.25
      });

      const railTop = new THREE.Mesh(createSafeBox(2.2, 0.08, 0.08), frameMat);
      railTop.position.set(0, 0.95, 0);
      rGroup.add(railTop);

      const railBot = new THREE.Mesh(createSafeBox(2.2, 0.08, 0.08), frameMat);
      railBot.position.set(0, -0.95, 0);
      rGroup.add(railBot);

      const railLeft = new THREE.Mesh(createSafeBox(0.08, 1.98, 0.08), frameMat);
      railLeft.position.set(-1.06, 0, 0);
      rGroup.add(railLeft);

      const railRight = new THREE.Mesh(createSafeBox(0.08, 1.98, 0.08), frameMat);
      railRight.position.set(1.06, 0, 0);
      rGroup.add(railRight);

      const parts = Array.isArray(runner && runner.parts) ? runner.parts : [];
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
          roughness: 0.45,
          metalness: 0.3
        });

        const mesh = this._buildPartVisual(safePart, bodyMat);
        mesh.userData.partId = safePart.id;
        pHolder.add(mesh);

        const gateGeo = createSafeCylinder(0.045, 0.045, 0.36, 12);
        const gateMat = new THREE.MeshStandardMaterial({
          color: '#f97316',
          emissive: '#ea580c',
          emissiveIntensity: 0.35,
          roughness: 0.4
        });
        const gatePin = new THREE.Mesh(gateGeo, gateMat);
        gatePin.position.set(0, 0.32, 0);
        gatePin.userData.partId = safePart.id;
        gatePin.userData.isGatePin = true;
        pHolder.add(gatePin);
        this.pinMeshes.push(gatePin);

        rGroup.add(pHolder);
        this.partMeshes.set(safePart.id, {
          holder: pHolder,
          mesh,
          gatePin,
          partData: safePart,
          runnerIndex: rIdx
        });
      });

      this.runnerGroup.add(rGroup);
    });

    this.selectRunner(0);
  }

  _buildPartVisual(partData, mat) {
    const type = partData.partType || 'generic';
    if (type === 'head') {
      const grp = new THREE.Group();
      const dome = new THREE.Mesh(createSafeBox(0.42, 0.34, 0.42), mat);
      grp.add(dome);
      const visorMat = new THREE.MeshStandardMaterial({
        color: '#fbbf24',
        emissive: '#f59e0b',
        emissiveIntensity: 0.5
      });
      const visor = new THREE.Mesh(createSafeBox(0.36, 0.1, 0.08), visorMat);
      visor.position.set(0, -0.02, 0.21);
      grp.add(visor);
      return grp;
    }

    if (type === 'torso') {
      const grp = new THREE.Group();
      const chest = new THREE.Mesh(createSafeBox(0.68, 0.56, 0.48), mat);
      grp.add(chest);
      const skirt = new THREE.Mesh(createSafeBox(0.74, 0.24, 0.44), mat);
      skirt.position.set(0, -0.36, 0.03);
      grp.add(skirt);
      return grp;
    }

    if (type === 'leg_right' || type === 'leg_left') {
      const grp = new THREE.Group();
      const thigh = new THREE.Mesh(createSafeBox(0.34, 0.42, 0.36), mat);
      thigh.position.set(0, 0.24, 0);
      grp.add(thigh);
      const shin = new THREE.Mesh(createSafeBox(0.4, 0.48, 0.44), mat);
      shin.position.set(0, -0.18, 0.02);
      grp.add(shin);
      const foot = new THREE.Mesh(createSafeBox(0.44, 0.16, 0.58), mat);
      foot.position.set(0, -0.48, 0.08);
      grp.add(foot);
      return grp;
    }

    if (type === 'arm_right' || type === 'arm_left') {
      const grp = new THREE.Group();
      const shoulder = new THREE.Mesh(createSafeBox(0.42, 0.36, 0.42), mat);
      shoulder.position.set(0, 0.2, 0);
      grp.add(shoulder);
      const barrel = new THREE.Mesh(createSafeCylinder(0.11, 0.13, 0.58, 16), mat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, -0.14, 0.18);
      grp.add(barrel);
      return grp;
    }

    return new THREE.Mesh(createSafeBox(0.45, 0.45, 0.35), mat);
  }

  selectRunner(index) {
    const runners = (this.kit && Array.isArray(this.kit.runners)) ? this.kit.runners : [];
    if (runners.length === 0) return;

    const safeIndex = Math.max(0, Math.min(runners.length - 1, toFiniteNumber(index, 0)));
    this.state.activeRunnerIndex = safeIndex;

    this.runnerGroup.children.forEach((child, idx) => {
      if (!child) return;
      const isActive = idx === safeIndex;
      child.visible = isActive;
      if (isActive) {
        const originVec = toVec3(runners[idx] && runners[idx].origin, [0, 0, 0]);
        child.position.set(originVec[0], originVec[1], originVec[2]);
      }
    });
  }

  _onPointerDown(e) {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  }

  _onPointerUp(e) {
    if (this.state.currentStep !== 'cut' || !this.runnerGroup.visible) return;
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    if (Math.hypot(dx, dy) > 8) return;

    const rect = this.domElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointer, this.camera);
    const targets = [];
    this.partMeshes.forEach((entry, partId) => {
      if (!this.state.detachedParts.has(partId) && entry.holder.parent && entry.holder.parent.visible) {
        targets.push(entry.holder);
      }
    });

    const hits = this.raycaster.intersectObjects(targets, true);
    if (hits.length === 0) return;

    let obj = hits[0].object;
    let foundPartId = null;
    while (obj) {
      if (obj.userData && obj.userData.partId) {
        foundPartId = obj.userData.partId;
        break;
      }
      obj = obj.parent;
    }

    if (foundPartId && !this.state.detachedParts.has(foundPartId)) {
      this.detachPart(foundPartId);
    }
  }

  detachPart(partId) {
    const entry = this.partMeshes.get(partId);
    if (!entry) return;

    this.state.detachedParts.add(partId);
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
    const safeDt = toFiniteNumber(dt, 0.016);
    for (let i = this.detachedAnimations.length - 1; i >= 0; i--) {
      const anim = this.detachedAnimations[i];
      anim.elapsed += safeDt;
      const t = Math.min(1, anim.elapsed / anim.duration);
      anim.holder.position.z = t * 0.45;
      anim.holder.position.y += safeDt * 0.35;
      const s = 1 - t * 0.35;
      anim.holder.scale.setScalar(toPositiveNumber(s, 0.65, 0.1));

      if (t >= 1) {
        anim.holder.visible = false;
        this.detachedAnimations.splice(i, 1);
      }
    }
  }
}
