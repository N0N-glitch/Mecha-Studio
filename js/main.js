import { state, resetState } from './state.js';
import { createStudio } from './studio.js';
import { KIT_RX01 } from './kits/kit-rx01.js';
import { KIT_MG02 } from './kits/kit-mg02.js';
import { RunnerManager } from './runners.js';
import { AssemblyManager } from './assembly.js';
import { PaintingManager, PAINT_COLORS, PAINT_FINISHES } from './painting.js';
import { ShowcaseManager } from './showcase.js';
import { PrepBagManager } from './prep-bag.js';

const KITS = [KIT_RX01, KIT_MG02];
let currentKit = KIT_RX01;

const libraryScreen = document.getElementById('library-screen');
const kitCatalogEl = document.getElementById('kit-catalog');
const openLibraryBtn = document.getElementById('btn-open-library');
const activeKitBadge = document.getElementById('active-kit-badge');
const activeKitTitle = document.getElementById('active-kit-title');

const hudTop = document.getElementById('hud-top');
const hudBottom = document.getElementById('hud-bottom');
const container = document.getElementById('canvas-container');
const trayList = document.getElementById('parts-tray');
const traySubtitle = document.getElementById('tray-subtitle');
const cutCountEl = document.getElementById('cut-count');
const totalCountEl = document.getElementById('total-count');
const assembledCountEl = document.getElementById('assembled-count');
const totalAssembledCountEl = document.getElementById('total-assembled-count');
const resetCamBtn = document.getElementById('btn-reset-camera');
const toastEl = document.getElementById('toast');
const stepButtons = document.querySelectorAll('.step-btn[data-step]');
const toolDot = document.getElementById('tool-dot');
const activeToolLabel = document.getElementById('active-tool-label');
const controlsHint = document.getElementById('controls-hint');

const bagListEl = document.getElementById('bag-list');
const paintPanel = document.getElementById('paint-panel');
const modeBrushBtn = document.getElementById('btn-mode-brush');
const modeAirbrushBtn = document.getElementById('btn-mode-airbrush');
const finishesContainer = document.getElementById('paint-finishes');
const swatchesContainer = document.getElementById('paint-swatches');
const undoPaintBtn = document.getElementById('btn-undo-paint');
const resetPaintBtn = document.getElementById('btn-reset-paint');

const autoTurnBtn = document.getElementById('btn-auto-turn');
const toggleHudBtn = document.getElementById('btn-toggle-hud');
const restoreHudBtn = document.getElementById('btn-restore-hud');

let toastTimer = null;
function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.add('hidden');
  }, 2600);
}

function notifyUiSync() {
  if (typeof window.__mechaSyncUi === 'function') {
    window.__mechaSyncUi();
  }
}

const studio = createStudio(container);

function frameModelForMobile() {
  const isMobile = window.innerWidth <= 768;
  studio.controls.target.set(0, isMobile ? 1.65 : 1.55, 0);
  studio.camera.position.set(0, isMobile ? 2.2 : 2.0, isMobile ? 7.2 : 6.0);
  studio.controls.update();
}

function getAllParts() {
  return currentKit.runners.flatMap((r) => r.parts);
}

