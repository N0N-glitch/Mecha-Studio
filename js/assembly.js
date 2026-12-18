import * as THREE from 'three';

export function buildPartMesh(partData) {
  const mat = new THREE.MeshStandardMaterial({
    color: (partData && partData.color) || '#94a3b8',
    roughness: 0.45,
    metalness: 0.3
  });
  return new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.35), mat);
}

export class AssemblyManager {
  constructor(scene, camera, domElement, state, callbacks = {}) {
    this.scene = scene;
    this.camera = camera;
    this.domElement = domElement;
    this.state = state;
    this.callbacks = callbacks;

    this.mode = 'final';
    this.isActive = false;

    this.assemblyGroup = new THREE.Group();
    this.assemblyGroup.name = 'AssemblyGroup';
    this.assemblyGroup.visible = false;
    this.scene.add(this.assemblyGroup);

    this.prepGroup = new THREE.Group();
    this.prepGroup.name = 'PrepGroup';
    this.assemblyGroup.add(this.prepGroup);

    this.finalGroup = new THREE.Group();
    this.finalGroup.name = 'FinalGroup';
    this.assemblyGroup.add(this.finalGroup);

    this.kit = null;
    this.partMap = new Map();
    this.subAssemblyMap = new Map();
    this.prepGuides = new Map();
    this.finalGuides = new Map();
    this.mountedVisuals = new Map();
    this.snapAnimations = [];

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
    this.scene.remove(this.assemblyGroup);
  }

  _clearGroup() {
    while (this.prepGroup.children.length > 0) {
      this.prepGroup.remove(this.prepGroup.children[0]);
    }
    while (this.finalGroup.children.length > 0) {
      this.finalGroup.remove(this.finalGroup.children[0]);
    }
    this.partMap.clear();
    this.subAssemblyMap.clear();
    this.prepGuides.clear();
    this.finalGuides.clear();
    this.mountedVisuals.clear();
    this.snapAnimations = [];
  }

