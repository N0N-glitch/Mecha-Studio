import { state } from './state.js';
import { createStudio } from './studio.js';
import { KIT_RX01 } from './kits/kit-rx01.js';
import { RunnerManager } from './runners.js';
import { AssemblyManager } from './assembly.js';
import { PaintingManager, PAINT_COLORS, PAINT_FINISHES } from './painting.js';
import { ShowcaseManager } from './showcase.js';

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
const allParts = KIT_RX01.runners.flatMap((r) => r.parts);
totalCountEl.textContent = String(allParts.length);
totalAssembledCountEl.textContent = String(allParts.length);

function frameModelForMobile() {
  const isMobile = window.innerWidth <= 768;
  studio.controls.target.set(0, isMobile ? 1.65 : 1.55, 0);
  studio.camera.position.set(0, isMobile ? 2.2 : 2.0, isMobile ? 7.2 : 6.0);
  studio.controls.update();
}

function renderTray() {
  trayList.innerHTML = '';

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
    if (isAssembled) {
      li.classList.add('assembled');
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

const runnerManager = new RunnerManager(
  studio.scene,
  studio.camera,
  studio.renderer.domElement,
  state,
  {
    onPartDetached: (partData) => {
      cutCountEl.textContent = String(state.detachedParts.size);
      renderTray();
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

runnerManager.loadKit(KIT_RX01);
assemblyManager.loadKit(KIT_RX01);
paintingManager.loadKit(KIT_RX01);
showcaseManager.loadKit(KIT_RX01);
renderTray();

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
    traySubtitle.textContent = 'Peças destacadas da cartela A';
    controlsHint.textContent =
      'Clique nos pinos para cortar • Arraste para orbitar • Scroll para zoom • Shift + Arraste para mover';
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
      'Selecione na bandeja → clique na guia azul para encaixar • Arraste para orbitar • Scroll para zoom';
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
