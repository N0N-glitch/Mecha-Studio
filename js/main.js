import * as THREE from 'three';
import { state, resetState, resetKitSessionState } from './state.js';
import { createStudio } from './studio.js';
import { RunnerManager } from './runners.js';
import { PaintManager, PAINT_PALETTE, FINISH_PRESETS } from './painting.js';
import { InspectionManager, MAX_INSPECTION_LAMPS } from './inspection.js';
import { MECHA_LINES, findKitById } from './catalog.js';
import { KIT_RX01 } from './kits/kit-rx01.js';

const libraryViewEl = document.getElementById('kit-library-view');
const libraryRowsEl = document.getElementById('library-rows');
const workbenchHudEl = document.getElementById('workbench-hud');
const hudPanelEl = document.getElementById('hud-panel');
const btnBackLibrary = document.getElementById('btn-back-library');
const btnToggleHud = document.getElementById('btn-toggle-hud');
const runnerSelectorBarEl = document.getElementById('runner-selector-bar');

const hudKitBadgeEl = document.getElementById('hud-kit-badge');
const hudKitTitleEl = document.getElementById('hud-kit-title');
const hudKitSubEl = document.getElementById('hud-kit-sub');
const stepBarEl = document.getElementById('step-bar');

const container = document.getElementById('canvas-container');
const cutCountEl = document.getElementById('cut-count');
const totalCountEl = document.getElementById('total-count');
const assembledCountEl = document.getElementById('assembled-count');
const totalAssembledCountEl = document.getElementById('total-assembled-count');
const resetCamBtn = document.getElementById('btn-reset-camera');
const toastEl = document.getElementById('toast');

const bottomTrayPanel = document.getElementById('bottom-tray-panel');
const bottomTrayTitle = document.getElementById('bottom-tray-title');
const toggleTrayBtn = document.getElementById('btn-toggle-tray');
const bottomTrayEmpty = document.getElementById('bottom-tray-empty');
const bottomTrayList = document.getElementById('bottom-tray-list');

const paintPanel = document.getElementById('paint-panel');
const paintToolToggle = document.getElementById('paint-tool-toggle');
const btnToolBrush = document.getElementById('btn-tool-brush');
const btnToolAirbrush = document.getElementById('btn-tool-airbrush');
const btnUndo = document.getElementById('btn-paint-undo');
const btnRedo = document.getElementById('btn-paint-redo');
const finishButtons = Array.from(document.querySelectorAll('.finish-btn'));
const paletteGrid = document.getElementById('paint-palette-grid');
const brushPopover = document.getElementById('brush-popover');
const shapeButtons = Array.from(document.querySelectorAll('.shape-btn'));
const brushSizeSlider = document.getElementById('brush-size-slider');
const brushSizeValue = document.getElementById('brush-size-value');
const brushPreview = document.getElementById('brush-preview');

const inspectionPanel = document.getElementById('inspection-panel');
const btnAddLamp = document.getElementById('btn-add-lamp');
const lampCountEl = document.getElementById('lamp-count');
const btnClearLamps = document.getElementById('btn-clear-lamps');
const btnToggleNaturalLight = document.getElementById('btn-toggle-natural-light');
const btnToggleTurntable = document.getElementById('btn-toggle-turntable');
const btnHideUi = document.getElementById('btn-hide-ui');
const lampSelectorRow = document.getElementById('lamp-selector-row');
const nudgeButtons = Array.from(document.querySelectorAll('.nudge-btn'));

const RX01_CANONICAL_MOUNTS = {
  'rx01-a-foot-l': [-0.46, 0.06, 0.05],
  'rx01-b-foot-r': [0.46, 0.06, 0.05],
  'rx01-c-shin-l': [-0.46, 0.44, -0.01],
  'rx01-d-shin-r': [0.46, 0.44, -0.01],
  'rx01-b-thigh-l': [-0.46, 0.86, 0.0],
  'rx01-e-thigh-r': [0.46, 0.86, 0.0],
  'rx01-c-waist': [0, 1.15, 0.0],
  'rx01-c-skirt-front': [0, 1.04, 0.21],
  'rx01-d-skirt-l': [-0.36, 1.06, 0.0],
  'rx01-e-skirt-r': [0.36, 1.06, 0.0],
  'rx01-a-torso-main': [0, 1.5, 0.0],
  'rx01-b-chest-plate': [0, 1.6, 0.21],
  'rx01-a-head-main': [0, 1.93, 0.02],
  'rx01-b-visor': [0, 1.94, 0.17],
  'rx01-c-crest': [0, 2.12, 0.04],
  'rx01-a-shoulder-l': [-0.58, 1.67, 0.0],
  'rx01-d-shoulder-r': [0.58, 1.67, 0.0],
  'rx01-c-bicep-l': [-0.6, 1.41, 0.0],
  'rx01-e-bicep-r': [0.6, 1.41, 0.0],
  'rx01-d-forearm-l': [-0.6, 1.12, 0.01],
  'rx01-e-forearm-r': [0.6, 1.12, 0.01],
  'rx01-d-hand-l': [-0.6, 0.91, 0.02],
  'rx01-e-hand-r': [0.6, 0.91, 0.02],
  'rx01-a-backpack': [0, 1.52, -0.27],
  'rx01-b-weapon': [0.64, 0.8, 0.04]
};

// Metade superior com 3 slots (x: -2.4, 0, 2.4; z: -1.25) e metade inferior contínua com 2 peças (x: -1.75, 1.75; z: 1.25)
const RX01_RUNNER_SLOT_POSITIONS = [
  { x: -2.4, y: 0.16, z: -1.25 },
  { x: 0.0, y: 0.16, z: -1.25 },
  { x: 2.4, y: 0.16, z: -1.25 },
  { x: -1.75, y: 0.16, z: 1.25 },
  { x: 1.75, y: 0.16, z: 1.25 }
];

// Quantidade variada de lados conectados (1 a 4 gates) por peça em cada cartela
const RX01_RUNNER_GATE_SIDES = {
  'rx01-a': [
    ['left'],
    ['up', 'right'],
    ['left', 'down', 'right'],
    ['up', 'left', 'down', 'right'],
    ['up', 'down']
  ],
  'rx01-b': [
    ['up', 'left', 'right'],
    ['left'],
    ['up', 'left', 'down', 'right'],
    ['up', 'right'],
    ['down', 'right']
  ],
  'rx01-c': [
    ['up', 'left', 'down', 'right'],
    ['right'],
    ['up', 'left'],
    ['left', 'down', 'right'],
    ['up', 'down']
  ],
  'rx01-d': [
    ['up', 'right'],
    ['up', 'left', 'down', 'right'],
    ['down'],
    ['up', 'left', 'right'],
    ['left', 'down']
  ],
  'rx01-e': [
    ['left', 'down'],
    ['up', 'right'],
    ['up', 'left', 'down', 'right'],
    ['right'],
    ['up', 'left', 'down']
  ]
};