function renderTray() {
  trayList.innerHTML = '';
  const allParts = getAllParts();

  const detachedList = allParts.filter((p) => state.detachedParts.has(p.id));
  if (detachedList.length === 0) {
    const li = document.createElement('li');
    li.className = 'empty-msg';
    li.textContent =
      state.currentStep === 'cut'
        ? 'Clique nos pinos laranja para cortar com o alicate.'
        : 'Nenhuma peça cortada ainda. Volte para "1. Corte" e destaque peças.';
    trayList.appendChild(li);
    return;
  }

  detachedList.forEach((partData) => {
    const isAssembled = state.assembledParts.has(partData.id);
    const isSelected = state.selectedPartId === partData.id;
    const isPainted = state.paintedParts.has(partData.id);

    const li = document.createElement('li');
    li.className = 'tray-item';
    if (
      (state.currentStep === 'assemble' && !isAssembled) ||
      (state.currentStep === 'paint' && isAssembled)
    ) {
      li.classList.add('selectable');
    }
    if (isSelected) {
      li.classList.add('selected');
    }

    let badgeText = 'CORTADA';
    let badgeClass = 'tray-item-status';
    if (state.currentStep === 'paint' && isPainted) {
      badgeText = 'PINTADA';
      badgeClass = 'tray-item-status painted-badge';
    } else if (isAssembled) {
      badgeText = 'MONTADA';
      badgeClass = 'tray-item-status assembled-badge';
    }

    const swatchColor = isPainted ? state.paintColor : partData.color;

    li.innerHTML = `
      <div class="tray-item-info">
        <span class="color-swatch" style="background:${swatchColor}"></span>
        <span class="tray-item-name">${partData.name}</span>
      </div>
      <span class="${badgeClass}">${badgeText}</span>
    `;

    li.addEventListener('click', () => {
      if (state.currentStep === 'assemble') {
        assemblyManager.selectPart(partData.id);
        renderTray();
      } else if (state.currentStep === 'paint') {
        if (!isAssembled) {
          showToast('Encaixe esta peça na Etapa 2 antes de pintar.');
          return;
        }
        paintingManager.paintWholePart(partData.id, true);
      } else {
        showToast('Use "2. Montagem" para encaixar ou "3. Pintura" para pintar.');
      }
    });

    trayList.appendChild(li);
  });
}

function drawTearCanvas(canvas, bag) {
  const ctx = canvas.getContext('2d');
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(10, Math.floor(rect.width));
  const h = Math.max(10, Math.floor(rect.height));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }

  ctx.clearRect(0, 0, w, h);

  // Linha guia tracejada no centro para rasgar
  ctx.save();
  ctx.strokeStyle = bag.isOpen ? 'rgba(94, 234, 212, 0.75)' : 'rgba(251, 146, 60, 0.65)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(14, h * 0.5);
  ctx.lineTo(w - 14, h * 0.5);
  ctx.stroke();
  ctx.restore();

  if (bag.isOpen) {
    ctx.save();
    ctx.strokeStyle = '#5eead4';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(10, h * 0.5);
    ctx.lineTo(w - 10, h * 0.5);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Desenha traços de rasgo com espessura e direção variáveis conforme o movimento
  for (let i = 1; i < bag.tearPoints.length; i++) {
    const p0 = bag.tearPoints[i - 1];
    const p1 = bag.tearPoints[i];
    ctx.save();
    ctx.strokeStyle = '#fb923c';
    ctx.lineCap = 'round';
    ctx.lineWidth = p1.width || 7;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();
    ctx.restore();
  }
}

