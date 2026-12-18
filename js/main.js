import * as THREE from 'three';
import { state, resetState } from './state.js';
import { createStudio } from './studio.js';
import { RunnerManager } from './runners.js';
import { KIT_RX01 } from './kits/kit-rx01.js';

const STEP_META = {
  montar: {
    label: '1. Montar',
    tag: 'PRÉ-MONTAGEM',
    title: '1. Montar (Pré-montagem)',
    desc: 'Etapa estrutural de pré-montagem na interface (não aplicável ao RX-01 nesta base).'
  },
  cortar: {
    label: '2. Cortar',
    tag: 'CARTELAS / PINOS',
    title: '2. Cortar',
    desc: 'Destaque as peças da cartela clicando ou tocando nos pinos laranja.'
  },
  encaixar: {
    label: '3. Encaixar',
    tag: 'ESTRUTURA UI',
    title: '3. Encaixar (Montagem)',
    desc: 'Visualização de estado da etapa de encaixe das peças (placeholder de UI).'
  },
  pintar: {
    label: '4. Pintar',
    tag: 'ESTRUTURA UI',
    title: '4. Pintar',
    desc: 'Visualização de estado da etapa de pintura (placeholder de UI).'
  },
  inspecao: {
    label: '5. Inspeção',
    tag: 'ESTRUTURA UI',
    title: '5. Inspeção',
    desc: 'Visualização de estado da etapa de inspeção (placeholder de UI).'
  }
};

const container = document.getElementById('canvas-container');
const cutCountEl = document.getElementById('cut-count');
const totalCountEl = document.getElementById('total-count');
const partsTrayEl = document.getElementById('parts-tray');
const trayPanelEl = document.getElementById('tray-panel');
const stagePlaceholderEl = document.getElementById('stage-placeholder');
const stageTagEl = document.getElementById('stage-placeholder-tag');
const stageTitleEl = document.getElementById('stage-placeholder-title');
const stageDescEl = document.getElementById('stage-placeholder-desc');
const toolLabelEl = document.getElementById('tool-label');
const stepButtons = Array.from(document.querySelectorAll('.step-btn'));
const orbitCamBtn = document.getElementById('btn-orbit-camera');
const resetCamBtn = document.getElementById('btn-reset-camera');
const toastEl = document.getElementById('toast');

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

function getAllParts(kit) {
  return (kit.runners || []).flatMap((r) => r.parts || []);
}

function renderTray(kit) {
  if (!partsTrayEl) return;
  const allParts = getAllParts(kit);
  const detached = allParts.filter((p) => state.detachedParts.has(p.id));

  if (cutCountEl) cutCountEl.textContent = String(detached.length);
  if (totalCountEl) totalCountEl.textContent = String(allParts.length);

  partsTrayEl.innerHTML = '';

  if (detached.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'empty-msg';
    empty.textContent = 'Clique nos pinos laranja para cortar com o alicate.';
    partsTrayEl.appendChild(empty);
    return;
  }

  detached.forEach((part) => {
    const li = document.createElement('li');
    li.className = 'tray-item';

    const info = document.createElement('div');
    info.className = 'tray-item-info';

    const swatch = document.createElement('span');
    swatch.className = 'color-swatch';
    swatch.style.backgroundColor = part.color || '#94a3b8';

    const nameSpan = document.createElement('span');
    nameSpan.className = 'tray-item-name';
    nameSpan.textContent = part.name;

    const statusSpan = document.createElement('span');
    statusSpan.className = 'tray-item-status';
    statusSpan.textContent = 'SOLTA';

    info.append(swatch, nameSpan);
    li.append(info, statusSpan);
    partsTrayEl.appendChild(li);
  });
}

resetState();
const studio = createStudio(container);

const runnerManager = new RunnerManager(
  studio.scene,
  studio.camera,
  studio.renderer.domElement,
  state,
  {
    onPartDetached: (partData) => {
      renderTray(KIT_RX01);
      showToast(`Peça destacada: ${partData.name}`);
    }
  }
);

runnerManager.loadKit(KIT_RX01);
renderTray(KIT_RX01);

function setUiStep(stepKey) {
  const meta = STEP_META[stepKey] || STEP_META.cortar;
  state.currentStep = stepKey;

  stepButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.step === stepKey);
  });

  if (toolLabelEl) {
    toolLabelEl.innerHTML = `Etapa ativa: <strong>${meta.label}</strong>`;
  }

  const isCutStep = stepKey === 'cortar';
  runnerManager.runnerGroup.visible = isCutStep;

  if (trayPanelEl) {
    trayPanelEl.classList.toggle('hidden', !isCutStep);
  }

  if (stagePlaceholderEl) {
    stagePlaceholderEl.classList.toggle('hidden', isCutStep);
    if (!isCutStep) {
      if (stageTagEl) stageTagEl.textContent = meta.tag;
      if (stageTitleEl) stageTitleEl.textContent = meta.title;
      if (stageDescEl) stageDescEl.textContent = meta.desc;
    }
  }
}

stepButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const step = btn.dataset.step;
    setUiStep(step);
    const meta = STEP_META[step];
    if (meta) {
      showToast(`UI em ${meta.label}`);
    }
  });
});

if (orbitCamBtn) {
  orbitCamBtn.addEventListener('click', () => {
    const offset = studio.camera.position.clone().sub(studio.controls.target);
    const spherical = new THREE.Spherical().setFromVector3(offset);
    spherical.theta += Math.PI / 6;
    offset.setFromSpherical(spherical);
    studio.camera.position.copy(studio.controls.target).add(offset);
    studio.controls.update();
    showToast('Câmera rotacionada');
  });
}

if (resetCamBtn) {
  resetCamBtn.addEventListener('click', () => {
    studio.resetCamera();
    showToast('Câmera centralizada');
  });
}

setUiStep('cortar');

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