function buildRefinedKit(rawKit) {
  if (!rawKit || rawKit.id !== 'rx-01') return rawKit;
  return {
    ...rawKit,
    runners: (rawKit.runners || []).map((runner) => {
      const sideMatrix = RX01_RUNNER_GATE_SIDES[runner.id] || RX01_RUNNER_GATE_SIDES['rx01-a'];
      return {
        ...runner,
        parts: (runner.parts || []).map((part, idx) => {
          const slotPos = RX01_RUNNER_SLOT_POSITIONS[idx] || part.position;
          const sides = sideMatrix[idx] || ['right'];
          const gates = sides.map((side, gIdx) => {
            const existingGate = (part.gates || [])[gIdx];
            return {
              id: existingGate?.id || `${part.id}-gate-${gIdx + 1}`,
              side
            };
          });
          return {
            ...part,
            position: { ...slotPos },
            mountPos: RX01_CANONICAL_MOUNTS[part.id] || part.mountPos,
            gates
          };
        })
      };
    })
  };
}

let currentKit = buildRefinedKit(KIT_RX01);
const cutOrder = [];
let isTrayExpanded = false;
let brushHoldTimer = null;

const modelGroup = new THREE.Group();
modelGroup.name = 'AssembledModelGroup';
modelGroup.visible = false;

const guideGroup = new THREE.Group();
guideGroup.name = 'AssemblyGuideGroup';
guideGroup.visible = false;

const raycaster = new THREE.Raycaster();
const pointerNdc = new THREE.Vector2();
let guideDownPos = null;

let toastTimeout = null;

function showToast(message) {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toastEl.classList.add('hidden');
  }, 2200);
}

function setUiHidden(hidden) {
  state.uiHidden = Boolean(hidden);
  document.body.classList.toggle('ui-hidden', state.uiHidden);
  if (!state.uiHidden) {
    showToast('Interface exibida');
  }
}

function getAllParts(kit) {
  return (kit?.runners || []).flatMap((r) => r.parts || []);
}

function getKitTotalPieces(kit) {
  const runnerPartsCount = getAllParts(kit).length;
  if (runnerPartsCount > 0) return runnerPartsCount;
  return Number.isFinite(kit?.pieceCount) && kit.pieceCount > 0 ? kit.pieceCount : 25;
}

function isAssemblyComplete(kit) {
  const total = getKitTotalPieces(kit);
  return total > 0 && state.assembledParts.size >= total;
}

function kitHasPreAssembly(kit) {
  if (typeof kit?.hasPreAssembly === 'boolean') return kit.hasPreAssembly;
  if (typeof kit?.hasPrep === 'boolean') return kit.hasPrep;
  return false;
}

function getMountGroup(part) {
  if (part?.mountOrderGroup) return part.mountOrderGroup;
  const cat = String(part?.partCategory || '').toLowerCase();
  if (cat === 'foot') return 'foot';
  if (cat === 'leg' || cat === 'shin' || cat === 'thigh') return 'leg';
  if (cat === 'waist') return 'waist';
  if (cat === 'torso') return 'torso';
  return 'extra';
}