function renderPrepBags() {
  bagListEl.innerHTML = '';
  const detachedBags = prepBagManager.getDetachedBags();

  if (detachedBags.length === 0) {
    const div = document.createElement('div');
    div.className = 'empty-msg';
    div.textContent = 'Corte peças na etapa "1. Corte" para gerar os saquinhos aqui.';
    bagListEl.appendChild(div);
    return;
  }

  detachedBags.forEach((bag) => {
    const card = document.createElement('div');
    card.className = 'bag-card' + (bag.isOpen ? ' opened' : '');

    const pct = Math.round((bag.progress || 0) * 100);
    card.innerHTML = `
      <div class="bag-top">
        <span>${bag.title}</span>
        <span class="bag-status">${bag.isOpen ? 'ABERTO' : `${pct}% RASGO`}</span>
      </div>
      <div class="bag-tear-zone">
        <canvas class="bag-tear-canvas"></canvas>
        <span class="bag-hint-label">${
          bag.isOpen ? '✓ Peças liberadas para montagem' : 'Arraste aqui para rasgar o saquinho'
        }</span>
      </div>
    `;

    const zone = card.querySelector('.bag-tear-zone');
    const canvas = card.querySelector('.bag-tear-canvas');
    requestAnimationFrame(() => drawTearCanvas(canvas, bag));

    const getLocalCoords = (e) => {
      const r = zone.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };

    zone.addEventListener('pointerdown', (e) => {
      if (bag.isOpen) return;
      e.stopPropagation();
      studio.controls.enabled = false;
      const pt = getLocalCoords(e);
      prepBagManager.startTear(bag.id, pt.x, pt.y);
      drawTearCanvas(canvas, bag);
    });

    zone.addEventListener('pointermove', (e) => {
      if (!prepBagManager.isDragging || prepBagManager.activeBagId !== bag.id) return;
      e.stopPropagation();
      const pt = getLocalCoords(e);
      prepBagManager.moveTear(bag.id, pt.x, pt.y);
      const statusEl = card.querySelector('.bag-status');
      if (statusEl && !bag.isOpen) {
        statusEl.textContent = `${Math.round(bag.progress * 100)}% RASGO`;
      }
      drawTearCanvas(canvas, bag);
    });

    const finishZoneTear = (e) => {
      if (prepBagManager.activeBagId === bag.id) {
        e.stopPropagation();
        prepBagManager.endTear();
        studio.controls.enabled = true;
      }
    };

    zone.addEventListener('pointerup', finishZoneTear);
    zone.addEventListener('pointercancel', finishZoneTear);

    bagListEl.appendChild(card);
  });
}

const prepBagManager = new PrepBagManager(state, {
  onBagOpened: (bag) => {
    renderPrepBags();
    showToast(`✂ Saquinho "${bag.title}" rasgado e aberto!`);
  }
});

const runnerManager = new RunnerManager(
  studio.scene,
  studio.camera,
  studio.renderer.domElement,
  state,
  {
    onPartDetached: (partData) => {
      cutCountEl.textContent = String(state.detachedParts.size);
      renderTray();
      if (state.currentStep === 'prep') renderPrepBags();
      notifyUiSync();
      showToast(`✓ ${partData.name} destacada e enviada para a bandeja!`);
    }
  }
);

const assemblyManager = new AssemblyManager(
  studio.scene,
  studio.camera,
  studio.renderer.domElement,
  state,
  {
    onNotify: showToast,
    onSelectionChange: () => {
      renderTray();
    },
    onPartAssembled: (partData) => {
      assembledCountEl.textContent = String(state.assembledParts.size);
      renderTray();
      notifyUiSync();
      showToast(`⚙ ${partData.name} encaixada com firmeza (Snap-fit)!`);
    }
  }
);

const paintingManager = new PaintingManager(
  studio.scene,
  studio.camera,
  studio.renderer.domElement,
  state,
  {
    onNotify: showToast,
    onOrbitLockChange: (locked) => {
      studio.controls.enabled = !locked;
    },
    onPaintApplied: (partData, detailDesc) => {
      renderTray();
      showToast(`🎨 ${partData.name} (${detailDesc})`);
    },
    onPaintChanged: (msg) => {
      renderTray();
      showToast(msg);
    }
  }
);

const showcaseManager = new ShowcaseManager(
  studio.scene,
  studio.camera,
  studio.renderer.domElement,
  state,
  paintingManager
);

function setCleanHud(clean) {
  document.body.classList.toggle('hud-clean', clean);
  if (restoreHudBtn) {
    restoreHudBtn.classList.toggle('hidden', !clean);
  }
}

autoTurnBtn.addEventListener('click', () => {
  const next = !showcaseManager.autoTurn;
  showcaseManager.setAutoTurn(next);
  autoTurnBtn.classList.toggle('active', next);
  showToast(next ? '⟳ Giro automático ativado.' : 'Giro automático pausado.');
});

toggleHudBtn.addEventListener('click', () => {
  setCleanHud(true);
});

restoreHudBtn.addEventListener('click', () => {
  setCleanHud(false);
});

