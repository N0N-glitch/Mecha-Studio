import * as THREE from 'three';
import { state, resetState } from './state.js';
import { createStudio } from './studio.js';
import { RunnerManager } from './runners.js';
import { KIT_RX01 } from './kits/kit-rx01.js';

const container = document.getElementById('canvas-container');
const cutCountEl = document.getElementById('cut-count');
const totalCountEl = document.getElementById('total-count');
const assembledCountEl = document.getElementById('assembled-count');
const totalAssembledCountEl = document.getElementById('total-assembled-count');
const stepButtons = Array.from(document.querySelectorAll('.step-btn:not([disabled])'));
const resetCamBtn = document.getElementById('btn-reset-camera');
const toastEl = document.getElementById('toast');

const bottomTrayPanel = document.getElementById('bottom-tray-panel');
const bottomTrayTitle = document.getElementById('bottom-tray-title');
const toggleTrayBtn = document.getElementById('btn-toggle-tray');
const bottomTrayEmpty = document.getElementById('bottom-tray-empty');
const bottomTrayList = document.getElementById('bottom-tray-list');

const cutOrder = [];
let isTrayExpanded = false;

const modelGroup = new THREE.Group();
modelGroup.name = 'AssembledModelGroup';
modelGroup.visible = false;

let toastTimeout = null;

function showToast(message) {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toastEl.classList.add('hidden');
  }, 2300);
}

function getAllParts(kit) {
  return (kit.runners || []).flatMap((r) => r.parts || []);
}

function classifyPart(part) {
  const raw = String(part.partCategory || part.category || part.partType || '').toLowerCase();
  if (raw.includes('leg') || raw.includes('perna')) return 'leg';
  if (raw.includes('torso') || raw.includes('chest') || raw.includes('tronco') || raw.includes('peitoral')) {
    return 'torso';
  }
  const text = `${part.id || ''} ${part.name || ''}`.toLowerCase();
  if (text.includes('perna') || text.includes('leg')) return 'leg';
  if (text.includes('tronco') || text.includes('peitoral') || text.includes('torso') || text.includes('chest')) {
    return 'torso';
  }
  return 'other';
}

function createMountedPartMesh(partData) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: partData.color || '#94a3b8',
    roughness: partData.roughness ?? 0.4,
    metalness: partData.metalness ?? 0.1
  });

  if (partData.geometryType === 'chestPlate') {
    const main = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.34, 1.3), mat);
    main.castShadow = true;
    main.receiveShadow = true;
    group.add(main);

    const accentMat = new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      roughness: 0.35,
      metalness: 0.1
    });
    const hatch = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.14, 0.65), accentMat);
    hatch.position.set(0, 0.21, 0.08);
    group.add(hatch);
  } else {
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.24, 0.95), mat);
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    const crestMat = new THREE.MeshStandardMaterial({
      color: '#ef4444',
      roughness: 0.35,
      metalness: 0.1
    });
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.55), crestMat);
    crest.position.set(0, 0.18, 0);
    group.add(crest);
  }

  return group;
}

function addPartToModel(partData) {
  if (!partData || modelGroup.getObjectByName(`mounted-${partData.id}`)) return;
  const mesh = createMountedPartMesh(partData);
  mesh.name = `mounted-${partData.id}`;
  const [mx, my, mz] = Array.isArray(partData.mountPos)
    ? partData.mountPos
    : [0, 1.35 + modelGroup.children.length * 0.45, 0.2];
  mesh.position.set(mx, my, mz);
  modelGroup.add(mesh);
}

function canMountPart(part, allParts, unmountedParts) {
  const category = classifyPart(part);
  if (category === 'leg') return true;

  const hasRemainingLeg = unmountedParts.some((p) => classifyPart(p) === 'leg');
  if (hasRemainingLeg) return false;

  if (category === 'torso') return true;

  const hasRemainingTorso = unmountedParts.some((p) => classifyPart(p) === 'torso');
  return !hasRemainingTorso;
}

function getMountLockReason(part, unmountedParts) {
  const category = classifyPart(part);
  const hasRemainingLeg = unmountedParts.some((p) => classifyPart(p) === 'leg');
  if (category !== 'leg' && hasRemainingLeg) {
    return 'Monte as pernas primeiro';
  }
  const hasRemainingTorso = unmountedParts.some((p) => classifyPart(p) === 'torso');
  if (category === 'other' && hasRemainingTorso) {
    return 'Monte o tronco antes das demais';
  }
  return 'Pronta para encaixar';
}