function createPartGeometryGroup(partData, options = {}) {
  const { isGuide = false } = options;
  const group = new THREE.Group();

  const primaryColor = partData.color || '#f8fafc';
  const isAccentPart =
    partData.geometryType === 'chestPlate' ||
    partData.geometryType === 'shoulderLeft' ||
    partData.geometryType === 'shoulderRight' ||
    partData.geometryType === 'backpack' ||
    partData.geometryType === 'footLeft' ||
    partData.geometryType === 'footRight';

  const material = isGuide
    ? new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0.45,
        roughness: 0.25,
        metalness: 0.05,
        depthWrite: false
      })
    : new THREE.MeshStandardMaterial({
        color: primaryColor,
        roughness: partData.roughness ?? 0.34,
        metalness: partData.metalness ?? 0.1
      });

  const whiteArmorMat = isGuide
    ? material
    : new THREE.MeshStandardMaterial({
        color: '#f8fafc',
        roughness: 0.35,
        metalness: 0.08
      });

  const blueArmorMat = isGuide
    ? material
    : new THREE.MeshStandardMaterial({
        color: '#2563eb',
        roughness: 0.34,
        metalness: 0.12
      });

  const frameDarkMat = isGuide
    ? material
    : new THREE.MeshStandardMaterial({
        color: '#334155',
        roughness: 0.42,
        metalness: 0.22
      });

  const goldSensorMat = isGuide
    ? material
    : new THREE.MeshStandardMaterial({
        color: '#facc15',
        roughness: 0.28,
        metalness: 0.24
      });

  const subparts = Array.isArray(partData.subparts) && partData.subparts.length > 0
    ? partData.subparts
    : [partData.name || 'Subparte'];

  const subName = (idx, fallback) => (isGuide ? partData.name : subparts[idx] || fallback);

  const addMesh = (geom, pos, rot, name, customMat) => {
    const m = new THREE.Mesh(geom, customMat || material);
    if (pos) m.position.set(pos[0], pos[1], pos[2]);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    m.castShadow = !isGuide;
    m.receiveShadow = !isGuide;
    m.userData.subpartName = name;
    m.userData.guidePartId = isGuide ? partData.id : null;
    group.add(m);
    return m;
  };

  switch (partData.geometryType) {
    case 'footLeft':
    case 'footRight': {
      const side = partData.geometryType === 'footLeft' ? -1 : 1;
      addMesh(new THREE.BoxGeometry(0.32, 0.06, 0.56), [0, 0.03, 0.03], null, subName(0, 'Solado'), frameDarkMat);
      addMesh(new THREE.BoxGeometry(0.28, 0.11, 0.34), [0, 0.09, 0.11], [-0.14, 0, 0], subName(1, 'Peito do Pé'), blueArmorMat);
      addMesh(new THREE.BoxGeometry(0.24, 0.1, 0.18), [side * 0.01, 0.09, -0.13], [0.1, 0, 0], subName(2, 'Calcanhar'), blueArmorMat);
      break;
    }
    case 'shinLeft':
    case 'shinRight': {
      addMesh(new THREE.BoxGeometry(0.27, 0.44, 0.27), [0, 0, 0], null, subName(0, 'Canela'), whiteArmorMat);
      addMesh(new THREE.BoxGeometry(0.21, 0.16, 0.14), [0, 0.16, 0.14], [-0.16, 0, 0], subName(1, 'Joelho'), isAccentPart ? material : whiteArmorMat);
      addMesh(new THREE.BoxGeometry(0.22, 0.36, 0.12), [0, -0.02, -0.14], [0.05, 0, 0], subName(2, 'Panturrilha'), frameDarkMat);
      break;
    }
    case 'thighLeft':
    case 'thighRight': {
      addMesh(new THREE.CylinderGeometry(0.125, 0.115, 0.34, 16), [0, -0.01, 0], null, subName(0, 'Coxa'), whiteArmorMat);
      addMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.28, 16), [0, 0.13, 0], [0, 0, Math.PI / 2], subName(1, 'Articulação'), frameDarkMat);
      break;
    }
    case 'waist': {
      addMesh(new THREE.BoxGeometry(0.54, 0.18, 0.34), [0, 0, 0], null, subName(0, 'Bloco de Quadris'), frameDarkMat);
      addMesh(new THREE.BoxGeometry(0.18, 0.19, 0.38), [0, 0.01, 0.02], null, subName(1, 'Cinto Central'), whiteArmorMat);
      break;
    }
    case 'torsoMain': {
      addMesh(new THREE.BoxGeometry(0.66, 0.44, 0.4), [0, 0, 0], null, subName(0, 'Núcleo do Tronco'), whiteArmorMat);
      addMesh(new THREE.CylinderGeometry(0.15, 0.18, 0.1, 18), [0, 0.25, 0.02], null, subName(1, 'Gola Frontal'), whiteArmorMat);
      addMesh(new THREE.BoxGeometry(0.19, 0.13, 0.08), [0, -0.07, 0.21], null, subName(2, 'Tomada do Cockpit'), goldSensorMat);
      break;
    }
    case 'chestPlate': {
      addMesh(new THREE.BoxGeometry(0.68, 0.22, 0.12), [0, 0, 0], [-0.14, 0, 0], subName(0, 'Armadura Peitoral'), blueArmorMat);
      addMesh(new THREE.BoxGeometry(0.14, 0.09, 0.1), [-0.2, 0.02, 0.06], null, subName(1, 'Entrada Esquerda'), whiteArmorMat);
      addMesh(new THREE.BoxGeometry(0.14, 0.09, 0.1), [0.2, 0.02, 0.06], null, subName(2, 'Entrada Direita'), whiteArmorMat);
      break;
    }
    case 'skirtFront': {
      addMesh(new THREE.BoxGeometry(0.24, 0.23, 0.06), [-0.14, 0, 0], [0.22, 0, 0], subName(0, 'Placa Frontal Esq.'), whiteArmorMat);
      addMesh(new THREE.BoxGeometry(0.24, 0.23, 0.06), [0.14, 0, 0], [0.22, 0, 0], subName(1, 'Placa Frontal Dir.'), whiteArmorMat);
      addMesh(new THREE.BoxGeometry(0.1, 0.19, 0.08), [0, 0.01, 0.01], [0.15, 0, 0], subName(2, 'Faixa Central'), blueArmorMat);
      break;
    }
    case 'skirtSideLeft':
    case 'skirtSideRight': {
      addMesh(new THREE.BoxGeometry(0.06, 0.22, 0.34), [0, 0, 0], null, subName(0, 'Aba Lateral'), whiteArmorMat);
      addMesh(new THREE.BoxGeometry(0.08, 0.07, 0.26), [0, -0.08, 0], null, subName(1, 'Reforço Inferior'), frameDarkMat);
      break;
    }
    case 'headMain': {
      addMesh(new THREE.BoxGeometry(0.27, 0.25, 0.29), [0, 0, 0], null, subName(0, 'Capacete Frontal'), whiteArmorMat);
      addMesh(new THREE.BoxGeometry(0.3, 0.11, 0.18), [0, -0.06, 0.04], null, subName(1, 'Bochechas'), whiteArmorMat);
      addMesh(new THREE.BoxGeometry(0.21, 0.18, 0.1), [0, 0.01, -0.14], null, subName(2, 'Nuca'), frameDarkMat);
      break;
    }
    case 'visor': {
      addMesh(new THREE.BoxGeometry(0.25, 0.075, 0.07), [0, 0, 0], null, subName(0, 'Lente da Viseira'), goldSensorMat);
      addMesh(new THREE.BoxGeometry(0.27, 0.035, 0.08), [0, 0.032, 0.01], null, subName(1, 'Moldura Sensor'), frameDarkMat);
      break;
    }
    case 'crest': {
      addMesh(new THREE.BoxGeometry(0.09, 0.08, 0.16), [0, -0.02, 0.02], null, subName(0, 'Crista Central'), whiteArmorMat);
      addMesh(new THREE.ConeGeometry(0.024, 0.24, 8), [-0.11, 0.06, 0.07], [0.16, 0, 0.46], subName(1, 'Antena Esquerda'), goldSensorMat);
      addMesh(new THREE.ConeGeometry(0.024, 0.24, 8), [0.11, 0.06, 0.07], [0.16, 0, -0.46], subName(2, 'Antena Direita'), goldSensorMat);
      break;
    }
    case 'shoulderLeft':
    case 'shoulderRight': {
      addMesh(new THREE.BoxGeometry(0.28, 0.24, 0.32), [0, 0.02, 0], null, subName(0, 'Topo do Ombro'), blueArmorMat);
      addMesh(new THREE.BoxGeometry(0.08, 0.2, 0.28), [0, -0.05, 0], null, subName(1, 'Lateral Externa'), whiteArmorMat);
      break;
    }
    case 'bicepLeft':
    case 'bicepRight': {
      addMesh(new THREE.CylinderGeometry(0.095, 0.095, 0.26, 14), [0, 0.01, 0], null, subName(0, 'Bíceps'), whiteArmorMat);
      addMesh(new THREE.CylinderGeometry(0.08, 0.08, 0.18, 14), [0, -0.12, 0], [0, 0, Math.PI / 2], subName(1, 'Cotovelo'), frameDarkMat);
      break;
    }
    case 'forearmLeft':
    case 'forearmRight': {
      addMesh(new THREE.BoxGeometry(0.2, 0.27, 0.22), [0, 0.01, 0], null, subName(0, 'Antebraço'), whiteArmorMat);
      addMesh(new THREE.CylinderGeometry(0.085, 0.085, 0.18, 14), [0, -0.13, 0], [0, 0, Math.PI / 2], subName(1, 'Pulso'), frameDarkMat);
      break;
    }
    case 'handLeft':
    case 'handRight': {
      addMesh(new THREE.BoxGeometry(0.15, 0.13, 0.15), [0, 0, 0], null, subName(0, 'Palma'), frameDarkMat);
      addMesh(new THREE.BoxGeometry(0.14, 0.09, 0.1), [0, -0.05, 0.05], null, subName(1, 'Dedos'), frameDarkMat);
      break;
    }
    case 'backpack': {
      addMesh(new THREE.BoxGeometry(0.5, 0.3, 0.18), [0, 0, 0], null, subName(0, 'Corpo da Mochila'), blueArmorMat);
      addMesh(new THREE.CylinderGeometry(0.075, 0.11, 0.18, 14), [-0.16, -0.1, -0.1], [0.35, 0, 0], subName(1, 'Propulsor Esquerdo'), frameDarkMat);
      addMesh(new THREE.CylinderGeometry(0.075, 0.11, 0.18, 14), [0.16, -0.1, -0.1], [0.35, 0, 0], subName(2, 'Propulsor Direito'), frameDarkMat);
      break;
    }
    case 'weapon':
    default: {
      addMesh(new THREE.BoxGeometry(0.12, 0.54, 0.16), [0, 0.04, 0.02], null, subName(0, 'Corpo do Rifle'), frameDarkMat);
      addMesh(new THREE.BoxGeometry(0.08, 0.18, 0.08), [0, 0.06, -0.08], null, subName(1, 'Mira Lateral'), whiteArmorMat);
      addMesh(new THREE.CylinderGeometry(0.035, 0.035, 0.28, 12), [0, -0.34, 0.02], null, subName(2, 'Cano para Baixo'), frameDarkMat);
      break;
    }
  }

  return group;
}

function clearGuideMesh() {
  state.pendingGuidePartId = null;
  while (guideGroup.children.length > 0) {
    guideGroup.remove(guideGroup.children[0]);
  }
  guideGroup.visible = false;
}

function showBlueGuideForPart(partData) {
  clearGuideMesh();
  if (!partData) return;
  state.pendingGuidePartId = partData.id;
  const guideMesh = createPartGeometryGroup(partData, { isGuide: true });
  guideMesh.name = `guide-${partData.id}`;
  const [mx, my, mz] = Array.isArray(partData.mountPos)
    ? partData.mountPos
    : [0, 1.2, 0.2];
  guideMesh.position.set(mx, my, mz);
  guideGroup.add(guideMesh);
  guideGroup.visible = true;
}

