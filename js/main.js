import { state, resetState } from './state.js';
import { createStudio } from './studio.js';
import { RunnerManager } from './runners.js';
import { KIT_RX01 } from './kits/kit-rx01.js';

const BASE_STEPS = [
  { key: 'corte', baseLabel: 'Corte', requiresPrep: false },
  { key: 'pre_montagem', baseLabel: 'Pré-montagem', requiresPrep: true },
  { key: 'montagem', baseLabel: 'Montagem', requiresPrep: false },
  { key: 'pintura', baseLabel: 'Pintura', requiresPrep: false },
  { key: 'inspecao', baseLabel: 'Inspeção', requiresPrep: false }
];

const container = document.getElementById('canvas-container');
const stepBarEl = document.getElementById('step-bar');
const cutCountEl = document.getElementById('cut-count');
const totalCountEl = document.getElementById('total-count');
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

function updateCounters(kit) {
  const allParts = getAllParts(kit);
  const detachedCount = allParts.filter((p) => state.detachedParts.has(p.id)).length;
  if (cutCountEl) cutCountEl.textContent = String(detachedCount);
  if (totalCountEl) totalCountEl.textContent = String(allParts.length);
}

function getVisibleSteps(kit) {
  const hasPrep = Boolean(kit && kit.hasPrep);
  const filtered = BASE_STEPS.filter((st) => !st.requiresPrep || hasPrep);
  return filtered.map((st, index) => ({
    ...st,
    number: index + 1,
    label: `${index + 1}. ${st.baseLabel}`
  }));
}

function setUiStep(stepKey, kit) {
  const visibleSteps = getVisibleSteps(kit);
  const matched = visibleSteps.find((s) => s.key === stepKey) || visibleSteps[0];
  if (!matched) return;

  state.currentStep = matched.key;

  if (stepBarEl) {
    stepBarEl.querySelectorAll('.step-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.step === matched.key);
    });
  }
}

function renderStepBar(kit) {
  if (!stepBarEl) return;
  stepBarEl.innerHTML = '';

  const visibleSteps = getVisibleSteps(kit);
  const currentExists = visibleSteps.some((s) => s.key === state.currentStep);
  if (!currentExists && visibleSteps.length > 0) {
    state.currentStep = visibleSteps[0].key;
  }

  visibleSteps.forEach((step) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'step-btn' + (state.currentStep === step.key ? ' active' : '');
    btn.dataset.step = step.key;
    btn.textContent = step.label;
    btn.addEventListener('click', () => {
      setUiStep(step.key, kit);
      showToast(`Etapa: ${step.label}`);
    });
    stepBarEl.appendChild(btn);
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
      updateCounters(KIT_RX01);
      showToast(`Peça destacada: ${partData.name}`);
    }
  }
);

runnerManager.loadKit(KIT_RX01);
updateCounters(KIT_RX01);
renderStepBar(KIT_RX01);
setUiStep('corte', KIT_RX01);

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
