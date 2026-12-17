import { state } from './state.js';
import { createStudio } from './studio.js';
import { KIT_RX01 } from './kits/kit-rx01.js';
import { RunnerManager } from './runners.js';
import { AssemblyManager } from './assembly.js';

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

let toastTimer = null;
function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.add('hidden');
  }, 2800);
}

const studio = createStudio(container);
const allParts = KIT_RX01.runners.flatMap((r) => r.parts);
totalCountEl.textContent = String(allParts.length);
totalAssembledCountEl.textContent = String(allParts.length);

function renderTray() {
  trayList.innerHTML = '';

  const detachedList = allParts.filter((p) => state.detachedParts.has(p.id));
  if (detachedList.length === 0) {
    const li = document.createElement('li');
    li.className = 'empty-msg';
    li.textContent =
      state.currentStep === 'cut'
        ? 'Clique nos pinos laranja para cortar com o alicate.'
        : 'Nenhuma peça cortada ainda. Volte para "1. Cartelas / Corte" e destaque peças.';
    trayList.appendChild(li);
    return;
  }

  detachedList.forEach((partData) => {
    const isAssembled = state.assembledParts.has(partData.id);
    const isSelected = state.selectedPartId === partData.id;

    const li = document.createElement('li');
    li.className = 'tray-item';
    if (state.currentStep === 'assemble' && !isAssembled) {
      li.classList.add('selectable');
    }
    if (isSelected) {
      li.classList.add('selected');
    }
    if (isAssembled) {
      li.classList.add('assembled');
    }

    const badgeText = isAssembled ? 'MONTADA' : 'CORTADA';
    const badgeClass = isAssembled
      ? 'tray-item-status assembled-badge'
      : 'tray-item-status';

    li.innerHTML = `
      <div class="tray-item-info">
        <span class="color-swatch" style="background:${partData.color}"></span>
        <span class="tray-item-name">${partData.name}</span>
      </div>
      <span class="${badgeClass}">${badgeText}</span>
    `;

    li.addEventListener('click', () => {
      if (state.currentStep !== 'assemble') {
        showToast('Mude para "2. Montagem" na barra superior para selecionar e encaixar.');
        return;
      }
      assemblyManager.selectPart(partData.id);
      renderTray();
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
      showToast(`⚙ ${partData.name} encaixada com firmeza (Snap-fit)!`);
    }
  }
);

runnerManager.loadKit(KIT_RX01);
assemblyManager.loadKit(KIT_RX01);
renderTray();

function setStep(step) {
  state.currentStep = step;

  stepButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.step === step);
  });

  if (step === 'cut') {
    state.activeTool = 'nipper';
    runnerManager.runnerGroup.visible = true;
    assemblyManager.setActive(false);
    toolDot.classList.remove('assemble-mode');
    activeToolLabel.textContent = 'Alicate de Precisão';
    traySubtitle.textContent = 'Peças destacadas da cartela A';
    controlsHint.textContent =
      'Clique nos pinos para cortar • Arraste (Esq/Dir) para orbitar • Scroll para zoom • Shift + Arraste para mover';
  } else if (step === 'assemble') {
    state.activeTool = 'snapfit';
    runnerManager.runnerGroup.visible = false;
    assemblyManager.setActive(true);
    toolDot.classList.add('assemble-mode');
    activeToolLabel.textContent = 'Encaixe Snap-Fit';
    traySubtitle.textContent = 'Clique numa peça cortada para ver o guia';
    controlsHint.textContent =
      'Selecione na bandeja → clique na guia azul para encaixar • Arraste para orbitar • Scroll para zoom';
  }

  renderTray();
}

stepButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    if (btn.disabled) return;
    setStep(btn.dataset.step);
  });
});

resetCamBtn.addEventListener('click', () => {
  studio.resetCamera();
});

let lastTime = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  studio.update();
  runnerManager.update(dt);
  assemblyManager.update(dt);
  studio.renderer.render(studio.scene, studio.camera);
}

requestAnimationFrame(animate);
