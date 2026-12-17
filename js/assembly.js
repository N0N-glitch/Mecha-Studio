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

function createBeveledPlate(width, height, depth, chamfer = 0.03, mat) {
  const hw = Math.max(0.02, width / 2 - chamfer);
  const hh = Math.max(0.02, height / 2 - chamfer);
  const r = Math.min(chamfer, hw * 0.45, hh * 0.45);

  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const bevelDepth = Math.max(0.008, chamfer * 0.85);
  const extrudeDepth = Math.max(0.01, depth - bevelDepth * 2);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: extrudeDepth,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: bevelDepth,
    bevelThickness: bevelDepth
  });
  geo.center();
  return new THREE.Mesh(geo, mat);
}

export function buildPartMesh(partData, options = {}) {
  const { ghost = false } = options;
  const group = new THREE.Group();

  const makeMat = (hex, roughness = 0.34, metalness = 0.14) => {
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
    return new THREE.MeshPhysicalMaterial({
      color: hex,
      roughness,
      metalness,
      clearcoat: metalness > 0.5 ? 0.25 : 0.48,
      clearcoatRoughness: Math.min(0.85, roughness + 0.12),
      envMapIntensity: metalness > 0.5 ? 1.55 : 1.05
    });
  };

  const cast = !ghost;
  const rec = !ghost;
  const type = partData.geometryType;
  const side = partData.side || 1;

  if (type === 'innerFrame') {
    const mat = makeMat(partData.color, partData.roughness, partData.metalness);
    const darkJoint = makeMat('#1e293b', 0.44, 0.45);
    const accent = makeMat('#dc2626', 0.28, 0.18);

    const core = createBeveledPlate(0.84, 0.56, 0.54, 0.035, mat);
    core.position.set(0, 0.04, 0);
    core.castShadow = cast;
    core.receiveShadow = rec;
    group.add(core);

    const shoulderPeg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.08, 18), darkJoint);
    shoulderPeg.rotation.z = Math.PI / 2;
    shoulderPeg.position.set(0, 0.16, 0);
    shoulderPeg.castShadow = cast;
    group.add(shoulderPeg);

    const backPack = createBeveledPlate(0.68, 0.48, 0.24, 0.028, darkJoint);
    backPack.position.set(0, 0.06, -0.34);
    backPack.castShadow = cast;
    backPack.receiveShadow = rec;
    group.add(backPack);

    [-0.22, 0.22].forEach((tx) => {
      const thruster = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.16, 18), mat);
      thruster.rotation.x = Math.PI / 2;
      thruster.position.set(tx, 0.02, -0.49);
      thruster.castShadow = cast;
      group.add(thruster);
    });

    const neckPost = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.22, 18), darkJoint);
    neckPost.position.set(0, 0.36, 0.02);
    neckPost.castShadow = cast;
    group.add(neckPost);

    const reactor = createBeveledPlate(0.24, 0.2, 0.12, 0.02, accent);
    reactor.position.set(0, 0.05, 0.28);
    reactor.castShadow = cast;
    group.add(reactor);

    // Conexão estrutural da cintura unindo tronco às pernas
    const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.22, 24), darkJoint);
    waist.position.set(0, -0.34, 0);
    waist.castShadow = cast;
    group.add(waist);
  } else if (type === 'chestPlate') {
    const mat = makeMat(partData.color, partData.roughness, partData.metalness);
    const trim = makeMat('#f8fafc', 0.3, 0.08);
    const ventMat = makeMat('#facc15', 0.3, 0.2);

    const upperChest = createBeveledPlate(1.06, 0.28, 0.25, 0.03, mat);
    upperChest.position.set(0, 0.1, 0);
    upperChest.castShadow = cast;
    upperChest.receiveShadow = rec;
    group.add(upperChest);

    const lowerAbdomen = createBeveledPlate(0.76, 0.22, 0.21, 0.025, mat);
    lowerAbdomen.position.set(0, -0.14, -0.02);
    lowerAbdomen.castShadow = cast;
    lowerAbdomen.receiveShadow = rec;
    group.add(lowerAbdomen);

    const collarPlate = createBeveledPlate(0.56, 0.1, 0.22, 0.018, trim);
    collarPlate.position.set(0, 0.27, -0.04);
    collarPlate.castShadow = cast;
    group.add(collarPlate);

    [-0.32, 0.32].forEach((ix) => {
      const intake = createBeveledPlate(0.28, 0.12, 0.09, 0.015, ventMat);
      intake.position.set(ix, 0.11, 0.14);
      intake.castShadow = cast;
      group.add(intake);
    });
  } else if (type === 'waistConnector') {
    const mat = makeMat(partData.color, partData.roughness, partData.metalness);
    const pistonMat = makeMat('#94a3b8', 0.3, 0.65);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.22, 24), mat);
    hub.castShadow = cast;
    hub.receiveShadow = rec;
    group.add(hub);

    [-0.18, 0.18].forEach((px) => {
      const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.24, 14), pistonMat);
      piston.position.set(px, 0, 0.2);
      piston.castShadow = cast;
      group.add(piston);
    });
  } else if (type === 'visorShield') {
    const mat = makeMat(partData.color, partData.roughness, partData.metalness);
    const visorMat = makeMat('#facc15', 0.18, 0.25);
    const crestMat = makeMat('#dc2626', 0.28, 0.18);
    const chinMat = makeMat('#334155', 0.42, 0.32);

    const helmet = createBeveledPlate(0.46, 0.38, 0.46, 0.03, mat);
    helmet.castShadow = cast;
    helmet.receiveShadow = rec;
    group.add(helmet);

    [-0.23, 0.23].forEach((cx) => {
      const cheek = createBeveledPlate(0.11, 0.22, 0.32, 0.015, chinMat);
      cheek.position.set(cx, -0.08, 0.06);
      cheek.castShadow = cast;
      group.add(cheek);
    });

    const visor = createBeveledPlate(0.4, 0.09, 0.08, 0.015, visorMat);
    visor.position.set(0, 0.02, 0.25);
    group.add(visor);

    const vFinCenter = createBeveledPlate(0.08, 0.18, 0.18, 0.012, crestMat);
    vFinCenter.position.set(0, 0.23, 0.16);
    vFinCenter.rotation.x = 0.22;
    vFinCenter.castShadow = cast;
    group.add(vFinCenter);

    [-1, 1].forEach((s) => {
      const fin = createBeveledPlate(0.05, 0.26, 0.06, 0.01, crestMat);
      fin.position.set(s * 0.18, 0.24, 0.24);
      fin.rotation.z = s * 0.52;
      fin.rotation.x = 0.26;
      fin.castShadow = cast;
      group.add(fin);
    });
  } else if (type === 'headFrame') {
    const mat = makeMat(partData.color, partData.roughness, partData.metalness);
    const domeMat = makeMat('#475569', 0.38, 0.38);

    const cranium = createBeveledPlate(0.4, 0.32, 0.4, 0.025, mat);
    cranium.castShadow = cast;
    cranium.receiveShadow = rec;
    group.add(cranium);

    const neckSocket = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.16, 18), domeMat);
    neckSocket.position.set(0, -0.2, 0);
    neckSocket.castShadow = cast;
    group.add(neckSocket);

    const crestMount = createBeveledPlate(0.14, 0.1, 0.14, 0.015, domeMat);
    crestMount.position.set(0, 0.19, 0.14);
    crestMount.castShadow = cast;
    group.add(crestMount);
  } else if (type === 'headEyes') {
    const mat = makeMat(partData.color, partData.roughness, partData.metalness);
    const bridgeMat = makeMat('#1e293b', 0.4, 0.3);

    const visorBar = createBeveledPlate(0.36, 0.08, 0.07, 0.014, mat);
    visorBar.castShadow = cast;
    group.add(visorBar);

    const noseBridge = createBeveledPlate(0.07, 0.12, 0.08, 0.012, bridgeMat);
    noseBridge.position.set(0, -0.05, 0.01);
    group.add(noseBridge);
  } else if (type === 'headFaceplate') {
    const mat = makeMat(partData.color, partData.roughness, partData.metalness);
    const ventDark = makeMat('#334155', 0.45, 0.3);

    const mask = createBeveledPlate(0.32, 0.22, 0.12, 0.02, mat);
    mask.castShadow = cast;
    mask.receiveShadow = rec;
    group.add(mask);

    [-0.18, 0.18].forEach((cx) => {
      const cheek = createBeveledPlate(0.08, 0.18, 0.1, 0.012, ventDark);
      cheek.position.set(cx, 0.02, -0.02);
      cheek.castShadow = cast;
      group.add(cheek);
    });
  } else if (type === 'headVFin') {
    const mat = makeMat(partData.color, partData.roughness, partData.metalness);
    const pinMat = makeMat('#dc2626', 0.3, 0.2);

    const blade = createBeveledPlate(0.055, 0.28, 0.04, 0.01, mat);
    blade.position.set(side * 0.06, 0.04, 0);
    blade.rotation.z = -side * 0.45;
    blade.castShadow = cast;
    group.add(blade);

    const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.08, 12), pinMat);
    peg.position.set(0, -0.1, 0);
    group.add(peg);
  } else if (type === 'headRear') {
    const mat = makeMat(partData.color, partData.roughness, partData.metalness);
    const vent = createBeveledPlate(0.28, 0.22, 0.1, 0.015, mat);
    vent.castShadow = cast;
    vent.receiveShadow = rec;
    group.add(vent);
  } else if (type === 'shoulderSingle') {
    const armorMat = makeMat(partData.color, partData.roughness, partData.metalness);
    const jointMat = makeMat('#334155', 0.44, 0.36);

    const shoulderMain = createBeveledPlate(0.38, 0.32, 0.42, 0.03, armorMat);
    shoulderMain.position.set(side * 0.06, 0.02, 0);
    shoulderMain.rotation.z = -side * 0.14;
    shoulderMain.castShadow = cast;
    shoulderMain.receiveShadow = rec;
    group.add(shoulderMain);

    const shoulderCap = createBeveledPlate(0.42, 0.1, 0.46, 0.02, jointMat);
    shoulderCap.position.set(side * 0.08, 0.18, 0);
    shoulderCap.rotation.z = -side * 0.14;
    shoulderCap.castShadow = cast;
    group.add(shoulderCap);
  } else if (type === 'forearmSingle') {
    const jointMat = makeMat('#334155', 0.44, 0.36);
    const forearmMat = makeMat(partData.color, partData.roughness, partData.metalness);

    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.28, 16), jointMat);
    upperArm.position.set(side * 0.09, 0.14, 0);
    upperArm.castShadow = cast;
    group.add(upperArm);

    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 14), jointMat);
    elbow.position.set(side * 0.09, -0.01, 0.02);
    group.add(elbow);

    const forearm = createBeveledPlate(0.24, 0.34, 0.24, 0.025, forearmMat);
    forearm.position.set(side * 0.09, -0.2, 0.04);
    forearm.rotation.x = -0.1;
    forearm.castShadow = cast;
    forearm.receiveShadow = rec;
    group.add(forearm);

    const hand = createBeveledPlate(0.15, 0.13, 0.16, 0.018, jointMat);
    hand.position.set(side * 0.09, -0.4, 0.06);
    hand.castShadow = cast;
    group.add(hand);
  } else if (type === 'armsUnit') {
    const armorMat = makeMat(partData.color, partData.roughness, partData.metalness);
    const jointMat = makeMat('#334155', 0.45, 0.35);
    const forearmMat = makeMat('#e2e8f0', 0.34, 0.14);

    [-1, 1].forEach((s) => {
      const armGroup = new THREE.Group();
      armGroup.position.set(s * 0.58, 0, 0);

      const shoulderMain = createBeveledPlate(0.38, 0.32, 0.42, 0.03, armorMat);
      shoulderMain.position.set(s * 0.06, 0.02, 0);
      shoulderMain.rotation.z = -s * 0.14;
      shoulderMain.castShadow = cast;
      shoulderMain.receiveShadow = rec;
      armGroup.add(shoulderMain);

      const shoulderCap = createBeveledPlate(0.42, 0.1, 0.46, 0.02, jointMat);
      shoulderCap.position.set(s * 0.08, 0.18, 0);
      shoulderCap.rotation.z = -s * 0.14;
      shoulderCap.castShadow = cast;
      armGroup.add(shoulderCap);

      const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.28, 16), jointMat);
      upperArm.position.set(s * 0.09, -0.22, 0);
      upperArm.castShadow = cast;
      armGroup.add(upperArm);

      const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 14), jointMat);
      elbow.position.set(s * 0.09, -0.37, 0.02);
      armGroup.add(elbow);

      const forearm = createBeveledPlate(0.24, 0.34, 0.24, 0.025, forearmMat);
      forearm.position.set(s * 0.09, -0.56, 0.04);
      forearm.rotation.x = -0.1;
      forearm.castShadow = cast;
      forearm.receiveShadow = rec;
      armGroup.add(forearm);

      const hand = createBeveledPlate(0.15, 0.13, 0.16, 0.018, jointMat);
      hand.position.set(s * 0.09, -0.76, 0.06);
      hand.castShadow = cast;
      armGroup.add(hand);

      group.add(armGroup);
    });
  } else if (type === 'pelvisUnit') {
    const frameMat = makeMat(partData.color, partData.roughness, partData.metalness);
    const accentMat = makeMat('#dc2626', 0.32, 0.15);

    const pelvis = createBeveledPlate(0.7, 0.22, 0.44, 0.025, frameMat);
    pelvis.castShadow = cast;
    pelvis.receiveShadow = rec;
    group.add(pelvis);

    [-0.18, 0.18].forEach((fx) => {
      const skirtFront = createBeveledPlate(0.28, 0.2, 0.1, 0.018, accentMat);
      skirtFront.position.set(fx, -0.09, 0.24);
      skirtFront.rotation.x = -0.14;
      skirtFront.castShadow = cast;
      group.add(skirtFront);
    });

    const skirtBack = createBeveledPlate(0.58, 0.2, 0.1, 0.018, frameMat);
    skirtBack.position.set(0, -0.09, -0.24);
    skirtBack.rotation.x = 0.12;
    skirtBack.castShadow = cast;
    group.add(skirtBack);
  } else if (type === 'singleLeg') {
    const legArmor = makeMat(partData.color, partData.roughness, partData.metalness);
    const frameMat = makeMat('#334155', 0.45, 0.35);
    const accentMat = makeMat('#dc2626', 0.34, 0.14);

    const thigh = createBeveledPlate(0.24, 0.34, 0.26, 0.025, legArmor);
    thigh.position.set(0, 0.2, 0);
    thigh.castShadow = cast;
    thigh.receiveShadow = rec;
    group.add(thigh);

    const knee = createBeveledPlate(0.22, 0.18, 0.13, 0.02, accentMat);
    knee.position.set(0, 0.02, 0.15);
    knee.rotation.x = -0.12;
    knee.castShadow = cast;
    group.add(knee);

    const shin = createBeveledPlate(0.28, 0.44, 0.32, 0.028, legArmor);
    shin.position.set(0, -0.22, 0);
    shin.castShadow = cast;
    shin.receiveShadow = rec;
    group.add(shin);

    const ankleGuard = createBeveledPlate(0.32, 0.12, 0.3, 0.018, frameMat);
    ankleGuard.position.set(0, -0.48, 0.02);
    ankleGuard.castShadow = cast;
    group.add(ankleGuard);

    const foot = createBeveledPlate(0.32, 0.14, 0.52, 0.02, accentMat);
    foot.position.set(0, -0.65, 0.08);
    foot.castShadow = cast;
    foot.receiveShadow = rec;
    group.add(foot);
  } else if (type === 'legsUnit') {
    const legArmor = makeMat(partData.color, partData.roughness, partData.metalness);
    const frameMat = makeMat('#334155', 0.45, 0.35);
    const accentMat = makeMat('#2563eb', 0.34, 0.12);

    const pelvis = createBeveledPlate(0.68, 0.2, 0.44, 0.025, frameMat);
    pelvis.position.set(0, 0.26, 0);
    pelvis.castShadow = cast;
    pelvis.receiveShadow = rec;
    group.add(pelvis);

    const skirtFrontL = createBeveledPlate(0.28, 0.2, 0.1, 0.018, accentMat);
    skirtFrontL.position.set(-0.18, 0.17, 0.24);
    skirtFrontL.rotation.x = -0.14;
    skirtFrontL.castShadow = cast;
    group.add(skirtFrontL);

    const skirtFrontR = skirtFrontL.clone();
    skirtFrontR.position.x = 0.18;
    group.add(skirtFrontR);

    const skirtBack = createBeveledPlate(0.58, 0.2, 0.1, 0.018, frameMat);
    skirtBack.position.set(0, 0.17, -0.24);
    skirtBack.rotation.x = 0.12;
    skirtBack.castShadow = cast;
    group.add(skirtBack);

    [-1, 1].forEach((s) => {
      const legGroup = new THREE.Group();
      legGroup.position.set(s * 0.28, 0, 0);

      const thigh = createBeveledPlate(0.24, 0.34, 0.26, 0.025, legArmor);
      thigh.position.set(0, -0.02, 0);
      thigh.castShadow = cast;
      thigh.receiveShadow = rec;
      legGroup.add(thigh);

      const knee = createBeveledPlate(0.22, 0.18, 0.13, 0.02, accentMat);
      knee.position.set(0, -0.2, 0.15);
      knee.rotation.x = -0.12;
      knee.castShadow = cast;
      legGroup.add(knee);

      const shin = createBeveledPlate(0.28, 0.44, 0.32, 0.028, legArmor);
      shin.position.set(0, -0.44, 0);
      shin.castShadow = cast;
      shin.receiveShadow = rec;
      legGroup.add(shin);

      const ankleGuard = createBeveledPlate(0.32, 0.12, 0.3, 0.018, frameMat);
      ankleGuard.position.set(0, -0.7, 0.02);
      ankleGuard.castShadow = cast;
      legGroup.add(ankleGuard);

      const foot = createBeveledPlate(0.32, 0.14, 0.52, 0.02, accentMat);
      foot.position.set(0, -0.87, 0.08);
      foot.castShadow = cast;
      foot.receiveShadow = rec;
      legGroup.add(foot);

      group.add(legGroup);
    });
  }

  return group;
}