function clearMountedModel() {
  clearGuideMesh();
  while (modelGroup.children.length > 0) {
    modelGroup.remove(modelGroup.children[0]);
  }
  modelGroup.position.set(0, 0, 0);
  modelGroup.rotation.set(0, 0, 0);
  modelGroup.scale.set(1, 1, 1);
  modelGroup.visible = false;
}

function addPartToModel(partData) {
  if (!partData) return;
  const existingName = `mounted-${partData.id}`;
  const existing = modelGroup.getObjectByName(existingName);
  if (existing) {
    existing.visible = true;
    modelGroup.visible = true;
    return;
  }

  const mesh = createPartGeometryGroup(partData, { isGuide: false });
  mesh.name = existingName;
  const [mx, my, mz] = Array.isArray(partData.mountPos)
    ? partData.mountPos
    : [0, 1.2, 0.2];
  mesh.position.set(mx, my, mz);
  mesh.visible = true;
  mesh.traverse((child) => {
    child.visible = true;
  });
  modelGroup.add(mesh);
  modelGroup.visible = true;
}

function finalizePartMount(partData) {
  if (!partData) return;
  state.assembledParts.add(partData.id);
  clearGuideMesh();
  addPartToModel(partData);
  updateCounters(currentKit);
  renderStepBar(currentKit);
  renderBottomTray(currentKit);
  showToast(`Peça montada: ${partData.name}`);
}

function getBaseRequirementStatus(part, allParts) {
  const group = getMountGroup(part);
  if (group === 'foot') return { allowed: true, reason: 'Base inicial — toque para exibir guia azul' };

  const hasUnmountedFoot = allParts.some(
    (p) => getMountGroup(p) === 'foot' && !state.assembledParts.has(p.id)
  );
  if (hasUnmountedFoot) {
    return { allowed: false, reason: 'Monte os pés primeiro (pés → pernas → cintura → tronco)' };
  }

  if (group === 'leg') {
    return { allowed: true, reason: 'Estrutura de pernas — toque para exibir guia azul' };
  }

  const hasUnmountedLeg = allParts.some(
    (p) => getMountGroup(p) === 'leg' && !state.assembledParts.has(p.id)
  );
  if (hasUnmountedLeg) {
    return { allowed: false, reason: 'Monte as pernas (canelas e coxas) antes da cintura e tronco' };
  }

  if (group === 'waist') {
    return { allowed: true, reason: 'Base de cintura/quadris — toque para exibir guia azul' };
  }

  const hasUnmountedWaist = allParts.some(
    (p) => getMountGroup(p) === 'waist' && !state.assembledParts.has(p.id)
  );
  if (hasUnmountedWaist) {
    return { allowed: false, reason: 'Monte a cintura/quadris antes do tronco' };
  }

  if (group === 'torso') {
    return { allowed: true, reason: 'Estrutura do tronco — toque para exibir guia azul' };
  }

  const hasUnmountedTorso = allParts.some(
    (p) => getMountGroup(p) === 'torso' && !state.assembledParts.has(p.id)
  );
  if (hasUnmountedTorso) {
    return { allowed: false, reason: 'Conclua o tronco principal antes das peças livres' };
  }

  return { allowed: true, reason: 'Base concluída — ordem livre para montar' };
}

function getSortedMountableParts(allParts) {
  const cutIndexMap = new Map();
  cutOrder.forEach((id, idx) => cutIndexMap.set(id, idx));

  const remaining = allParts.filter(
    (p) => state.detachedParts.has(p.id) && !state.assembledParts.has(p.id)
  );

  const rank = { foot: 0, leg: 1, waist: 2, torso: 3, extra: 4 };

  return remaining.sort((a, b) => {
    const diff = (rank[getMountGroup(a)] ?? 4) - (rank[getMountGroup(b)] ?? 4);
    if (diff !== 0) return diff;
    const idxA = cutIndexMap.has(a.id) ? cutIndexMap.get(a.id) : Number.MAX_SAFE_INTEGER;
    const idxB = cutIndexMap.has(b.id) ? cutIndexMap.get(b.id) : Number.MAX_SAFE_INTEGER;
    return idxA - idxB;
  });
}

function setTrayExpanded(expanded) {
  isTrayExpanded = Boolean(expanded);
  if (!bottomTrayPanel || !toggleTrayBtn) return;
  bottomTrayPanel.classList.toggle('expanded', isTrayExpanded);
  bottomTrayPanel.classList.toggle('collapsed', !isTrayExpanded);
  toggleTrayBtn.textContent = isTrayExpanded ? '-' : '+';
  toggleTrayBtn.setAttribute('aria-expanded', String(isTrayExpanded));
  toggleTrayBtn.setAttribute('aria-label', isTrayExpanded ? 'Recolher painel' : 'Expandir painel');
}

function updateHudKitHeader(kit) {
  const runners = kit.runners || [];
  const activeRunner = runners[state.activeRunnerIndex] || runners[0];
  const activeTag = activeRunner?.tag || activeRunner?.label || 'RX-01A';
  const totalPieces = getKitTotalPieces(kit);

  if (hudKitBadgeEl) hudKitBadgeEl.textContent = kit.code || kit.id.toUpperCase();
  if (hudKitTitleEl) hudKitTitleEl.textContent = kit.name;
  if (hudKitSubEl) {
    hudKitSubEl.textContent =
      state.currentStep === 'cut'
        ? `Linha ${kit.line || 'RX'} • ${totalPieces} peças • Cartela ${activeTag}`
        : `Linha ${kit.line || 'RX'} • ${totalPieces} peças`;
  }
}

function renderRunnerSelector(kit) {
  if (!runnerSelectorBarEl) return;
  runnerSelectorBarEl.innerHTML = '';

  const isCutStep = state.currentStep === 'cut';
  const runners = kit.runners || [];
  if (!isCutStep || !state.hudMinimized || runners.length === 0) {
    runnerSelectorBarEl.classList.add('hidden');
    return;
  }

  runnerSelectorBarEl.classList.remove('hidden');
  runners.forEach((runner, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    const isActive = idx === state.activeRunnerIndex;
    btn.className = 'runner-chip-btn' + (isActive ? ' active' : '');
    const parts = runner.parts || [];
    const cutInRunner = parts.filter((p) => state.detachedParts.has(p.id)).length;
    btn.textContent = `${runner.tag || runner.label} (${cutInRunner}/${parts.length})`;
    btn.addEventListener('click', () => {
      state.activeRunnerIndex = idx;
      if (runnerManager && typeof runnerManager.setActiveRunner === 'function') {
        runnerManager.setActiveRunner(idx);
      }
      updateHudKitHeader(kit);
      renderRunnerSelector(kit);
      showToast(`Cartela ${runner.tag || runner.label}`);
    });
    runnerSelectorBarEl.appendChild(btn);
  });
}

