import * as THREE from 'three';
import { state, resetState } from './state.js';
import { createStudio } from './studio.js';
import { RunnerManager } from './runners.js';
import { PaintManager, PAINT_PALETTE, FINISH_PRESETS } from './painting.js';
import { InspectionManager, MAX_INSPECTION_LAMPS } from './inspection.js';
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
  paintManager.updateCursor();
}

function setPaintFinish(finish) {
  if (!FINISH_PRESETS[finish]) return;
  state.paintFinish = finish;
  finishButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.finish === finish);
  });
  renderPalette();
}

function renderInspectionLampsUi({ lamps, selectedLampId }) {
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
      inspectionManager.selectLamp(lamp.id);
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
  const allowed = ['cut', 'assemble', 'paint', 'inspect'];
  if (!allowed.includes(stepKey)) return;

  state.currentStep = stepKey;
  stepButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.step === stepKey);
  });

  const isCut = stepKey === 'cut';
  const isPaint = stepKey === 'paint';
  const isInspect = stepKey === 'inspect';

  runnerManager.runnerGroup.visible = isCut;
  modelGroup.visible = !isCut;

  if (isPaint || isInspect) {
    ensureAssembledModel(KIT_RX01);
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
    studio.setNaturalLightEnabled(true);
    syncInspectionButtons();
  }

  paintManager.setEnabled(isPaint);
  inspectionManager.setEnabled(isInspect);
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

runnerManager.loadKit(KIT_RX01);
updateCounters(KIT_RX01);
setTrayExpanded(false);
renderPalette();
updateBrushPreview();
setPaintTool('brush');
setPaintFinish('standard');
renderInspectionLampsUi({ lamps: [], selectedLampId: null });
syncInspectionButtons();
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
    const labels = {
      cut: '1. Corte',
      assemble: '2. Montagem',
      paint: '3. Pintura',
      inspect: '4. Inspeção'
    };
    showToast(`Etapa ${labels[step] || step}`);
  });
});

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
    if (paintManager.undo()) showToast('Pintura desfeita');
  });
}

if (btnRedo) {
  btnRedo.addEventListener('click', () => {
    if (paintManager.redo()) showToast('Pintura refeita');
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
    inspectionManager.clearLamps();
    showToast('Lâmpadas removidas');
  });
}

if (btnToggleNaturalLight) {
  btnToggleNaturalLight.addEventListener('click', () => {
    state.naturalLightEnabled = !state.naturalLightEnabled;
    studio.setNaturalLightEnabled(state.naturalLightEnabled);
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
  inspectionManager.update(dt);
  studio.renderer.render(studio.scene, studio.camera);
}

requestAnimationFrame(loop);
