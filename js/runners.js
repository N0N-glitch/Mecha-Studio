import * as THREE from 'three';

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
    this.kit = kit;
    this._clearGroup();

    const frameMat = new THREE.MeshStandardMaterial({
      color: '#475569',
      roughness: 0.5,
      metalness: 0.35
    });

    const gateMat = new THREE.MeshStandardMaterial({
      color: '#f97316',
      emissive: '#ea580c',
      emissiveIntensity: 0.35,
      roughness: 0.4
    });

    kit.runners.forEach((runner, rIdx) => {
      const rGroup = new THREE.Group();
      rGroup.name = runner.id || `runner-${rIdx}`;
      const [ox, oy, oz] = runner.origin || [0, 0, 0];
      rGroup.position.set(ox, oy, oz);

      const railTop = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.08), frameMat);
      railTop.position.set(0, 0.95, 0);
      rGroup.add(railTop);

      const railBot = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.08), frameMat);
      railBot.position.set(0, -0.95, 0);
      rGroup.add(railBot);

      const railLeft = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.98, 0.08), frameMat);
      railLeft.position.set(-1.06, 0, 0);
      rGroup.add(railLeft);

      const railRight = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.98, 0.08), frameMat);
      railRight.position.set(1.06, 0, 0);
      rGroup.add(railRight);

      (runner.parts || []).forEach((partData) => {
        const pHolder = new THREE.Group();
        pHolder.name = `part-holder-${partData.id}`;
        const [rx, ry, rz] = partData.runnerPos || [0, 0, 0];
        pHolder.position.set(rx, ry, rz);
        const [sx, sy, sz] = partData.scale || [1, 1, 1];
        pHolder.scale.set(sx, sy, sz);

        const bodyMat = new THREE.MeshStandardMaterial({
          color: partData.color || '#94a3b8',
          roughness: 0.45,
          metalness: 0.3
        });

        const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.35), bodyMat);
        mesh.userData.partId = partData.id;
        pHolder.add(mesh);

        const gatePin = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.36, 12), gateMat);
        gatePin.position.set(0, 0.32, 0);
        gatePin.userData.partId = partData.id;
        gatePin.userData.isGatePin = true;
        pHolder.add(gatePin);
        this.pinMeshes.push(gatePin);

        rGroup.add(pHolder);
        this.partMeshes.set(partData.id, {
          holder: pHolder,
          mesh,
          gatePin,
          partData,
          runnerIndex: rIdx
        });
      });

      this.runnerGroup.add(rGroup);
    });

    this.selectRunner(0);
  }

  selectRunner(index) {
    if (!this.kit || !Array.isArray(this.kit.runners) || this.kit.runners.length === 0) return;
    const safeIndex = Math.max(0, Math.min(this.kit.runners.length - 1, index));
    this.state.activeRunnerIndex = safeIndex;

    this.runnerGroup.children.forEach((child, idx) => {
      const isActive = idx === safeIndex;
      child.visible = isActive;
      if (isActive) {
        const [ox, oy, oz] = this.kit.runners[idx].origin || [0, 0, 0];
        child.position.set(ox, oy, oz);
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
    for (let i = this.detachedAnimations.length - 1; i >= 0; i--) {
      const anim = this.detachedAnimations[i];
      anim.elapsed += dt;
      const t = Math.min(1, anim.elapsed / anim.duration);
      anim.holder.position.z = t * 0.45;
      anim.holder.position.y += dt * 0.35;
      const s = 1 - t * 0.35;
      anim.holder.scale.setScalar(Math.max(0.1, s));

      if (t >= 1) {
        anim.holder.visible = false;
        this.detachedAnimations.splice(i, 1);
      }
    }
  }
}