function syncHudCartelaControls() {
  const isCutStep = state.currentStep === 'cut';
  if (!isCutStep) {
    state.hudMinimized = false;
  }
  if (btnToggleHud) {
    btnToggleHud.classList.toggle('hidden', !isCutStep);
    btnToggleHud.textContent = state.hudMinimized ? '+' : '-';
    btnToggleHud.setAttribute('aria-expanded', String(!state.hudMinimized));
    btnToggleHud.setAttribute(
      'aria-label',
      state.hudMinimized ? 'Expandir painel superior' : 'Minimizar painel superior'
    );
  }
  if (hudPanelEl) {
    hudPanelEl.classList.toggle('minimized', isCutStep && state.hudMinimized);
  }
  renderRunnerSelector(currentKit);
}

function setHudMinimized(minimized) {
  if (state.currentStep !== 'cut') {
    state.hudMinimized = false;
    syncHudCartelaControls();
    return;
  }
  state.hudMinimized = Boolean(minimized);
  syncHudCartelaControls();
}

function updateCounters(kit) {
  const totalPieces = getKitTotalPieces(kit);
  if (cutCountEl) cutCountEl.textContent = String(state.detachedParts.size);
  if (totalCountEl) totalCountEl.textContent = String(totalPieces);
  if (assembledCountEl) assembledCountEl.textContent = String(state.assembledParts.size);
  if (totalAssembledCountEl) totalAssembledCountEl.textContent = String(totalPieces);
}

function getStepsForKit(kit) {
  const hasPrep = kitHasPreAssembly(kit);
  const completedAll = isAssemblyComplete(kit);

  const rawSteps = [
    { key: 'cut', labelBase: 'Corte', requiresPrep: false, locked: false },
    { key: 'pre_assembly', labelBase: 'Pré-montagem', requiresPrep: true, locked: false },
    { key: 'assemble', labelBase: 'Montagem', requiresPrep: false, locked: false },
    { key: 'paint', labelBase: 'Pintura', requiresPrep: false, locked: !completedAll },
    { key: 'inspect', labelBase: 'Inspeção', requiresPrep: false, locked: !completedAll }
  ];

  return rawSteps
    .filter((st) => !st.requiresPrep || hasPrep)
    .map((st, idx) => ({
      ...st,
      label: `${idx + 1}. ${st.labelBase}`
    }));
}

function renderStepBar(kit) {
  if (!stepBarEl) return;
  stepBarEl.innerHTML = '';

  const steps = getStepsForKit(kit);
  const currentValid = steps.find((s) => s.key === state.currentStep && !s.locked);
  if (!currentValid) {
    state.currentStep = steps[0].key;
  }

  steps.forEach((step) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    const isActive = state.currentStep === step.key;
    btn.className = 'step-btn' + (isActive ? ' active' : '') + (step.locked ? ' locked' : '');
    btn.dataset.step = step.key;
    btn.textContent = step.label;
    btn.disabled = Boolean(step.locked);
    btn.addEventListener('click', () => {
      if (step.locked) {
        showToast('Conclua toda a montagem antes de acessar Pintura e Inspeção.');
        return;
      }
      setStep(step.key);
      showToast(`Etapa ${step.label}`);
    });
    stepBarEl.appendChild(btn);
  });
}

function renderBottomTray(kit) {
  if (!bottomTrayPanel || !bottomTrayTitle || !bottomTrayEmpty || !bottomTrayList) return;

  const allParts = getAllParts(kit);
  bottomTrayList.innerHTML = '';

  if (state.currentStep === 'cut') {
    bottomTrayPanel.classList.remove('hidden');
    bottomTrayTitle.textContent = 'Peças Cortadas';

    const cutIndexMap = new Map();
    cutOrder.forEach((id, idx) => cutIndexMap.set(id, idx));

    const detached = allParts
      .filter((p) => state.detachedParts.has(p.id))
      .sort((a, b) => (cutIndexMap.get(a.id) ?? 0) - (cutIndexMap.get(b.id) ?? 0));

    if (detached.length === 0) {
      bottomTrayEmpty.textContent = 'Nenhuma peça cortada ainda. Clique nos pinos laranja.';
      bottomTrayEmpty.classList.remove('hidden');
      return;
    }

    bottomTrayEmpty.classList.add('hidden');
    detached.forEach((part) => {
      const li = document.createElement('li');
      li.className = 'tray-item';

      const info = document.createElement('div');
      info.className = 'tray-item-info';

      const swatch = document.createElement('span');
      swatch.className = 'color-swatch';
      swatch.style.backgroundColor = part.color || '#94a3b8';

      const textWrap = document.createElement('div');
      textWrap.className = 'tray-item-text';

      const nameEl = document.createElement('span');
      nameEl.className = 'tray-item-name';
      nameEl.textContent = part.name;

      const hintEl = document.createElement('span');
      hintEl.className = 'tray-item-hint';
      hintEl.textContent = state.assembledParts.has(part.id) ? 'Montada' : 'Disponível na montagem';

      textWrap.append(nameEl, hintEl);
      info.append(swatch, textWrap);

      const badge = document.createElement('span');
      badge.className = 'tray-status-tag';
      badge.textContent = state.assembledParts.has(part.id) ? 'MONTADA' : 'CORTADA';

      li.append(info, badge);
      bottomTrayList.appendChild(li);
    });
    return;
  }

  if (state.currentStep === 'pre_assembly' || state.currentStep === 'assemble') {
    bottomTrayPanel.classList.remove('hidden');
    bottomTrayTitle.textContent =
      state.currentStep === 'pre_assembly' ? 'Pré-montagem de Subconjuntos' : 'Peças para Montagem';

    const mountable = getSortedMountableParts(allParts);

    if (mountable.length === 0) {
      bottomTrayEmpty.textContent =
        state.detachedParts.size === 0
          ? 'Nenhuma peça cortada para montar ainda. Você pode cortar peças na etapa Corte.'
          : 'Todas as peças cortadas já foram montadas!';
      bottomTrayEmpty.classList.remove('hidden');
      return;
    }

    bottomTrayEmpty.classList.add('hidden');
    mountable.forEach((part) => {
      const { allowed, reason } = getBaseRequirementStatus(part, allParts);
      const isGuideActive = state.pendingGuidePartId === part.id;

      const li = document.createElement('li');
      li.className =
        'tray-item' +
        (allowed ? ' mountable' : ' mount-blocked') +
        (isGuideActive ? ' guide-active' : '');

      const info = document.createElement('div');
      info.className = 'tray-item-info';

      const swatch = document.createElement('span');
      swatch.className = 'color-swatch';
      swatch.style.backgroundColor = part.color || '#94a3b8';

      const textWrap = document.createElement('div');
      textWrap.className = 'tray-item-text';

      const nameEl = document.createElement('span');
      nameEl.className = 'tray-item-name';
      nameEl.textContent = part.name;

      const hintEl = document.createElement('span');
      hintEl.className = 'tray-item-hint';
      hintEl.textContent = isGuideActive
        ? 'Guia azul na cena — clique na guia azul para montar'
        : reason;

      textWrap.append(nameEl, hintEl);
      info.append(swatch, textWrap);

      const statusTag = document.createElement('span');
      statusTag.className = `tray-status-tag ${
        !allowed ? 'locked-tag' : isGuideActive ? 'guide-tag' : ''
      }`;
      statusTag.textContent = !allowed ? 'BLOQUEADA' : isGuideActive ? 'GUIA AZUL' : 'TOCAR';

      li.append(info, statusTag);
      li.addEventListener('click', () => {
        if (!allowed) {
          showToast(reason);
          return;
        }
        showBlueGuideForPart(part);
        renderBottomTray(kit);
        showToast(`Guia azul exibida para ${part.name}. Clique na guia na cena para montar.`);
      });

      bottomTrayList.appendChild(li);
    });
    return;
  }

  bottomTrayPanel.classList.add('hidden');
}