function syncPaintToolLabel() {
  if (state.currentStep !== 'paint') return;
  if (state.activeTool === 'airbrush') {
    activeToolLabel.textContent = 'Aerógrafo (Peça Inteira)';
    controlsHint.textContent =
      'Toque numa peça montada para pintar a peça inteira • Arraste para orbitar';
  } else {
    activeToolLabel.textContent = 'Pincel (Detalhes)';
    controlsHint.textContent =
      'Toque ou arraste sobre a peça para pintar detalhes • Arraste fora para orbitar';
  }
}

function buildPaintControls() {
  finishesContainer.innerHTML = '';
  PAINT_FINISHES.forEach((fin) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'finish-btn' + (state.paintFinish === fin.id ? ' active' : '');
    btn.textContent = fin.label;
    btn.addEventListener('click', () => {
      state.paintFinish = fin.id;
      finishesContainer.querySelectorAll('.finish-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
    });
    finishesContainer.appendChild(btn);
  });

  swatchesContainer.innerHTML = '';
  PAINT_COLORS.forEach((col) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'swatch-btn' + (state.paintColor === col.hex ? ' active' : '');
    btn.style.backgroundColor = col.hex;
    btn.title = col.name;
    btn.setAttribute('aria-label', col.name);
    btn.addEventListener('click', () => {
      state.paintColor = col.hex;
      swatchesContainer.querySelectorAll('.swatch-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
    });
    swatchesContainer.appendChild(btn);
  });

  modeBrushBtn.addEventListener('click', () => {
    state.activeTool = 'brush';
    modeBrushBtn.classList.add('active');
    modeAirbrushBtn.classList.remove('active');
    syncPaintToolLabel();
  });

  modeAirbrushBtn.addEventListener('click', () => {
    state.activeTool = 'airbrush';
    modeAirbrushBtn.classList.add('active');
    modeBrushBtn.classList.remove('active');
    syncPaintToolLabel();
  });

  undoPaintBtn.addEventListener('click', () => {
    paintingManager.undoPaint();
  });

  resetPaintBtn.addEventListener('click', () => {
    paintingManager.resetAllPaint();
  });
}

buildPaintControls();

function setStep(step) {
  if ((step === 'paint' || step === 'pose') && state.assembledParts.size === 0) {
    showToast('Encaixe pelo menos 1 peça na Etapa 2 antes de avançar.');
    return;
  }

  state.currentStep = step;
  setCleanHud(false);

  stepButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.step === step);
  });

  toolDot.classList.remove('assemble-mode', 'paint-mode', 'inspect-mode');
  paintPanel.classList.add('hidden');
  studio.controls.enabled = true;

  if (step === 'cut') {
    state.activeTool = 'nipper';
    runnerManager.runnerGroup.visible = true;
    assemblyManager.setActive(false);
    paintingManager.setActive(false);
    showcaseManager.setActive(false);
    autoTurnBtn.classList.remove('active');
    activeToolLabel.textContent = 'Alicate de Precisão';
    traySubtitle.textContent = `Peças destacadas da cartela ${currentKit.runners[0].label}`;
    controlsHint.textContent =
      'Clique nos pinos laranja para cortar • Arraste para orbitar • Scroll para zoom';
  } else if (step === 'prep') {
    state.activeTool = 'bag-opener';
    runnerManager.runnerGroup.visible = false;
    assemblyManager.setActive(false);
    paintingManager.setActive(false);
    showcaseManager.setActive(false);
    autoTurnBtn.classList.remove('active');
    activeToolLabel.textContent = 'Pré-Montagem (Saquinhos)';
    traySubtitle.textContent = 'Peças organizadas por saquinho';
    controlsHint.textContent =
      'Arraste sobre os saquinhos para rasgar e abrir • Depois vá para 2. Montagem';
    renderPrepBags();
  } else if (step === 'assemble') {
    state.activeTool = 'snapfit';
    runnerManager.runnerGroup.visible = false;
    assemblyManager.setActive(true);
    paintingManager.setActive(false);
    showcaseManager.setActive(false);
    autoTurnBtn.classList.remove('active');
    toolDot.classList.add('assemble-mode');
    activeToolLabel.textContent = 'Encaixe Snap-Fit';
    traySubtitle.textContent = 'Clique numa peça cortada para ver o guia';
    controlsHint.textContent =
      'Selecione na bandeja → clique na guia azul para encaixar • Arraste para orbitar';
  } else if (step === 'paint') {
    state.activeTool = state.activeTool === 'airbrush' ? 'airbrush' : 'brush';
    runnerManager.runnerGroup.visible = false;
    assemblyManager.setActive(false);
    paintPanel.classList.remove('hidden');
    paintingManager.setActive(true);
    showcaseManager.setActive(false);
    autoTurnBtn.classList.remove('active');
    toolDot.classList.add('paint-mode');
    syncPaintToolLabel();
    traySubtitle.textContent = 'Peças montadas';
  } else if (step === 'pose') {
    state.activeTool = 'inspect';
    runnerManager.runnerGroup.visible = false;
    assemblyManager.setActive(false);
    paintingManager.setActive(false);
    showcaseManager.setActive(true);
    toolDot.classList.add('inspect-mode');
    activeToolLabel.textContent = 'Inspeção 3D';
    controlsHint.textContent =
      'Arraste para girar a câmera • Pinça/Scroll para zoom • Use ↺ Câmera para recentralizar';
    frameModelForMobile();
  }

  renderTray();
  notifyUiSync();
}