  _createGuide(name, pos) {
    const mat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      wireframe: true,
      transparent: true,
      opacity: 0.7
    });
    const guide = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.55), mat);
    guide.name = name;
    guide.visible = false;
    const [x, y, z] = Array.isArray(pos) ? pos : [0, 1.5, 0];
    guide.position.set(x, y, z);
    return guide;
  }

  loadKit(kit) {
    this.kit = kit;
    this._clearGroup();
    this.state.selectedPartId = null;
    this.state.selectedSubAssemblyId = null;

    (kit.subAssemblies || []).forEach((sub) => {
      this.subAssemblyMap.set(sub.id, sub);
      const guide = this._createGuide(`final-guide-${sub.id}`, sub.targetPos);
      guide.userData.subAssemblyId = sub.id;
      this.finalGroup.add(guide);
      this.finalGuides.set(sub.id, guide);
    });

    (kit.runners || []).forEach((runner) => {
      (runner.parts || []).forEach((part) => {
        this.partMap.set(part.id, part);
        const parentSub = part.subAssemblyId ? this.subAssemblyMap.get(part.subAssemblyId) : null;
        const [sx, sy, sz] = (parentSub && parentSub.targetPos) || [0, 1.5, 0];
        const [lx, ly, lz] = part.localOffset || [0, 0, 0];
        const prepGuide = this._createGuide(`prep-guide-${part.id}`, [sx + lx, sy + ly, sz + lz]);
        prepGuide.userData.partId = part.id;
        this.prepGroup.add(prepGuide);
        this.prepGuides.set(part.id, prepGuide);

        if (!kit.hasPrep) {
          const singleGuide = this._createGuide(`single-guide-${part.id}`, part.targetPos || [0, 1.5, 0]);
          singleGuide.userData.partId = part.id;
          this.finalGroup.add(singleGuide);
          this.finalGuides.set(part.id, singleGuide);
        }
      });
    });

    this._refreshGuideVisibility();
  }

  setMode(mode) {
    this.mode = mode;
    this.state.selectedPartId = null;
    this.state.selectedSubAssemblyId = null;
    this._refreshGuideVisibility();
  }

  setActive(active) {
    this.isActive = Boolean(active);
    this.assemblyGroup.visible = this.isActive;
    if (!this.isActive) {
      this.state.selectedPartId = null;
      this.state.selectedSubAssemblyId = null;
    }
    this._refreshGuideVisibility();
  }

  _refreshGuideVisibility() {
    this.prepGuides.forEach((guide, partId) => {
      const isSelected = this.state.selectedPartId === partId;
      const isPreAssembled = this.state.preAssembledParts.has(partId);
      guide.visible = this.isActive && this.mode === 'prep' && isSelected && !isPreAssembled;
    });

    this.finalGuides.forEach((guide, key) => {
      if (this.kit && this.kit.hasPrep) {
        const isSelected = this.state.selectedSubAssemblyId === key;
        const isMounted = this.state.assembledParts.has(key);
        guide.visible = this.isActive && this.mode === 'final' && isSelected && !isMounted;
      } else {
        const isSelected = this.state.selectedPartId === key;
        const isMounted = this.state.assembledParts.has(key);
        guide.visible = this.isActive && this.mode === 'final' && isSelected && !isMounted;
      }
    });
  }

  selectPrepPart(partId) {
    this.state.selectedPartId = partId;
    this._refreshGuideVisibility();
    if (typeof this.callbacks.onSelectionChange === 'function') {
      this.callbacks.onSelectionChange();
    }
  }

  selectSubAssembly(subId) {
    this.state.selectedSubAssemblyId = subId;
    this._refreshGuideVisibility();
    if (typeof this.callbacks.onSelectionChange === 'function') {
      this.callbacks.onSelectionChange();
    }
  }

  selectPart(partId) {
    this.state.selectedPartId = partId;
    this._refreshGuideVisibility();
    if (typeof this.callbacks.onSelectionChange === 'function') {
      this.callbacks.onSelectionChange();
    }
  }

  _snapPrepPart(partId) {
    const partData = this.partMap.get(partId);
    if (!partData) return;

    this.state.preAssembledParts.add(partId);
    this.state.selectedPartId = null;

    const guide = this.prepGuides.get(partId);
    const target = guide ? guide.position.clone() : new THREE.Vector3(0, 1.5, 0);

    const mesh = buildPartMesh(partData);
    mesh.position.set(target.x, target.y + 0.35, target.z + 0.35);
    this.finalGroup.add(mesh);
    this.mountedVisuals.set(partId, mesh);

    this.snapAnimations.push({
      mesh,
      target,
      elapsed: 0,
      duration: 0.3
    });

    const parentSub = partData.subAssemblyId ? this.subAssemblyMap.get(partData.subAssemblyId) : null;
    if (parentSub && Array.isArray(parentSub.partIds)) {
      const allDone = parentSub.partIds.every((id) => this.state.preAssembledParts.has(id));
      if (allDone && !this.state.completedSubAssemblies.has(parentSub.id)) {
        this.state.completedSubAssemblies.add(parentSub.id);
        if (typeof this.callbacks.onSubAssemblyCompleted === 'function') {
          this.callbacks.onSubAssemblyCompleted(parentSub);
        }
      }
    }

    this._refreshGuideVisibility();
    if (typeof this.callbacks.onPrepPartSnapped === 'function') {
      this.callbacks.onPrepPartSnapped(partData);
    }
  }

  _snapFinalTarget() {
    if (this.kit && this.kit.hasPrep) {
      const subId = this.state.selectedSubAssemblyId;
      const sub = this.subAssemblyMap.get(subId);
      if (!sub || !this.state.completedSubAssemblies.has(sub.id)) return;

      this.state.assembledParts.add(sub.id);
      this.state.selectedSubAssemblyId = null;

      const subGroup = new THREE.Group();
      const [bx, by, bz] = sub.targetPos || [0, 1.5, 0];
      subGroup.position.set(bx, by + 0.3, bz + 0.35);

      (sub.partIds || []).forEach((pid) => {
        const pData = this.partMap.get(pid);
        if (!pData) return;
        const pMesh = buildPartMesh(pData);
        const [lx, ly, lz] = pData.localOffset || [0, 0, 0];
        pMesh.position.set(lx, ly, lz);
        subGroup.add(pMesh);
      });

      this.finalGroup.add(subGroup);
      this.mountedVisuals.set(sub.id, subGroup);

      this.snapAnimations.push({
        mesh: subGroup,
        target: new THREE.Vector3(bx, by, bz),
        elapsed: 0,
        duration: 0.35
      });

      this._refreshGuideVisibility();
      if (typeof this.callbacks.onPartAssembled === 'function') {
        this.callbacks.onPartAssembled({ id: sub.id, name: sub.name });
      }
      return;
    }

    const partId = this.state.selectedPartId;
    const partData = this.partMap.get(partId);
    if (!partData) return;

    this.state.assembledParts.add(partId);
    this.state.selectedPartId = null;

    const [tx, ty, tz] = partData.targetPos || [0, 1.5, 0];
    const mesh = buildPartMesh(partData);
    mesh.position.set(tx, ty + 0.3, tz + 0.35);
    this.finalGroup.add(mesh);
    this.mountedVisuals.set(partId, mesh);

    this.snapAnimations.push({
      mesh,
      target: new THREE.Vector3(tx, ty, tz),
      elapsed: 0,
      duration: 0.35
    });

    this._refreshGuideVisibility();
    if (typeof this.callbacks.onPartAssembled === 'function') {
      this.callbacks.onPartAssembled(partData);
    }
  }

  _onPointerDown(e) {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  }

  _onPointerUp(e) {
    if (!this.isActive) return;
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    if (Math.hypot(dx, dy) > 8) return;

    const rect = this.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointer, this.camera);

    if (this.mode === 'prep' && this.state.selectedPartId) {
      const guide = this.prepGuides.get(this.state.selectedPartId);
      if (guide && guide.visible) {
        const hits = this.raycaster.intersectObject(guide, true);
        if (hits.length > 0) {
          this._snapPrepPart(this.state.selectedPartId);
        }
      }
      return;
    }

    if (this.mode === 'final') {
      const activeKey = this.kit && this.kit.hasPrep
        ? this.state.selectedSubAssemblyId
        : this.state.selectedPartId;
      if (!activeKey) return;

      const guide = this.finalGuides.get(activeKey);
      if (guide && guide.visible) {
        const hits = this.raycaster.intersectObject(guide, true);
        if (hits.length > 0) {
          this._snapFinalTarget();
        }
      }
    }
  }

  update(dt) {
    for (let i = this.snapAnimations.length - 1; i >= 0; i--) {
      const anim = this.snapAnimations[i];
      anim.elapsed += dt;
      const t = Math.min(1, anim.elapsed / anim.duration);
      const ease = 1 - Math.pow(1 - t, 3);
      anim.mesh.position.lerp(anim.target, ease);
      if (t >= 1) {
        anim.mesh.position.copy(anim.target);
        this.snapAnimations.splice(i, 1);
      }
    }
  }
}