function updateBrushPreview() {
  if (!brushPreview) return;
  brushPreview.className = `brush-preview shape-${state.brushShape}`;
  brushPreview.style.width = `${state.brushSize}px`;
  brushPreview.style.height = `${state.brushSize}px`;
  brushPreview.style.backgroundColor = state.paintColor;
  if (brushSizeValue) brushSizeValue.textContent = String(state.brushSize);
}

function renderPalette() {
  if (!paletteGrid) return;
  paletteGrid.innerHTML = '';

  PAINT_PALETTE.forEach((hex) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `palette-swatch finish-${state.paintFinish}`;
    if (state.paintColor.toLowerCase() === hex.toLowerCase()) {
      btn.classList.add('active');
    }
    btn.style.backgroundColor = hex;
    btn.title = `${FINISH_PRESETS[state.paintFinish]?.label || 'Padrão'} • ${hex}`;
    btn.addEventListener('click', () => {
      state.paintColor = hex;
      renderPalette();
      updateBrushPreview();
    });
    paletteGrid.appendChild(btn);
  });
}

function setPaintTool(tool) {
  state.paintTool = tool === 'airbrush' ? 'airbrush' : 'brush';
  if (paintToolToggle) {
    paintToolToggle.dataset.active = state.paintTool;
  }
  if (btnToolBrush) {
    const active = state.paintTool === 'brush';
    btnToolBrush.classList.toggle('active', active);
    btnToolBrush.setAttribute('aria-selected', String(active));
  }
  if (btnToolAirbrush) {
    const active = state.paintTool === 'airbrush';
    btnToolAirbrush.classList.toggle('active', active);
    btnToolAirbrush.setAttribute('aria-selected', String(active));
  }
  if (state.paintTool !== 'brush' && brushPopover) {
    brushPopover.classList.add('hidden');
  }
  if (paintManager && typeof paintManager.updateCursor === 'function') {
    paintManager.updateCursor();
  }
}

function setPaintFinish(finish) {
  if (!FINISH_PRESETS[finish]) return;
  state.paintFinish = finish;
  finishButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.finish === finish);
  });
  renderPalette();
}

function renderInspectionLampsUi({ lamps = [], selectedLampId = null } = {}) {
  if (lampCountEl) {
    lampCountEl.textContent = String(lamps.length);
  }
  if (btnAddLamp) {
    btnAddLamp.disabled = lamps.length >= MAX_INSPECTION_LAMPS;
  }
  if (!lampSelectorRow) return;

  lampSelectorRow.innerHTML = '';
  if (lamps.length === 0) {
    const hint = document.createElement('span');
    hint.className = 'insp-hint';
    hint.textContent = 'Adicione até 3 lâmpadas. Segure na lâmpada na cena para arrastar.';
    lampSelectorRow.appendChild(hint);
    return;
  }

  lamps.forEach((lamp) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'lamp-chip' + (lamp.id === selectedLampId ? ' active' : '');

    const dot = document.createElement('span');
    dot.className = 'lamp-dot';
    dot.style.backgroundColor = lamp.color;

    const label = document.createElement('span');
    label.textContent = lamp.label;

    chip.append(dot, label);
    chip.addEventListener('click', () => {
      if (inspectionManager && typeof inspectionManager.selectLamp === 'function') {
        inspectionManager.selectLamp(lamp.id);
      }
    });
    lampSelectorRow.appendChild(chip);
  });
}

function syncInspectionButtons() {
  if (btnToggleNaturalLight) {
    btnToggleNaturalLight.textContent = state.naturalLightEnabled
      ? 'Luz Natural: ON'
      : 'Luz Natural: OFF';
    btnToggleNaturalLight.classList.toggle('active', state.naturalLightEnabled);
  }
  if (btnToggleTurntable) {
    btnToggleTurntable.textContent = state.turntableSpinning
      ? 'Parar Base'
      : 'Girar na Base';
    btnToggleTurntable.classList.toggle('active', state.turntableSpinning);
  }
}

function setStep(stepKey) {
  const steps = getStepsForKit(currentKit);
  const target = steps.find((s) => s.key === stepKey);

  if (!target || target.locked) {
    if (target && target.locked) {
      showToast('Conclua toda a montagem antes de acessar Pintura e Inspeção.');
    }
    state.currentStep = steps[0].key;
  } else {
    state.currentStep = target.key;
  }

  const nextStep = state.currentStep;
  renderStepBar(currentKit);
  syncHudCartelaControls();
  updateHudKitHeader(currentKit);

  const isCut = nextStep === 'cut';
  const isAssembleStep = nextStep === 'assemble' || nextStep === 'pre_assembly';
  const isPaint = nextStep === 'paint';
  const isInspect = nextStep === 'inspect';

  if (runnerManager && runnerManager.runnerGroup) {
    runnerManager.runnerGroup.visible = isCut;
    if (isCut && typeof runnerManager.setActiveRunner === 'function') {
      runnerManager.setActiveRunner(state.activeRunnerIndex);
    }
  }

  if (!isAssembleStep) {
    clearGuideMesh();
  } else {
    guideGroup.visible = guideGroup.children.length > 0;
  }

  modelGroup.visible = !isCut && modelGroup.children.length > 0;

  if (paintPanel) {
    paintPanel.classList.toggle('hidden', !isPaint);
  }
  if (!isPaint && brushPopover) {
    brushPopover.classList.add('hidden');
  }

  if (inspectionPanel) {
    inspectionPanel.classList.toggle('hidden', !isInspect);
  }

  if (!isInspect) {
    state.turntableSpinning = false;
    state.naturalLightEnabled = true;
    if (studio && typeof studio.setNaturalLightEnabled === 'function') {
      studio.setNaturalLightEnabled(true);
    }
    syncInspectionButtons();
  }

  if (paintManager && typeof paintManager.setEnabled === 'function') {
    paintManager.setEnabled(isPaint);
  }
  if (inspectionManager && typeof inspectionManager.setEnabled === 'function') {
    inspectionManager.setEnabled(isInspect);
  }
  renderBottomTray(currentKit);
}

function syncCanvasViewportAndRender() {
  if (!studio || !studio.renderer || !studio.camera || !studio.scene) return;
  const width = Math.max(window.innerWidth || container?.clientWidth || 1, 1);
  const height = Math.max(window.innerHeight || container?.clientHeight || 1, 1);
  studio.camera.aspect = width / height;
  studio.camera.updateProjectionMatrix();
  studio.renderer.setSize(width, height);
  if (typeof studio.update === 'function') studio.update();
  if (runnerManager && typeof runnerManager.update === 'function') runnerManager.update(0.016);
  studio.renderer.render(studio.scene, studio.camera);
}