function getSortedMountableParts(allParts) {
  const cutIndexMap = new Map();
  cutOrder.forEach((id, idx) => cutIndexMap.set(id, idx));

  const remaining = allParts.filter(
    (p) => state.detachedParts.has(p.id) && !state.assembledParts.has(p.id)
  );

  const priorityRank = { leg: 0, torso: 1, other: 2 };

  return remaining.sort((a, b) => {
    const catA = classifyPart(a);
    const catB = classifyPart(b);
    const rankDiff = priorityRank[catA] - priorityRank[catB];
    if (rankDiff !== 0) return rankDiff;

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

function updateCounters(kit) {
  const allParts = getAllParts(kit);
  if (cutCountEl) cutCountEl.textContent = String(state.detachedParts.size);
  if (totalCountEl) totalCountEl.textContent = String(allParts.length);
  if (assembledCountEl) assembledCountEl.textContent = String(state.assembledParts.size);
  if (totalAssembledCountEl) totalAssembledCountEl.textContent = String(allParts.length);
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

  if (state.currentStep === 'assemble') {
    bottomTrayPanel.classList.remove('hidden');
    bottomTrayTitle.textContent = 'Peças para Montagem';

    const mountable = getSortedMountableParts(allParts);

    if (mountable.length === 0) {
      bottomTrayEmpty.textContent =
        state.detachedParts.size === 0
          ? 'Corte peças na etapa 1. Corte para montar.'
          : 'Todas as peças cortadas já foram montadas!';
      bottomTrayEmpty.classList.remove('hidden');
      return;
    }

    bottomTrayEmpty.classList.add('hidden');
    mountable.forEach((part) => {
      const allowed = canMountPart(part, allParts, mountable);
      const reason = getMountLockReason(part, mountable);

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
      hintEl.textContent = reason;

      textWrap.append(nameEl, hintEl);
      info.append(swatch, textWrap);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `tray-action-btn ${allowed ? 'mount-ready' : 'mount-locked'}`;
      btn.textContent = 'Montar';
      btn.disabled = !allowed;
      btn.addEventListener('click', () => {
        if (!allowed) {
          showToast(reason);
          return;
        }
        state.assembledParts.add(part.id);
        addPartToModel(part);
        updateCounters(kit);
        renderBottomTray(kit);
        showToast(`Peça montada: ${part.name}`);
      });

      li.append(info, btn);
      bottomTrayList.appendChild(li);
    });
    return;
  }

  bottomTrayPanel.classList.add('hidden');
}

function setStep(stepKey) {
  if (stepKey !== 'cut' && stepKey !== 'assemble') return;

  state.currentStep = stepKey;
  stepButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.step === stepKey);
  });

  const isCut = stepKey === 'cut';
  runnerManager.runnerGroup.visible = isCut;
  modelGroup.visible = !isCut;

  renderBottomTray(KIT_RX01);
}

resetState();
cutOrder.length = 0;
const studio = createStudio(container);
studio.scene.add(modelGroup);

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
      updateCounters(KIT_RX01);
      renderBottomTray(KIT_RX01);
      showToast(`Peça cortada: ${partData.name}`);
    }
  }
);

runnerManager.loadKit(KIT_RX01);
updateCounters(KIT_RX01);
setTrayExpanded(false);
setStep('cut');

if (toggleTrayBtn) {
  toggleTrayBtn.addEventListener('click', () => {
    setTrayExpanded(!isTrayExpanded);
  });
}

stepButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const step = btn.dataset.step;
    setStep(step);
    showToast(step === 'cut' ? 'Etapa 1. Corte' : 'Etapa 2. Montagem');
  });
});

if (resetCamBtn) {
  resetCamBtn.addEventListener('click', () => {
    studio.resetCamera();
    showToast('Câmera centralizada');
  });
}

let lastTime = performance.now();

function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  studio.update();
  runnerManager.update(dt);
  studio.renderer.render(studio.scene, studio.camera);
}

requestAnimationFrame(loop);
