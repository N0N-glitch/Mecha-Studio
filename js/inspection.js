import * as THREE from 'three';

export const MAX_INSPECTION_LAMPS = 3;

const LAMP_COLORS = ['#fde047', '#38bdf8', '#fb923c'];
const HOLD_TO_DRAG_MS = 220;

export class InspectionManager {
  constructor(scene, camera, domElement, controls, state, robotGroup, callbacks = {}) {
    this.scene = scene;
    this.camera = camera;
    this.domElement = domElement;
    this.controls = controls;
    this.state = state;
    this.robotGroup = robotGroup;
    this.callbacks = callbacks;

    this.enabled = false;
    this.lamps = [];
    this.selectedLampId = null;

    this.lampsGroup = new THREE.Group();
    this.lampsGroup.name = 'InspectionLampsGroup';
    this.lampsGroup.visible = false;
    this.scene.add(this.lampsGroup);

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.dragPlane = new THREE.Plane();
    this.dragIntersect = new THREE.Vector3();

    this.holdTimer = null;
    this.pendingDragLamp = null;
    this.activeDragLamp = null;
    this.activePointerId = null;

    this.bindEvents();
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    this.lampsGroup.visible = this.enabled && this.lamps.length > 0;
    this.lamps.forEach((lamp) => {
      lamp.light.visible = this.enabled;
      lamp.target.visible = this.enabled;
      lamp.markerGroup.visible = this.enabled;
    });

    if (!this.enabled) {
      this.cancelDrag();
      if (this.controls) this.controls.enabled = true;
      this.domElement.style.cursor = 'grab';
    } else {
      this.updateLampOrientations();
      this.domElement.style.cursor = 'grab';
    }
  }

  getRobotFocusPoint() {
    const box = new THREE.Box3().setFromObject(this.robotGroup);
    if (!box.isEmpty()) {
      const center = new THREE.Vector3();
      box.getCenter(center);
      return center;
    }
    return new THREE.Vector3(0, 1.45, 0.2);
  }

  getDefaultLampPosition(index) {
    const focus = this.getRobotFocusPoint();
    const presets = [
      new THREE.Vector3(focus.x, focus.y + 1.65, focus.z + 2.1),
      new THREE.Vector3(focus.x - 1.9, focus.y + 1.2, focus.z + 1.3),
      new THREE.Vector3(focus.x + 1.9, focus.y + 1.2, focus.z + 1.3)
    ];
    return presets[index] || presets[0];
  }

  createLampMarker(colorHex) {
    const group = new THREE.Group();

    const bulbGeo = new THREE.SphereGeometry(0.14, 14, 14);
    const bulbMat = new THREE.MeshBasicMaterial({ color: colorHex });
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);