export function buildSubAssemblyMesh(kitData, subAssemblyId, options = {}) {
  const { ghost = false } = options;
  const group = new THREE.Group();
  const sub = (kitData.subAssemblies || []).find((s) => s.id === subAssemblyId);
  if (!sub) return group;

  const allParts = kitData.runners.flatMap((r) => r.parts);
  sub.partIds.forEach((partId) => {
    const partData = allParts.find((p) => p.id === partId);
    if (!partData) return;
    const mesh = buildPartMesh(partData, { ghost });
    const [lx, ly, lz] = partData.localPos || [0, 0, 0];
    mesh.position.set(lx, ly, lz);
    mesh.userData.partId = partId;
    group.add(mesh);
  });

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
    this.mode = 'final'; // 'prep' | 'final'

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
    this.clearAssembled();
  }

  clearAssembled() {
    this.assembledGroup.clear();
    this.assembledMeshes.clear();
    this.snappingAnims = [];
    this.clearGhostGuide();
  }

  setMode(mode, subAssemblyId = null) {
    this.mode = mode;
    if (subAssemblyId) {
      this.state.selectedSubAssemblyId = subAssemblyId;
    }
    this.refreshVisuals();
  }

  setActive(active) {
    this.rigGroup.visible = active;
    if (active) {
      this.refreshVisuals();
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

  refreshVisuals() {
    this.assembledGroup.clear();
    this.assembledMeshes.clear();
    this.clearGhostGuide();

    if (!this.kitData) return;

    if (this.mode === 'prep') {
      const subId = this.state.selectedSubAssemblyId || this.kitData.subAssemblies?.[0]?.id;
      const sub = (this.kitData.subAssemblies || []).find((s) => s.id === subId);
      if (!sub) return;

      const allParts = this.kitData.runners.flatMap((r) => r.parts);
      const previewGroup = new THREE.Group();
      previewGroup.position.set(0, 2.05, 0);
      previewGroup.scale.setScalar(1.65);

      sub.partIds.forEach((partId) => {
        const partData = allParts.find((p) => p.id === partId);
        if (!partData) return;
        const [lx, ly, lz] = partData.localPos || [0, 0, 0];

        if (this.state.preAssembledParts.has(partId)) {
          const solid = buildPartMesh(partData, { ghost: false });
          solid.position.set(lx, ly, lz);
          previewGroup.add(solid);
        } else if (this.state.selectedPartId === partId) {
          const ghost = buildPartMesh(partData, { ghost: true });
          ghost.position.set(lx, ly, lz);
          ghost.traverse((child) => {
            if (child.isMesh) {
              child.userData = { targetPartId: partId, mode: 'prep' };
              this.ghostHitMeshes.push(child);
            }
          });
          this.ghostGroup.add(ghost);
        }
      });

      this.assembledGroup.add(previewGroup);
      this.ghostGroup.position.copy(previewGroup.position);
      this.ghostGroup.scale.copy(previewGroup.scale);
      this.ghostGroup.visible = this.ghostHitMeshes.length > 0;
      return;
    }

    // Modo 'final'
    this.ghostGroup.position.set(0, 0, 0);
    this.ghostGroup.scale.setScalar(1);

    if (this.kitData.hasPrep) {
      this.state.assembledParts.forEach((subId) => {
        const sub = (this.kitData.subAssemblies || []).find((s) => s.id === subId);
        if (!sub) return;
        const socket = this.kitData.assemblyRig.sockets[sub.targetSocketId];
        if (!socket) return;
        const mesh = buildSubAssemblyMesh(this.kitData, subId, { ghost: false });
        mesh.position.set(socket.x, socket.y, socket.z);
        this.assembledGroup.add(mesh);
      });

      if (this.state.selectedSubAssemblyId && !this.state.assembledParts.has(this.state.selectedSubAssemblyId)) {
        const sub = (this.kitData.subAssemblies || []).find((s) => s.id === this.state.selectedSubAssemblyId);
        const socket = sub ? this.kitData.assemblyRig.sockets[sub.targetSocketId] : null;
        if (sub && socket) {
          const ghost = buildSubAssemblyMesh(this.kitData, sub.id, { ghost: true });
          ghost.position.set(socket.x, socket.y, socket.z);
          ghost.traverse((child) => {
            if (child.isMesh) {
              child.userData = { targetSubId: sub.id, mode: 'final-sub' };
              this.ghostHitMeshes.push(child);
            }
          });
          this.ghostGroup.add(ghost);
          this.ghostGroup.visible = true;
        }
      }
      return;
    }

    // Kit inicial RX-01 (peças diretas)
    this.state.assembledParts.forEach((partId) => {
      const partData = this.findPartData(partId);
      const socket = this.kitData.assemblyRig.sockets[partId];
      if (!partData || !socket) return;
      const mesh = buildPartMesh(partData, { ghost: false });
      mesh.position.set(socket.x, socket.y, socket.z);
      this.assembledGroup.add(mesh);
    });

    if (this.state.selectedPartId && !this.state.assembledParts.has(this.state.selectedPartId)) {
      const partData = this.findPartData(this.state.selectedPartId);
      const socket = this.kitData.assemblyRig.sockets[this.state.selectedPartId];
      if (partData && socket) {
        const ghost = buildPartMesh(partData, { ghost: true });
        ghost.position.set(socket.x, socket.y, socket.z);
        ghost.traverse((child) => {
          if (child.isMesh) {
            child.userData = { targetPartId: partData.id, mode: 'final-part' };
            this.ghostHitMeshes.push(child);
          }
        });
        this.ghostGroup.add(ghost);
        this.ghostGroup.visible = true;
      }
    }
  }

  selectPrepPart(partId) {
    if (!this.state.detachedParts.has(partId)) {
      if (this.callbacks.onNotify) {
        this.callbacks.onNotify('Corte esta pecinha na etapa "1. Corte" antes de pré-montar.');
      }
      return;
    }
    if (this.state.preAssembledParts.has(partId)) {
      if (this.callbacks.onNotify) {
        this.callbacks.onNotify('Esta pecinha já foi encaixada no subconjunto.');
      }
      return;
    }

    const partData = this.findPartData(partId);
    if (!partData) return;

    const missing = (partData.requires || []).filter((id) => !this.state.preAssembledParts.has(id));
    if (missing.length > 0) {
      this.sfx.playBlocked();
      const names = missing.map((id) => this.findPartData(id)?.name || id).join(', ');
      if (this.callbacks.onNotify) {
        this.callbacks.onNotify(`Encaixe primeiro: ${names}.`);
      }
      return;
    }

    this.state.selectedPartId = partId;
    this.state.selectedSubAssemblyId = partData.subAssemblyId;
    this.refreshVisuals();
    if (this.callbacks.onSelectionChange) this.callbacks.onSelectionChange();
    if (this.callbacks.onNotify) {
      this.callbacks.onNotify(`Guia ativo para "${partData.name}". Toque na silhueta azul!`);
    }
  }

  snapPrepPart(partId) {
    const partData = this.findPartData(partId);
    if (!partData || this.state.preAssembledParts.has(partId)) return;

    this.state.preAssembledParts.add(partId);
    if (this.state.selectedPartId === partId) {
      this.state.selectedPartId = null;
    }
    this.sfx.playSnap();

    const sub = (this.kitData.subAssemblies || []).find((s) => s.id === partData.subAssemblyId);
    if (sub && sub.partIds.every((id) => this.state.preAssembledParts.has(id))) {
      this.state.completedSubAssemblies.add(sub.id);
      if (this.callbacks.onSubAssemblyCompleted) {
        this.callbacks.onSubAssemblyCompleted(sub);
      }
    } else if (this.callbacks.onPrepPartSnapped) {
      this.callbacks.onPrepPartSnapped(partData);
    }

    this.refreshVisuals();
  }

  selectPart(partId) {
    if (!partId) {
      this.state.selectedPartId = null;
      this.refreshVisuals();
      return;
    }

    if (this.state.assembledParts.has(partId)) {
      if (this.callbacks.onNotify) this.callbacks.onNotify('Esta peça já está montada no robô.');
      return;
    }

    if (!this.state.detachedParts.has(partId)) {
      if (this.callbacks.onNotify) this.callbacks.onNotify('Corte a peça na etapa "1. Corte" primeiro.');
      return;
    }

    const partData = this.findPartData(partId);
    if (!partData) return;

    const missingReqs = (partData.requires || []).filter(
      (reqId) => !this.state.assembledParts.has(reqId)
    );
    if (missingReqs.length > 0) {
      this.sfx.playBlocked();
      const missingNames = missingReqs.map((id) => this.findPartData(id)?.name || id).join(', ');
      if (this.callbacks.onNotify) {
        this.callbacks.onNotify(`Ordem de montagem: encaixe ${missingNames} antes de ${partData.name}.`);
      }
      return;
    }

    this.state.selectedPartId = partId;
    this.refreshVisuals();
    if (this.callbacks.onSelectionChange) this.callbacks.onSelectionChange();
    if (this.callbacks.onNotify) {
      this.callbacks.onNotify(`Guia ativo para "${partData.name}". Toque na silhueta azul!`);
    }
  }

  selectSubAssembly(subId) {
    if (!this.kitData?.hasPrep) return;
    if (!this.state.completedSubAssemblies.has(subId)) {
      if (this.callbacks.onNotify) {
        this.callbacks.onNotify('Finalize todas as pecinhas deste subconjunto na "2. Pré-montagem" primeiro.');
      }
      return;
    }
    if (this.state.assembledParts.has(subId)) {
      if (this.callbacks.onNotify) {
        this.callbacks.onNotify('Este subconjunto já está montado no robô.');
      }
      return;
    }

    this.state.selectedSubAssemblyId = subId;
    this.refreshVisuals();
    if (this.callbacks.onSelectionChange) this.callbacks.onSelectionChange();
    const sub = (this.kitData.subAssemblies || []).find((s) => s.id === subId);
    if (sub && this.callbacks.onNotify) {
      this.callbacks.onNotify(`Guia ativo para "${sub.name}". Toque na silhueta azul!`);
    }
  }

  clearGhostGuide() {
    this.ghostGroup.clear();
    this.ghostGroup.visible = false;
    this.ghostHitMeshes = [];
  }

  snapPart(partId) {
    if (!this.kitData || this.state.assembledParts.has(partId)) return;
    const partData = this.findPartData(partId);
    const socket = this.kitData.assemblyRig.sockets[partId];
    if (!partData || !socket) return;

    const mesh = buildPartMesh(partData, { ghost: false });
    mesh.position.set(socket.x, socket.y + 0.35, socket.z + 0.25);
    mesh.scale.setScalar(1.08);
    this.assembledGroup.add(mesh);

    this.snappingAnims.push({
      mesh,
      targetPos: new THREE.Vector3(socket.x, socket.y, socket.z),
      progress: 0
    });

    this.state.assembledParts.add(partId);
    if (this.state.selectedPartId === partId) this.state.selectedPartId = null;
    this.sfx.playSnap();
    this.refreshVisuals();

    if (this.callbacks.onPartAssembled) {
      this.callbacks.onPartAssembled(partData);
    }
  }

  snapSubAssembly(subId) {
    const sub = (this.kitData?.subAssemblies || []).find((s) => s.id === subId);
    if (!sub || this.state.assembledParts.has(subId)) return;
    const socket = this.kitData.assemblyRig.sockets[sub.targetSocketId];
    if (!socket) return;

    const mesh = buildSubAssemblyMesh(this.kitData, subId, { ghost: false });
    mesh.position.set(socket.x, socket.y + 0.3, socket.z + 0.2);
    mesh.scale.setScalar(1.06);
    this.assembledGroup.add(mesh);

    this.snappingAnims.push({
      mesh,
      targetPos: new THREE.Vector3(socket.x, socket.y, socket.z),
      progress: 0
    });

    this.state.assembledParts.add(subId);
    if (this.state.selectedSubAssemblyId === subId) {
      this.state.selectedSubAssemblyId = null;
    }
    this.sfx.playSnap();
    this.refreshVisuals();

    if (this.callbacks.onPartAssembled) {
      this.callbacks.onPartAssembled({ id: sub.id, name: sub.name });
    }
  }

  updatePointer(event) {
    const rect = this.domElement.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }

  handlePointerMove = (event) => {
    if (!this.rigGroup.visible || !this.ghostGroup.visible) return;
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
    if (event.button !== 0 || !this.rigGroup.visible) return;
    const dist = Math.hypot(
      event.clientX - this.pointerDownPos.x,
      event.clientY - this.pointerDownPos.y
    );
    if (dist > 6 || !this.ghostGroup.visible) return;

    this.updatePointer(event);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.ghostHitMeshes, false);

    if (hits.length > 0) {
      const data = hits[0].object.userData;
      if (data.mode === 'prep' && data.targetPartId) {
        this.snapPrepPart(data.targetPartId);
      } else if (data.mode === 'final-sub' && data.targetSubId) {
        this.snapSubAssembly(data.targetSubId);
      } else if (data.mode === 'final-part' && data.targetPartId) {
        this.snapPart(data.targetPartId);
      }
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