function loadKitIntoStudio(kit) {
  currentKit = kit;
  resetState();
  cutCountEl.textContent = '0';
  assembledCountEl.textContent = '0';
  const total = getAllParts().length;
  totalCountEl.textContent = String(total);
  totalAssembledCountEl.textContent = String(total);

  activeKitBadge.textContent = kit.id.toUpperCase();
  activeKitTitle.textContent = kit.name;

  runnerManager.loadKit(kit);
  assemblyManager.loadKit(kit);
  paintingManager.loadKit(kit);
  showcaseManager.loadKit(kit);
  prepBagManager.buildBagsFromKit(kit);

  libraryScreen.classList.add('hidden');
  hudTop.classList.remove('hidden');
  hudBottom.classList.remove('hidden');
  studio.resetCamera();
  setStep('cut');
}

function openLibrary() {
  setCleanHud(false);
  libraryScreen.classList.remove('hidden');
  hudTop.classList.add('hidden');
  hudBottom.classList.add('hidden');
  notifyUiSync();
}

function renderKitCatalog() {
  kitCatalogEl.innerHTML = '';
  KITS.forEach((kit) => {
    const partCount = kit.runners.reduce((acc, r) => acc + r.parts.length, 0);
    const card = document.createElement('article');
    card.className = 'kit-card';
    card.innerHTML = `
      <div>
        <span class="kit-tier-tag ${kit.tier === 'advanced' ? 'advanced' : ''}">${kit.badge}</span>
        <h3>${kit.name}</h3>
        <p>${kit.summary}</p>
        <div class="kit-meta">Cartela ${kit.runners[0].label} • ${partCount} peças</div>
      </div>
      <button type="button" class="kit-open-btn">Abrir Kit na Bancada</button>
    `;
    card.querySelector('.kit-open-btn').addEventListener('click', () => {
      loadKitIntoStudio(kit);
    });
    kitCatalogEl.appendChild(card);
  });
}

openLibraryBtn.addEventListener('click', openLibrary);

stepButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    if (btn.disabled) return;
    setStep(btn.dataset.step);
  });
});

resetCamBtn.addEventListener('click', () => {
  if (state.currentStep === 'pose') {
    frameModelForMobile();
  } else {
    studio.resetCamera();
  }
});

renderKitCatalog();
openLibrary();

let lastTime = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  studio.update();
  runnerManager.update(dt);
  assemblyManager.update(dt);
  showcaseManager.update(dt);
  studio.renderer.render(studio.scene, studio.camera);
}

requestAnimationFrame(animate);
