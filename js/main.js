import { state } from './state.js';
import { createStudio } from './studio.js';
import { KIT_RX01 } from './kits/kit-rx01.js';
import { RunnerManager } from './runners.js';

const container = document.getElementById('canvas-container');
const trayList = document.getElementById('parts-tray');
const cutCountEl = document.getElementById('cut-count');
const totalCountEl = document.getElementById('total-count');
const resetCamBtn = document.getElementById('btn-reset-camera');
const toastEl = document.getElementById('toast');

let toastTimer = null;
function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.add('hidden');
  }, 2400);
}

// Inicializa estúdio 3D
const studio = createStudio(container);

// Atualiza total de peças da cartela inicial
const totalParts = KIT_RX01.runners[0].parts.length;
totalCountEl.textContent = String(totalParts);

function addPartToTray(partData) {
  const emptyMsg = trayList.querySelector('.empty-msg');
  if (emptyMsg) emptyMsg.remove();

  const li = document.createElement('li');
  li.className = 'tray-item';
  li.innerHTML = `
    <div class="tray-item-info">
      <span class="color-swatch" style="background:${partData.color}"></span>
      <span class="tray-item-name">${partData.name}</span>
    </div>
    <span class="tray-item-status">CORTADA</span>
  `;
  trayList.appendChild(li);

  cutCountEl.textContent = String(state.detachedParts.size);
  showToast(`✓ ${partData.name} destacada e enviada para a bandeja!`);
}

// Inicializa módulo de cartelas e corte
const runnerManager = new RunnerManager(
  studio.scene,
  studio.camera,
  studio.renderer.domElement,
  state,
  {
    onPartDetached: addPartToTray
  }
);

runnerManager.loadKit(KIT_RX01);

// Botão de resetar câmera
resetCamBtn.addEventListener('click', () => {
  studio.resetCamera();
});

// Loop principal
let lastTime = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  studio.update();
  runnerManager.update(dt);
  studio.renderer.render(studio.scene, studio.camera);
}

requestAnimationFrame(animate);
