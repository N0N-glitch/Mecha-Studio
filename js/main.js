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
const btnBackLibrary = document.getElementById('btn-back-library');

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

let currentKit = { ...KIT_RX01, code: 'RX-01', line: 'RX', pieceCount: 2, hasPrep: false };
const cutOrder = [];
let isTrayExpanded = false;
let brushHoldTimer = null;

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
  return (kit.runners || []).flatMap((r) => r.parts || []);
}

function getKitTotalPieces(kit) {
  const runnerPartsCount = getAllParts(kit).length;
  if (runnerPartsCount > 0) return runnerPartsCount;
  return Number.isFinite(kit.pieceCount) && kit.pieceCount > 0 ? kit.pieceCount : 2;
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
  const baseMat = new THREE.MeshStandardMaterial({
    color: partData.color || '#94a3b8',
    roughness: partData.roughness ?? 0.4,
    metalness: partData.metalness ?? 0.1
  });

  if (partData.geometryType === 'chestPlate') {
    const main = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.34, 1.3), baseMat);
    main.castShadow = true;
    main.receiveShadow = true;
    main.userData.subpartName = 'Base do Peitoral';
    group.add(main);

    const accentMat = new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      roughness: 0.35,
      metalness: 0.1
    });
    const hatch = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.14, 0.65), accentMat);
    hatch.position.set(0, 0.21, 0.08);
    hatch.castShadow = true;
    hatch.userData.subpartName = 'Escotilha Central';
    group.add(hatch);

    const ventMatL = new THREE.MeshStandardMaterial({
      color: '#facc15',
      roughness: 0.4,
      metalness: 0.15
    });
    const ventL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.42), ventMatL);
    ventL.position.set(-0.48, 0.18, -0.18);
    ventL.castShadow = true;
    ventL.userData.subpartName = 'Abertura Esquerda';
    group.add(ventL);

    const ventMatR = new THREE.MeshStandardMaterial({
      color: '#facc15',
      roughness: 0.4,
      metalness: 0.15
    });
    const ventR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.42), ventMatR);
    ventR.position.set(0.48, 0.18, -0.18);
    ventR.castShadow = true;
    ventR.userData.subpartName = 'Abertura Direita';
    group.add(ventR);
  } else {
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.24, 0.95), baseMat);
    base.castShadow = true;
    base.receiveShadow = true;
    base.userData.subpartName = 'Base da Viseira';
    group.add(base);

    const crestMat = new THREE.MeshStandardMaterial({
      color: '#ef4444',
      roughness: 0.35,
      metalness: 0.1
    });
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.55), crestMat);
    crest.position.set(0, 0.18, 0);
    crest.castShadow = true;
    crest.userData.subpartName = 'Crista da Cabeça';
    group.add(crest);
  }

  return group;
}

function clearMountedModel() {
  while (modelGroup.children.length > 0) {
    modelGroup.remove(modelGroup.children[0]);
  }
  modelGroup.rotation.set(0, 0, 0);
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

function ensureAssembledModel(kit) {
  if (modelGroup.children.length > 0) return;
  getAllParts(kit).forEach((part) => addPartToModel(part));
}

function canMountPart(part, unmountedParts) {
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
  if (category !== 'leg' && hasRemainingLeg) return 'Monte as pernas primeiro';
  const hasRemainingTorso = unmountedParts.some((p) => classifyPart(p) === 'torso');
  if (category === 'other' && hasRemainingTorso) return 'Monte o tronco antes das demais';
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
    const rankDiff = priorityRank[classifyPart(a)] - priorityRank[classifyPart(b)];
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
  const totalPieces = getKitTotalPieces(kit);
  if (cutCountEl) cutCountEl.textContent = String(state.detachedParts.size);
  if (totalCountEl) totalCountEl.textContent = String(totalPieces);
  if (assembledCountEl) assembledCountEl.textContent = String(state.assembledParts.size);
  if (totalAssembledCountEl) totalAssembledCountEl.textContent = String(totalPieces);
}

function getStepsForKit(kit) {
  const rawSteps = [
    { key: 'cut', labelBase: 'Corte', requiresPrep: false },
    { key: 'pre_assembly', labelBase: 'Pré-montagem', requiresPrep: true },
    { key: 'assemble', labelBase: 'Montagem', requiresPrep: false },
    { key: 'paint', labelBase: 'Pintura', requiresPrep: false },
    { key: 'inspect', labelBase: 'Inspeção', requiresPrep: false }
  ];

  const hasPrep = Boolean(kit && kit.hasPrep);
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
  if (!steps.some((s) => s.key === state.currentStep)) {
    state.currentStep = steps[0].key;
  }

  steps.forEach((step) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'step-btn' + (state.currentStep === step.key ? ' active' : '');
    btn.dataset.step = step.key;
    btn.textContent = step.label;
    btn.addEventListener('click', () => {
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
          ? 'Corte peças na etapa de Corte para avançar.'
          : 'Todas as peças cortadas já foram montadas!';
      bottomTrayEmpty.classList.remove('hidden');
      return;
    }

    bottomTrayEmpty.classList.add('hidden');
    mountable.forEach((part) => {
      const allowed = canMountPart(part, mountable);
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
  const validSteps = getStepsForKit(currentKit).map((s) => s.key);
  const nextStep = validSteps.includes(stepKey) ? stepKey : validSteps[0];

  state.currentStep = nextStep;
  renderStepBar(currentKit);

  const isCut = nextStep === 'cut';
  const isPaint = nextStep === 'paint';
  const isInspect = nextStep === 'inspect';

  if (runnerManager && runnerManager.runnerGroup) {
    runnerManager.runnerGroup.visible = isCut;
  }
  modelGroup.visible = !isCut;

  if (isPaint || isInspect) {
    ensureAssembledModel(currentKit);
  }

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

function updateHudKitHeader(kit) {
  const firstRunnerLabel = kit.runners?.[0]?.label || 'A';
  const totalPieces = getKitTotalPieces(kit);
  if (hudKitBadgeEl) hudKitBadgeEl.textContent = kit.code || kit.id.toUpperCase();
  if (hudKitTitleEl) hudKitTitleEl.textContent = kit.name;
  if (hudKitSubEl) {
    hudKitSubEl.textContent = `Linha ${kit.line || 'RX'} • ${totalPieces} peças • Cartela ${firstRunnerLabel}`;
  }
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
  const kit = findKitById(kitId);
  currentKit = kit;
  state.activeKitId = kit.id;
  state.viewMode = 'workbench';

  resetKitSessionState(kit.hasPrep);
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

  updateHudKitHeader(kit);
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

    const prepPill = document.createElement('span');
    prepPill.className = 'line-prep-pill';
    prepPill.textContent = line.hasPrep ? 'Com pré-montagem' : 'Sem pré-montagem';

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

renderLibraryRows();
showLibrary();

if (btnBackLibrary) {
  btnBackLibrary.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    showLibrary();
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
