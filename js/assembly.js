import * as THREE from 'three';

function toFiniteNumber(val, fallback = 0) {
  const num = typeof val === 'number' ? val : Number(val);
  return Number.isFinite(num) ? num : fallback;
}

function toPositiveNumber(val, fallback = 0.2, minVal = 0.005) {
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

function applySafePosition(obj, pos, fallback = [0, 0, 0]) {
  if (!obj || !obj.position || typeof obj.position.set !== 'function') return;
  const [x, y, z] = toVec3(pos, fallback);
  obj.position.set(x, y, z);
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
    toPositiveNumber(rTop, 0.08, 0.005),
    toPositiveNumber(rBottom, 0.08, 0.005),
    toPositiveNumber(height, 0.25, 0.01),
    Math.max(6, Math.floor(toFiniteNumber(radialSegments, 16)))
  );
}

export class AssemblyManager {
  constructor(scene, camera, domElement, state, callbacks = {}) {
    this.scene = scene;
    this.camera = camera;
    this.domElement = domElement;
    this.state = state;
    this.callbacks = callbacks || {};

    this.mode = 'final';
    this.isActive = false;

    this.assemblyGroup = new THREE.Group();
    this.assemblyGroup.name = 'AssemblyGroup';
    this.assemblyGroup.visible = false;
    if (this.scene) {
      this.scene.add(this.assemblyGroup);
    }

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
    if (this.scene && this.assemblyGroup) {
      this.scene.remove(this.assemblyGroup);
    }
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

  _buildPartMesh(partData) {
    const color = (partData && partData.color) || '#64748b';
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.42,
      metalness: 0.35
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      roughness: 0.4,
      metalness: 0.5
    });