function openKitInWorkbench(kitId) {
  const kit = buildRefinedKit(findKitById(kitId));
  currentKit = kit;
  state.activeKitId = kit.id;
  state.viewMode = 'workbench';

  resetKitSessionState(kitHasPreAssembly(kit));
  cutOrder.length = 0;
  clearMountedModel();

  if (inspectionManager && typeof inspectionManager.clearLamps === 'function') {
    inspectionManager.clearLamps();
  }
  if (paintManager) {
    if (Array.isArray(paintManager.undoStack)) paintManager.undoStack.length = 0;
    if (Array.isArray(paintManager.redoStack)) paintManager.redoStack.length = 0;
    if (typeof paintManager.notifyHistoryChange === 'function') {
      paintManager.notifyHistoryChange();
    }
  }

  document.body.classList.remove('mode-library');
  if (libraryViewEl) libraryViewEl.classList.add('hidden');
  if (workbenchHudEl) workbenchHudEl.classList.remove('hidden');

  if (runnerManager && typeof runnerManager.loadKit === 'function') {
    runnerManager.loadKit(kit);
  }
  updateCounters(kit);
  setTrayExpanded(false);
  renderStepBar(kit);
  renderPalette();
  updateBrushPreview();
  setPaintTool('brush');
  setPaintFinish('standard');
  renderInspectionLampsUi({ lamps: [], selectedLampId: null });
  syncInspectionButtons();
  setStep('cut');
  if (studio && typeof studio.resetCamera === 'function') {
    studio.resetCamera();
  }
  syncCanvasViewportAndRender();
  requestAnimationFrame(() => {
    syncCanvasViewportAndRender();
  });
  showToast(`Bancada: ${kit.name}`);
}

function showLibrary() {
  state.viewMode = 'library';
  state.turntableSpinning = false;
  state.naturalLightEnabled = true;
  clearMountedModel();

  if (studio && typeof studio.setNaturalLightEnabled === 'function') {
    studio.setNaturalLightEnabled(true);
  }
  if (paintManager && typeof paintManager.setEnabled === 'function') {
    paintManager.setEnabled(false);
  }
  if (inspectionManager && typeof inspectionManager.setEnabled === 'function') {
    inspectionManager.setEnabled(false);
  }

  setUiHidden(false);
  document.body.classList.add('mode-library');
  if (libraryViewEl) libraryViewEl.classList.remove('hidden');
  if (workbenchHudEl) workbenchHudEl.classList.add('hidden');
  if (bottomTrayPanel) bottomTrayPanel.classList.add('hidden');
  if (paintPanel) paintPanel.classList.add('hidden');
  if (inspectionPanel) inspectionPanel.classList.add('hidden');
  if (brushPopover) brushPopover.classList.add('hidden');
}

function createKitCoverArt(codeText, tagText) {
  const cover = document.createElement('div');
  cover.className = 'kit-cover';

  const art = document.createElement('div');
  art.className = 'kit-cover-art';

  art.innerHTML = `
    <svg class="kit-cover-svg" viewBox="0 0 80 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect x="6" y="6" width="68" height="36" rx="5" stroke="currentColor" stroke-width="2" stroke-dasharray="4 3" />
      <rect x="16" y="14" width="18" height="20" rx="2" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.6" />
      <polygon points="46,14 64,24 46,34" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.6" />
    </svg>
    <span class="kit-cover-code">${codeText}</span>
    <span class="kit-cover-tag">${tagText}</span>
  `;

  cover.appendChild(art);
  return cover;
}

function createKitCard(kit, line) {
  const totalPieces = getKitTotalPieces(kit);
  const card = document.createElement('article');
  card.className = 'kit-card';
  card.tabIndex = 0;
  card.setAttribute('role', 'button');
  card.setAttribute('aria-label', `Abrir ${kit.name} na bancada`);

  const cover = createKitCoverArt(
    kit.code || line.code,
    `${line.code} • ${totalPieces} peças`
  );

  const body = document.createElement('div');
  body.className = 'kit-card-body';

  const title = document.createElement('div');
  title.className = 'kit-card-title';
  title.textContent = kit.name;

  const meta = document.createElement('div');
  meta.className = 'kit-card-meta';
  meta.innerHTML = `<span>Linha ${line.code}</span><span>${totalPieces} peças</span>`;

  body.append(title, meta);
  card.append(cover, body);

  const openAction = () => openKitInWorkbench(kit.id);
  card.addEventListener('click', openAction);
  card.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openAction();
    }
  });

  return card;
}

function createComingSoonCard(line, slotIndex) {
  const card = document.createElement('article');
  card.className = 'kit-card coming-soon';
  card.setAttribute('aria-label', `Em breve na linha ${line.code}`);

  const cover = createKitCoverArt('Em breve', `${line.code} • Slot ${slotIndex + 1}`);

  const body = document.createElement('div');
  body.className = 'kit-card-body';

  const title = document.createElement('div');
  title.className = 'kit-card-title';
  title.textContent = `${line.code} • Em breve`;

  const meta = document.createElement('div');
  meta.className = 'kit-card-meta';
  meta.innerHTML = `<span>Linha ${line.code}</span><span>${line.rangeLabel}</span>`;

  body.append(title, meta);
  card.append(cover, body);
  return card;
}

function renderLibraryRows() {
  if (!libraryRowsEl) return;
  libraryRowsEl.innerHTML = '';

  MECHA_LINES.forEach((line) => {
    const rowSection = document.createElement('section');
    rowSection.className = 'line-row';
    rowSection.setAttribute('aria-label', line.title);

    const header = document.createElement('div');
    header.className = 'line-row-header';

    const top = document.createElement('div');
    top.className = 'line-row-top';

    const h2 = document.createElement('h2');
    h2.className = 'line-row-title';
    h2.textContent = line.title;

    const rangePill = document.createElement('span');
    rangePill.className = 'line-range-pill';
    rangePill.textContent = line.rangeLabel;

    const prepVal = typeof line.hasPreAssembly === 'boolean' ? line.hasPreAssembly : Boolean(line.hasPrep);
    const prepPill = document.createElement('span');
    prepPill.className = 'line-prep-pill';
    prepPill.textContent = prepVal ? 'Com pré-montagem' : 'Sem pré-montagem';

    top.append(h2, rangePill, prepPill);

    const desc = document.createElement('p');
    desc.className = 'line-row-desc';
    desc.textContent = line.description;

    header.append(top, desc);

    const rail = document.createElement('div');
    rail.className = 'line-rail';

    (line.kits || []).forEach((kit) => {
      rail.appendChild(createKitCard(kit, line));
    });

    const soonCount = line.comingSoonCount || 2;
    for (let i = 0; i < soonCount; i++) {
      rail.appendChild(createComingSoonCard(line, i));
    }

    rowSection.append(header, rail);
    libraryRowsEl.appendChild(rowSection);
  });
}

resetState();
const studio = createStudio(container);
if (studio && studio.scene) {
  studio.scene.add(modelGroup);
  studio.scene.add(guideGroup);
}

const runnerManager = new RunnerManager(
  studio.scene,
  studio.camera,
  studio.renderer.domElement,
  state,
  {
    onPartDetached: (partData) => {
      if (partData && partData.id && !cutOrder.includes(partData.id)) {
        cutOrder.push(partData.id);
      }
      updateCounters(currentKit);
      renderRunnerSelector(currentKit);
      renderBottomTray(currentKit);
      showToast(`Peça cortada: ${partData.name}`);
    }
  }
);

