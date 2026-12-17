import * as THREE from 'three';
import { buildPartMesh, buildSubAssemblyMesh } from './assembly.js';

export class ShowcaseManager {
  constructor(scene, camera, domElement, state, paintingManager = null) {
    this.scene = scene;
    this.camera = camera;
    this.domElement = domElement;
    this.state = state;
    this.paintingManager = paintingManager;

    this.kitData = null;
    this.autoTurn = false;

    this.showcaseGroup = new THREE.Group();
    this.showcaseGroup.visible = false;
    this.scene.add(this.showcaseGroup);

    this.turntableGroup = new THREE.Group();
    this.showcaseGroup.add(this.turntableGroup);

    this.modelGroup = new THREE.Group();
    this.turntableGroup.add(this.modelGroup);

    this.buildTurntable();
  }

  buildTurntable() {
    const baseMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.45,
      metalness: 0.35
    });
    const baseDisc = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.6, 0.14, 40), baseMat);
    baseDisc.position.y = 0.07;
    baseDisc.receiveShadow = true;
    baseDisc.castShadow = true;
    this.turntableGroup.add(baseDisc);

    const ringMat = new THREE.MeshStandardMaterial({
      color: '#0284c7',
      roughness: 0.3,
      metalness: 0.2
    });
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.48, 0.03, 40), ringMat);
    ring.position.y = 0.14;
    this.turntableGroup.add(ring);

    const columnMat = new THREE.MeshStandardMaterial({
      color: '#475569',
      roughness: 0.45,
      metalness: 0.35
    });
    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.45, 20), columnMat);
    column.position.y = 0.34;
    column.castShadow = true;
    this.turntableGroup.add(column);
  }

  loadKit(kitData) {
    this.kitData = kitData;
    const { x, y, z } = kitData.assemblyRig.position;
    this.showcaseGroup.position.set(x, y, z);
  }

  rebuildModel() {
    this.modelGroup.clear();
    if (!this.kitData) return;

    if (this.kitData.hasPrep) {
      this.state.assembledParts.forEach((subId) => {
        const sub = (this.kitData.subAssemblies || []).find((s) => s.id === subId);
        const socket = sub ? this.kitData.assemblyRig.sockets[sub.targetSocketId] : null;
        if (!sub || !socket) return;

        const mesh = buildSubAssemblyMesh(this.kitData, subId, { ghost: false });
        mesh.position.set(socket.x, socket.y, socket.z);

        const paintedSurface = this.paintingManager?.partSurfaces?.get(subId);
        if (paintedSurface) {
          mesh.traverse((child) => {
            if (!child.isMesh || !child.material) return;
            const match = paintedSurface.subEntries.find(
              (e) => e.mesh.geometry === child.geometry
            );
            if (match && match.mesh.material?.map) {
              child.material.dispose();
              child.material = match.mesh.material.clone();
              child.material.map = match.mesh.material.map;
              child.material.needsUpdate = true;
            }
          });
        }

        this.modelGroup.add(mesh);
      });
      return;
    }

    this.state.assembledParts.forEach((partId) => {
      const partData = this.kitData.runners
        .flatMap((r) => r.parts)
        .find((p) => p.id === partId);
      const socket = this.kitData.assemblyRig.sockets[partId];
      if (!partData || !socket) return;

      const mesh = buildPartMesh(partData, { ghost: false });
      mesh.position.set(socket.x, socket.y, socket.z);

      const paintedSurface = this.paintingManager?.partSurfaces?.get(partId);
      if (paintedSurface) {
        mesh.traverse((child) => {
          if (!child.isMesh || !child.material) return;
          const match = paintedSurface.subEntries.find(
            (e) => e.mesh.geometry === child.geometry
          );
          if (match && match.mesh.material?.map) {
            child.material.dispose();
            child.material = match.mesh.material.clone();
            child.material.map = match.mesh.material.map;
            child.material.needsUpdate = true;
          }
        });
      }

      this.modelGroup.add(mesh);
    });
  }

  setAutoTurn(enabled) {
    this.autoTurn = Boolean(enabled);
  }

  setActive(active) {
    this.showcaseGroup.visible = active;
    if (active) {
      this.turntableGroup.rotation.y = 0;
      this.rebuildModel();
      this.domElement.style.cursor = 'grab';
    } else {
      this.autoTurn = false;
    }
  }

  update(dt) {
    if (!this.showcaseGroup.visible || !this.autoTurn) return;
    this.turntableGroup.rotation.y += dt * 0.65;
  }
}