    const grp = new THREE.Group();
    grp.name = `assembled-part-${partData.id}`;
    const type = (partData && partData.partType) || 'generic';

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
    } else if (type === 'torso') {
      const chest = new THREE.Mesh(createSafeBox(0.7, 0.56, 0.48), mat);
      grp.add(chest);
      const skirtLeft = new THREE.Mesh(createSafeBox(0.32, 0.26, 0.44), mat);
      skirtLeft.position.set(-0.2, -0.38, 0.02);
      grp.add(skirtLeft);
      const skirtRight = new THREE.Mesh(createSafeBox(0.32, 0.26, 0.44), mat);
      skirtRight.position.set(0.2, -0.38, 0.02);
      grp.add(skirtRight);
    } else if (type === 'leg_right' || type === 'leg_left') {
      const thigh = new THREE.Mesh(createSafeBox(0.34, 0.42, 0.36), mat);
      thigh.position.set(0, 0.26, 0);
      grp.add(thigh);
      const shin = new THREE.Mesh(createSafeBox(0.42, 0.48, 0.44), mat);
      shin.position.set(0, -0.2, 0.02);
      grp.add(shin);
      const foot = new THREE.Mesh(createSafeBox(0.46, 0.16, 0.6), mat);
      foot.position.set(0, -0.5, 0.08);
      grp.add(foot);
    } else if (type === 'arm_right' || type === 'arm_left') {
      const shoulder = new THREE.Mesh(createSafeBox(0.46, 0.36, 0.44), mat);
      shoulder.position.set(0, 0.22, 0);
      grp.add(shoulder);
      const barrel = new THREE.Mesh(createSafeCylinder(0.11, 0.14, 0.62, 16), mat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, -0.14, 0.2);
      grp.add(barrel);
    } else {
      const box = new THREE.Mesh(createSafeBox(0.45, 0.45, 0.35), mat);
      grp.add(box);
    }

    return grp;
  }

  _createGuideMarker(name, pos, colorHex = '#38bdf8') {
    const guideMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      wireframe: true,
      transparent: true,
      opacity: 0.7
    });
    const guide = new THREE.Mesh(createSafeBox(0.55, 0.55, 0.55), guideMat);
    guide.name = name;
    guide.visible = false;
    applySafePosition(guide, pos, [0, 1.5, 0]);
    return guide;
  }

  loadKit(kit) {
    this.kit = kit || { runners: [], subAssemblies: [], hasPrep: false };
    this._clearGroup();

    if (this.state) {
      this.state.selectedPartId = null;
      this.state.selectedSubAssemblyId = null;
    }

    const runners = Array.isArray(this.kit.runners) ? this.kit.runners : [];
    const subAssemblies = Array.isArray(this.kit.subAssemblies) ? this.kit.subAssemblies : [];

    subAssemblies.forEach((sub, idx) => {
      if (!sub) return;
      const safeSub = {
        ...sub,
        id: sub.id || `sub-${idx}`,
        name: sub.name || `Subconjunto ${idx + 1}`,
        partIds: Array.isArray(sub.partIds) ? sub.partIds.slice() : [],
        targetPos: toVec3(sub.targetPos, [0, 1.5 + idx * 0.25, 0]),
        color: sub.color || '#38bdf8'
      };
      this.subAssemblyMap.set(safeSub.id, safeSub);

      const finalGuide = this._createGuideMarker(
        `final-guide-${safeSub.id}`,
        safeSub.targetPos,
        '#38bdf8'
      );
      finalGuide.userData.subAssemblyId = safeSub.id;
      this.finalGroup.add(finalGuide);
      this.finalGuides.set(safeSub.id, finalGuide);
    });

    runners.forEach((runner, rIdx) => {
      const parts = Array.isArray(runner && runner.parts) ? runner.parts : [];
      parts.forEach((part, pIdx) => {
        if (!part) return;
        const safePart = {
          ...part,
          id: part.id || `part-${rIdx}-${pIdx}`,
          name: part.name || `Peça ${pIdx + 1}`,
          subAssemblyId: part.subAssemblyId || null,
          color: part.color || (runner && runner.color) || '#64748b',
          runnerPos: toVec3(part.runnerPos, [0, 0, 0]),
          localOffset: toVec3(part.localOffset, [0, 1.4, 0]),
          targetPos: toVec3(part.targetPos, part.localOffset || [0, 1.4, 0]),
          scale: toVec3(part.scale, [1, 1, 1])
        };

        this.partMap.set(safePart.id, safePart);

        const parentSub = safePart.subAssemblyId
          ? this.subAssemblyMap.get(safePart.subAssemblyId)
          : null;
        const subOrigin = toVec3(parentSub && parentSub.targetPos, [0, 1.5, 0]);
        const prepWorldPos = [
          subOrigin[0] + safePart.localOffset[0],
          subOrigin[1] + safePart.localOffset[1],
          subOrigin[2] + safePart.localOffset[2]
        ];

        const prepGuide = this._createGuideMarker(
          `prep-guide-${safePart.id}`,
          prepWorldPos,
          '#38bdf8'
        );
        prepGuide.userData.partId = safePart.id;
        this.prepGroup.add(prepGuide);
        this.prepGuides.set(safePart.id, prepGuide);

        if (!this.kit.hasPrep) {
          const singleGuide = this._createGuideMarker(
            `single-guide-${safePart.id}`,
            safePart.targetPos,
            '#38bdf8'
          );
          singleGuide.userData.partId = safePart.id;
          this.finalGroup.add(singleGuide);
          this.finalGuides.set(safePart.id, singleGuide);
        }
      });
    });

    this._refreshGuideVisibility();
  }

  setMode(mode) {
    this.mode = mode === 'prep' ? 'prep' : 'final';
    if (this.state) {
      this.state.selectedPartId = null;
      this.state.selectedSubAssemblyId = null;
    }
    this._refreshGuideVisibility();
  }

  setActive(active) {
    this.isActive = Boolean(active);
    this.assemblyGroup.visible = this.isActive;
    if (!this.isActive && this.state) {
      this.state.selectedPartId = null;
      this.state.selectedSubAssemblyId = null;
    }
    this._refreshGuideVisibility();
  }

  _refreshGuideVisibility() {
    this.prepGuides.forEach((guide, partId) => {
      if (!guide) return;
      const isSelected = Boolean(this.state && this.state.selectedPartId === partId);
      const isPreAssembled = Boolean(this.state && this.state.preAssembledParts && this.state.preAssembledParts.has(partId));
      guide.visible = Boolean(this.isActive && this.mode === 'prep' && isSelected && !isPreAssembled);
    });

    this.finalGuides.forEach((guide, key) => {
      if (!guide) return;
      if (this.kit && this.kit.hasPrep) {
        const isSelected = Boolean(this.state && this.state.selectedSubAssemblyId === key);
        const isMounted = Boolean(this.state && this.state.assembledParts && this.state.assembledParts.has(key));
        guide.visible = Boolean(this.isActive && this.mode === 'final' && isSelected && !isMounted);
      } else {
        const isSelected = Boolean(this.state && this.state.selectedPartId === key);
        const isMounted = Boolean(this.state && this.state.assembledParts && this.state.assembledParts.has(key));
        guide.visible = Boolean(this.isActive && this.mode === 'final' && isSelected && !isMounted);
      }
    });
  }

  selectPrepPart(partId) {
    if (!partId || !this.partMap.has(partId)) return;
    if (this.state) {
      this.state.selectedPartId = partId;
    }
    this._refreshGuideVisibility();
    if (typeof this.callbacks.onSelectionChange === 'function') {
      this.callbacks.onSelectionChange();
    }
  }

  selectSubAssembly(subId) {
    if (!subId || !this.subAssemblyMap.has(subId)) return;
    if (this.state) {
      this.state.selectedSubAssemblyId = subId;
    }
    this._refreshGuideVisibility();
    if (typeof this.callbacks.onSelectionChange === 'function') {
      this.callbacks.onSelectionChange();
    }
  }

  selectPart(partId) {
    if (!partId || !this.partMap.has(partId)) return;
    if (this.state) {
      this.state.selectedPartId = partId;
    }
    this._refreshGuideVisibility();
    if (typeof this.callbacks.onSelectionChange === 'function') {
      this.callbacks.onSelectionChange();
    }
  }

  _snapPrepPart(partId) {
    const partData = this.partMap.get(partId);
    if (!partData || !this.state) return;

    if (this.state.preAssembledParts) {
      this.state.preAssembledParts.add(partId);
    }
    this.state.selectedPartId = null;

    const guide = this.prepGuides.get(partId);
    const parentSub = partData.subAssemblyId
      ? this.subAssemblyMap.get(partData.subAssemblyId)
      : null;
    const subOrigin = toVec3(parentSub && parentSub.targetPos, [0, 1.5, 0]);
    const targetCoords = guide && guide.position
      ? toVec3(guide.position, [
          subOrigin[0] + partData.localOffset[0],
          subOrigin[1] + partData.localOffset[1],
          subOrigin[2] + partData.localOffset[2]
        ])
      : [
          subOrigin[0] + partData.localOffset[0],
          subOrigin[1] + partData.localOffset[1],
          subOrigin[2] + partData.localOffset[2]
        ];

    const mesh = this._buildPartMesh(partData);
    applySafePosition(mesh, [targetCoords[0], targetCoords[1] + 0.35, targetCoords[2] + 0.35]);
    this.finalGroup.add(mesh);
    this.mountedVisuals.set(partId, mesh);

    this.snapAnimations.push({
      mesh,
      target: toVec3(targetCoords, [0, 1.5, 0]),
      elapsed: 0,
      duration: 0.3
    });

    if (parentSub && Array.isArray(parentSub.partIds) && parentSub.partIds.length > 0) {
      const allDone = parentSub.partIds.every(
        (id) => this.state.preAssembledParts && this.state.preAssembledParts.has(id)
      );
      if (allDone && this.state.completedSubAssemblies && !this.state.completedSubAssemblies.has(parentSub.id)) {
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
    if (!this.state) return;

    if (this.kit && this.kit.hasPrep) {
      const subId = this.state.selectedSubAssemblyId;
      const sub = subId ? this.subAssemblyMap.get(subId) : null;
      if (!sub || !this.state.completedSubAssemblies || !this.state.completedSubAssemblies.has(sub.id)) {
        return;
      }

      if (this.state.assembledParts) {
        this.state.assembledParts.add(sub.id);
      }
      this.state.selectedSubAssemblyId = null;

      const subGroup = new THREE.Group();
      subGroup.name = `mounted-sub-${sub.id}`;
      const basePos = toVec3(sub.targetPos, [0, 1.5, 0]);
      applySafePosition(subGroup, [basePos[0], basePos[1] + 0.3, basePos[2] + 0.35]);

      (sub.partIds || []).forEach((pid) => {
        const pData = this.partMap.get(pid);
        if (!pData) return;
        const pMesh = this._buildPartMesh(pData);
        applySafePosition(pMesh, pData.localOffset, [0, 0, 0]);
        subGroup.add(pMesh);
      });

      this.finalGroup.add(subGroup);
      this.mountedVisuals.set(sub.id, subGroup);

      this.snapAnimations.push({
        mesh: subGroup,
        target: basePos,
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
    const partData = partId ? this.partMap.get(partId) : null;
    if (!partData) return;

    if (this.state.assembledParts) {
      this.state.assembledParts.add(partId);
    }
    this.state.selectedPartId = null;

    const targetPos = toVec3(partData.targetPos, [0, 1.5, 0]);
    const mesh = this._buildPartMesh(partData);
    applySafePosition(mesh, [targetPos[0], targetPos[1] + 0.3, targetPos[2] + 0.35]);
    this.finalGroup.add(mesh);
    this.mountedVisuals.set(partId, mesh);

    this.snapAnimations.push({
      mesh,
      target: targetPos,
      elapsed: 0,
      duration: 0.35
    });

    this._refreshGuideVisibility();
    if (typeof this.callbacks.onPartAssembled === 'function') {
      this.callbacks.onPartAssembled(partData);
    }
  }

  _onPointerDown(e) {
    if (!e) return;
    this.pointerDownPos = {
      x: toFiniteNumber(e.clientX, 0),
      y: toFiniteNumber(e.clientY, 0)
    };
  }

  _onPointerUp(e) {
    if (!e || !this.isActive || !this.camera || !this.domElement || !this.state) return;

    const dx = toFiniteNumber(e.clientX, 0) - this.pointerDownPos.x;
    const dy = toFiniteNumber(e.clientY, 0) - this.pointerDownPos.y;
    if (Math.hypot(dx, dy) > 8) return;

    const rect = this.domElement.getBoundingClientRect();
    if (!rect || !rect.width || !rect.height) return;

    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointer, this.camera);

    if (this.mode === 'prep' && this.state.selectedPartId) {
      const guide = this.prepGuides.get(this.state.selectedPartId);
      if (guide && guide.visible) {
        const hits = this.raycaster.intersectObject(guide, true);
        if (hits && hits.length > 0) {
          this._snapPrepPart(this.state.selectedPartId);
        }
      }
      return;
    }

    if (this.mode === 'final') {
      const activeKey = (this.kit && this.kit.hasPrep)
        ? this.state.selectedSubAssemblyId
        : this.state.selectedPartId;
      if (!activeKey) return;

      const guide = this.finalGuides.get(activeKey);
      if (guide && guide.visible) {
        const hits = this.raycaster.intersectObject(guide, true);
        if (hits && hits.length > 0) {
          this._snapFinalTarget();
        }
      }
    }
  }

  update(dt) {
    const safeDt = Math.max(0, Math.min(0.1, toFiniteNumber(dt, 0.016)));
    for (let i = this.snapAnimations.length - 1; i >= 0; i--) {
      const anim = this.snapAnimations[i];
      if (!anim || !anim.mesh || !anim.mesh.position) {
        this.snapAnimations.splice(i, 1);
        continue;
      }

      anim.elapsed += safeDt;
      const t = Math.min(1, anim.elapsed / toPositiveNumber(anim.duration, 0.3, 0.05));
      const ease = 1 - Math.pow(1 - t, 3);
      const startPos = toVec3(anim.mesh.position, anim.target);
      const endPos = toVec3(anim.target, [0, 1.5, 0]);

      anim.mesh.position.set(
        startPos[0] + (endPos[0] - startPos[0]) * ease,
        startPos[1] + (endPos[1] - startPos[1]) * ease,
        startPos[2] + (endPos[2] - startPos[2]) * ease
      );

      if (t >= 1) {
        applySafePosition(anim.mesh, endPos);
        this.snapAnimations.splice(i, 1);
      }
    }
  }
}
