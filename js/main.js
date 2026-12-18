import { state, resetState } from './state.js';
import { createStudio } from './studio.js';
import { RunnerManager } from './runners.js';
import { KIT_RX01 } from './kits/kit-rx01.js';

const container = document.getElementById('canvas-container');
const cutCountEl = document.getElementById('cut-count');
const totalCountEl = document.getElementById('total-count');
const partsTrayEl = document.getElementById('parts-tray');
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
  }, 2400);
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
    empty.textContent = 'Clique nos pinos laranja/brancos para cortar com o alicate.';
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