const paintManager = new PaintManager(
  studio.scene,
  studio.camera,
  studio.renderer.domElement,
  studio.controls,
  state,
  modelGroup,
  {
    onHistoryChange: ({ canUndo, canRedo }) => {
      if (btnUndo) btnUndo.disabled = !canUndo;
      if (btnRedo) btnRedo.disabled = !canRedo;
    },
    onAirbrush: (mesh, finish) => {
      const name = mesh.userData?.subpartName || 'Subparte';
      showToast(`${name} pintada (${finish.label})`);
    }
  }
);

const inspectionManager = new InspectionManager(
  studio.scene,
  studio.camera,
  studio.renderer.domElement,
  studio.controls,
  state,
  modelGroup,
  {
    onChange: renderInspectionLampsUi
  }
);

const domElement = studio?.renderer?.domElement;
if (domElement) {
  domElement.addEventListener('pointerdown', (e) => {
    if (state.viewMode !== 'workbench') return;
    if (state.currentStep !== 'assemble' && state.currentStep !== 'pre_assembly') return;
    if (!guideGroup.visible || guideGroup.children.length === 0) return;
    guideDownPos = { x: e.clientX, y: e.clientY };
  });

  domElement.addEventListener('pointerup', (e) => {
    if (!guideDownPos) return;
    const dx = e.clientX - guideDownPos.x;
    const dy = e.clientY - guideDownPos.y;
    guideDownPos = null;
    if (Math.hypot(dx, dy) > 8) return;

    if (state.viewMode !== 'workbench') return;
    if (state.currentStep !== 'assemble' && state.currentStep !== 'pre_assembly') return;
    if (!guideGroup.visible || guideGroup.children.length === 0) return;

    const rect = domElement.getBoundingClientRect();
    pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(pointerNdc, studio.camera);
    const hits = raycaster.intersectObjects(guideGroup.children, true);
    if (hits.length > 0) {
      const guidePartId = hits[0].object?.userData?.guidePartId || state.pendingGuidePartId;
      const partData = getAllParts(currentKit).find((p) => p.id === guidePartId);
      if (partData) {
        finalizePartMount(partData);
      }
    }
  });
}

renderLibraryRows();
showLibrary();

if (btnBackLibrary) {
  btnBackLibrary.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    showLibrary();
  });
}

if (btnToggleHud) {
  btnToggleHud.addEventListener('click', () => {
    setHudMinimized(!state.hudMinimized);
  });
}

if (toggleTrayBtn) {
  toggleTrayBtn.addEventListener('click', () => {
    setTrayExpanded(!isTrayExpanded);
  });
}

if (btnToolBrush) {
  btnToolBrush.addEventListener('click', () => {
    setPaintTool('brush');
  });

  const startHold = () => {
    clearTimeout(brushHoldTimer);
    brushHoldTimer = setTimeout(() => {
      setPaintTool('brush');
      if (brushPopover) brushPopover.classList.remove('hidden');
    }, 380);
  };

  const cancelHold = () => {
    clearTimeout(brushHoldTimer);
  };

  btnToolBrush.addEventListener('pointerdown', startHold);
  btnToolBrush.addEventListener('pointerup', cancelHold);
  btnToolBrush.addEventListener('pointerleave', cancelHold);
  btnToolBrush.addEventListener('pointercancel', cancelHold);
}

if (btnToolAirbrush) {
  btnToolAirbrush.addEventListener('click', () => {
    setPaintTool('airbrush');
  });
}

if (btnUndo) {
  btnUndo.addEventListener('click', () => {
    if (paintManager && paintManager.undo()) showToast('Pintura desfeita');
  });
}

if (btnRedo) {
  btnRedo.addEventListener('click', () => {
    if (paintManager && paintManager.redo()) showToast('Pintura refeita');
  });
}

finishButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    setPaintFinish(btn.dataset.finish);
  });
});

shapeButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    state.brushShape = btn.dataset.shape;
    shapeButtons.forEach((b) => b.classList.toggle('active', b === btn));
    updateBrushPreview();
  });
});

if (brushSizeSlider) {
  brushSizeSlider.addEventListener('input', () => {
    state.brushSize = Number(brushSizeSlider.value);
    updateBrushPreview();
  });
}

if (paintPanel && brushPopover) {
  document.addEventListener('pointerdown', (e) => {
    if (brushPopover.classList.contains('hidden')) return;
    if (!brushPopover.contains(e.target) && e.target !== btnToolBrush) {
      brushPopover.classList.add('hidden');
    }
  });
}

if (btnAddLamp) {
  btnAddLamp.addEventListener('click', () => {
    if (!inspectionManager || typeof inspectionManager.addLamp !== 'function') return;
    const res = inspectionManager.addLamp();
    if (!res.ok) {
      showToast(res.reason);
      return;
    }
    showToast(`${res.lamp.label} criada`);
  });
}

if (btnClearLamps) {
  btnClearLamps.addEventListener('click', () => {
    if (!inspectionManager || typeof inspectionManager.clearLamps !== 'function') return;
    inspectionManager.clearLamps();
    showToast('Lâmpadas removidas');
  });
}

if (btnToggleNaturalLight) {
  btnToggleNaturalLight.addEventListener('click', () => {
    state.naturalLightEnabled = !state.naturalLightEnabled;
    if (studio && typeof studio.setNaturalLightEnabled === 'function') {
      studio.setNaturalLightEnabled(state.naturalLightEnabled);
    }
    syncInspectionButtons();
    showToast(state.naturalLightEnabled ? 'Luz natural restaurada' : 'Luz natural cortada');
  });
}

if (btnToggleTurntable) {
  btnToggleTurntable.addEventListener('click', () => {
    state.turntableSpinning = !state.turntableSpinning;
    syncInspectionButtons();
    showToast(state.turntableSpinning ? 'Girando na base' : 'Giro da base pausado');
  });
}

nudgeButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    if (!inspectionManager || typeof inspectionManager.moveSelectedLampBy !== 'function') return;
    const [dx, dy, dz] = (btn.dataset.move || '0,0,0').split(',').map(Number);
    inspectionManager.moveSelectedLampBy(dx || 0, dy || 0, dz || 0);
  });
});

if (btnHideUi) {
  btnHideUi.addEventListener('click', () => {
    setUiHidden(true);
  });
}

let lastTapTime = 0;
document.addEventListener('dblclick', () => {
  if (state.uiHidden) {
    setUiHidden(false);
  }
});

document.addEventListener('pointerup', (e) => {
  if (!state.uiHidden || e.pointerType === 'mouse') return;
  const now = performance.now();
  if (now - lastTapTime < 340) {
    setUiHidden(false);
    lastTapTime = 0;
  } else {
    lastTapTime = now;
  }
});

if (resetCamBtn) {
  resetCamBtn.addEventListener('click', () => {
    if (studio && typeof studio.resetCamera === 'function') {
      studio.resetCamera();
    }
    showToast('Câmera centralizada');
  });
}

let lastTime = performance.now();

function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  if (state.viewMode === 'workbench') {
    if (studio && typeof studio.update === 'function') studio.update();
    if (runnerManager && typeof runnerManager.update === 'function') runnerManager.update(dt);
    if (inspectionManager && typeof inspectionManager.update === 'function') inspectionManager.update(dt);
    if (studio && studio.renderer && studio.scene && studio.camera) {
      studio.renderer.render(studio.scene, studio.camera);
    }
  }
}

requestAnimationFrame(loop);