    const ringGeo = new THREE.RingGeometry(0.2, 0.27, 20);
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);

    bulb.userData.isLampMarker = true;
    ring.userData.isLampMarker = true;

    group.add(bulb, ring);
    return { group, bulb, ring };
  }

  addLamp() {
    if (this.lamps.length >= MAX_INSPECTION_LAMPS) {
      return { ok: false, reason: `Limite de ${MAX_INSPECTION_LAMPS} lâmpadas atingido.` };
    }

    const idx = this.lamps.length;
    const id = `lamp-${Date.now()}-${idx + 1}`;
    const colorHex = LAMP_COLORS[idx % LAMP_COLORS.length];
    const startPos = this.getDefaultLampPosition(idx);

    const light = new THREE.SpotLight(colorHex, 14, 18, Math.PI / 4.2, 0.55, 1.2);
    light.position.copy(startPos);
    light.castShadow = false;

    const target = new THREE.Object3D();
    this.scene.add(target);
    light.target = target;

    const marker = this.createLampMarker(colorHex);
    marker.group.position.copy(startPos);

    marker.bulb.userData.lampId = id;
    marker.ring.userData.lampId = id;

    this.lampsGroup.add(light);
    this.lampsGroup.add(marker.group);

    const lampObj = {
      id,
      index: idx,
      label: `Lâmpada ${idx + 1}`,
      color: colorHex,
      light,
      target,
      markerGroup: marker.group,
      ring: marker.ring
    };

    this.lamps.push(lampObj);
    this.selectedLampId = id;
    this.lampsGroup.visible = this.enabled;
    this.updateLampOrientations();
    this.notifyChange();

    return { ok: true, lamp: lampObj };
  }

  clearLamps() {
    this.cancelDrag();
    this.lamps.forEach((lamp) => {
      this.lampsGroup.remove(lamp.light);
      this.lampsGroup.remove(lamp.markerGroup);
      if (lamp.target && lamp.target.parent) {
        lamp.target.parent.remove(lamp.target);
      }
    });
    this.lamps = [];
    this.selectedLampId = null;
    this.lampsGroup.visible = false;
    this.notifyChange();
  }

  selectLamp(lampId) {
    if (!this.lamps.some((l) => l.id === lampId)) return;
    this.selectedLampId = lampId;
    this.notifyChange();
  }

  getSelectedLamp() {
    return this.lamps.find((l) => l.id === this.selectedLampId) || this.lamps[0] || null;
  }

  moveSelectedLampBy(dx, dy, dz) {
    const lamp = this.getSelectedLamp();
    if (!lamp) return;
    const nextPos = lamp.markerGroup.position.clone().add(new THREE.Vector3(dx, dy, dz));
    nextPos.y = Math.max(0.25, Math.min(5.2, nextPos.y));
    nextPos.x = Math.max(-4.5, Math.min(4.5, nextPos.x));
    nextPos.z = Math.max(-4.5, Math.min(4.5, nextPos.z));
    this.setLampPosition(lamp, nextPos);
  }

  setLampPosition(lamp, posVec) {
    if (!lamp) return;
    lamp.markerGroup.position.copy(posVec);
    lamp.light.position.copy(posVec);
    this.updateLampOrientations();
  }

  updateLampOrientations() {
    const focus = this.getRobotFocusPoint();
    this.lamps.forEach((lamp) => {
      lamp.target.position.copy(focus);
      lamp.target.updateMatrixWorld();
      lamp.markerGroup.lookAt(this.camera.position);
      const isSelected = lamp.id === this.selectedLampId;
      lamp.ring.scale.setScalar(isSelected ? 1.25 : 0.95);
    });
  }

  notifyChange() {
    if (this.callbacks.onChange) {
      this.callbacks.onChange({
        lamps: this.lamps.map((l) => ({
          id: l.id,
          label: l.label,
          color: l.color,
          position: l.markerGroup.position.clone()
        })),
        selectedLampId: this.selectedLampId
      });
    }
  }

  updatePointer(event) {
    const rect = this.domElement.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }

  hitTestLampMarker(event) {
    if (this.lamps.length === 0) return null;
    this.updatePointer(event);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const markers = this.lamps.flatMap((l) => [l.markerGroup.children[0], l.markerGroup.children[1]]);
    const hits = this.raycaster.intersectObjects(markers, false);
    if (hits.length === 0) return null;
    const lampId = hits[0].object.userData?.lampId;
    return this.lamps.find((l) => l.id === lampId) || null;
  }

  beginDragLamp(lamp) {
    if (!lamp) return;
    this.activeDragLamp = lamp;
    this.selectedLampId = lamp.id;
    this.notifyChange();

    const camDir = new THREE.Vector3();
    this.camera.getWorldDirection(camDir);
    this.dragPlane.setFromNormalAndCoplanarPoint(
      camDir.clone().negate(),
      lamp.markerGroup.position
    );

    if (this.controls) this.controls.enabled = false;
    this.domElement.style.cursor = 'move';
  }

  cancelDrag() {
    clearTimeout(this.holdTimer);
    this.holdTimer = null;
    this.pendingDragLamp = null;
    this.activeDragLamp = null;
    this.activePointerId = null;
    if (this.controls) this.controls.enabled = true;
    if (this.enabled) this.domElement.style.cursor = 'grab';
  }

  handlePointerDown = (event) => {
    if (!this.enabled) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;

    const hitLamp = this.hitTestLampMarker(event);
    if (!hitLamp) return;

    this.selectedLampId = hitLamp.id;
    this.notifyChange();

    this.pendingDragLamp = hitLamp;
    this.activePointerId = event.pointerId;
    clearTimeout(this.holdTimer);
    this.holdTimer = setTimeout(() => {
      if (this.pendingDragLamp && this.pendingDragLamp.id === hitLamp.id) {
        this.beginDragLamp(hitLamp);
      }
    }, HOLD_TO_DRAG_MS);
  };

  handlePointerMove = (event) => {
    if (!this.enabled) return;
    if (!this.activeDragLamp || event.pointerId !== this.activePointerId) return;

    this.updatePointer(event);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    if (this.raycaster.ray.intersectPlane(this.dragPlane, this.dragIntersect)) {
      const clamped = this.dragIntersect.clone();
      clamped.x = Math.max(-4.5, Math.min(4.5, clamped.x));
      clamped.y = Math.max(0.25, Math.min(5.2, clamped.y));
      clamped.z = Math.max(-4.5, Math.min(4.5, clamped.z));
      this.setLampPosition(this.activeDragLamp, clamped);
    }
  };

  handlePointerUp = (event) => {
    if (event.pointerId === this.activePointerId || this.activeDragLamp || this.pendingDragLamp) {
      this.cancelDrag();
    }
  };

  update(dt) {
    if (!this.enabled) return;

    if (this.state.turntableSpinning && this.robotGroup) {
      this.robotGroup.rotation.y += dt * 0.85;
    }

    // Lâmpadas permanecem estáticas no espaço, sempre apontando para o robô
    this.updateLampOrientations();
  }

  bindEvents() {
    this.domElement.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
  }
}
