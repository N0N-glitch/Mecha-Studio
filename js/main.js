import { state, resetState } from './state.js';
import { createStudio } from './studio.js';
import { KIT_RX01 } from './kits/kit-rx01.js';
import { KIT_MG02 } from './kits/kit-mg02.js';
import { KIT_HV01 } from './kits/kit-hv01.js';
import { RunnerManager } from './runners.js';
import { AssemblyManager } from './assembly.js';
import { PaintingManager, PAINT_COLORS, PAINT_FINISHES } from './painting.js';
import { ShowcaseManager } from './showcase.js';

const KIT_LINES = [
  {
    code: 'RX',
    name: 'Linha RX',
    level: 'Básico / Inicial',
    description: 'Entrada simples e direta, sem pré-montagem.',
    placeholderLabel: 'Em breve • Linha RX'
  },
  {
    code: 'MG',
    name: 'Linha MG',
    level: 'Básico → Intermediário',
    description: 'Múltiplas cartelas e pré-montagem por subpeças.',
    placeholderLabel: 'Em breve • Linha MG'
  },
  {
    code: 'MK',
    name: 'Linha MK (Mark)',
    level: 'Intermediário / Evolução de Protótipo',
    description: 'Evoluções experimentais com maior refinamento mecânico.',
    placeholderLabel: 'Em breve • Protótipos MK'
  },
  {
    code: 'HV',
    name: 'Linha HV (Heavy)',
    level: 'Avançado / Unidades Pesadas',
    description: 'Blindagem reforçada, módulos densos e alta presença.',
    placeholderLabel: 'Em breve • Pesados HV'
  },
  {
    code: 'SP',
    name: 'Linha SP (Special Ops)',
    level: 'Muito Avançado / Especializado',
    description: 'Configurações táticas especializadas e conjuntos extras.',
    placeholderLabel: 'Em breve • Special Ops SP'
  },
  {
    code: 'TITAN',
    name: 'Linha TITAN',
    level: 'Extremo / Topo de Linha',
    description: 'Máxima complexidade estrutural, submontagens e detalhes.',
    placeholderLabel: 'Em breve • Classe TITAN'
  }
];

const KITS = [
  { ...KIT_RX01, lineCode: 'RX', difficulty: 'Básico', hasBoxArt: false },
  { ...KIT_MG02, lineCode: 'MG', difficulty: 'Intermediário', hasBoxArt: false },
  { ...KIT_HV01, lineCode: 'HV', difficulty: 'Avançado', hasBoxArt: true }
];

let currentKit = KITS[0];
let isTopPanelCollapsed = false;

const libraryScreen = document.getElementById('library-screen');
const kitCatalogEl = document.getElementById('kit-catalog');
const openLibraryBtn = document.getElementById('btn-open-library');
const activeKitBadge = document.getElementById('active-kit-badge');
const activeKitTitle = document.getElementById('active-kit-title');

const hudTop = document.getElementById('hud-top');
const collapseTopBtn = document.getElementById('btn-collapse-top');
const collapsedTopBar = document.getElementById('collapsed-top-bar');
const expandTopBtn = document.getElementById('btn-expand-top');
const collapsedRunnerHost = document.getElementById('collapsed-runner-host');
const stepBarEl = document.getElementById('step-bar');
const runnerSelectorEl = document.getElementById('runner-selector');

const container = document.getElementById('canvas-container');
const trayPanel = document.getElementById('tray-panel');
const trayTitleEl = document.getElementById('tray-title');
const trayList = document.getElementById('parts-tray');
const traySubtitle = document.getElementById('tray-subtitle');
const cutCountEl = document.getElementById('cut-count');
const totalCountEl = document.getElementById('total-count');
const assembledCountEl = document.getElementById('assembled-count');
const totalAssembledCountEl = document.getElementById('total-assembled-count');
const resetCamBtn = document.getElementById('btn-reset-camera');
const toastEl = document.getElementById('toast');

const inspectPanel = document.getElementById('inspect-panel');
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

function positionFloatingRunnerSelector() {
  if (!runnerSelectorEl || runnerSelectorEl.classList.contains('hidden')) return;
  if (runnerSelectorEl.parentElement === collapsedRunnerHost) {
    runnerSelectorEl.style.top = '';
    return;
  }
  const hudRect = hudTop.getBoundingClientRect();
  const topOffset = Math.max(116, Math.round(hudRect.bottom + 8));
  runnerSelectorEl.style.top = `${topOffset}px`;
}

function syncTopCollapseState() {
  const isLibraryOpen = libraryScreen && !libraryScreen.classList.contains('hidden');
  const shouldCollapse = isTopPanelCollapsed && !isLibraryOpen;
  const showRunner = state.currentStep === 'cut' && currentKit.hasPrep && !isLibraryOpen;

  document.body.classList.toggle('top-collapsed', shouldCollapse);

  if (shouldCollapse) {
    collapsedTopBar.classList.remove('hidden');
    if (showRunner && runnerSelectorEl.parentElement !== collapsedRunnerHost) {
      collapsedRunnerHost.appendChild(runnerSelectorEl);
    }
  } else {
    collapsedTopBar.classList.add('hidden');
    if (runnerSelectorEl.parentElement !== document.body) {
      document.body.insertBefore(runnerSelectorEl, inspectPanel);
    }
  }

  runnerSelectorEl.classList.toggle('hidden', !showRunner);
  positionFloatingRunnerSelector();
}

function setTopPanelCollapsed(collapsed) {
  isTopPanelCollapsed = Boolean(collapsed);
  syncTopCollapseState();
}

collapseTopBtn.addEventListener('click', () => setTopPanelCollapsed(true));
expandTopBtn.addEventListener('click', () => setTopPanelCollapsed(false));

if (typeof ResizeObserver !== 'undefined') {
  const hudObserver = new ResizeObserver(() => {
    positionFloatingRunnerSelector();
  });
  hudObserver.observe(hudTop);
}
window.addEventListener('resize', positionFloatingRunnerSelector);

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

function getFinalTargetCount() {
  return currentKit.hasPrep ? (currentKit.subAssemblies || []).length : getAllParts().length;
}

function getStepsForCurrentKit() {
  if (currentKit.hasPrep) {
    return [
      { key: 'cut', label: '1. Corte' },
      { key: 'prep', label: '2. Pré-montagem' },
      { key: 'assemble', label: '3. Montagem' },
      { key: 'paint', label: '4. Pintura' },
      { key: 'pose', label: '5. Inspeção' }
    ];
  }
  return [
    { key: 'cut', label: '1. Corte' },
    { key: 'assemble', label: '2. Montagem' },
    { key: 'paint', label: '3. Pintura' },
    { key: 'pose', label: '4. Inspeção' }
  ];
}

function renderStepBar() {
  stepBarEl.innerHTML = '';
  getStepsForCurrentKit().forEach((st) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'step-btn' + (state.currentStep === st.key ? ' active' : '');
    btn.dataset.step = st.key;
    btn.textContent = st.label;
    btn.addEventListener('click', () => setStep(st.key));
    stepBarEl.appendChild(btn);
  });
}

function renderRunnerSelector() {
  runnerSelectorEl.innerHTML = '';
  if (state.currentStep !== 'cut' || !currentKit.hasPrep) {
    runnerSelectorEl.classList.add('hidden');
    return;
  }
  runnerSelectorEl.classList.remove('hidden');
  currentKit.runners.forEach((runner, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'runner-chip' + (state.activeRunnerIndex === idx ? ' active' : '');
    btn.textContent = `Cartela ${runner.label}`;
    btn.title = runner.title || runner.label;
    btn.addEventListener('click', () => {
      runnerManager.selectRunner(idx);
      renderRunnerSelector();
      syncTopCollapseState();
      showToast(`Cartela ${runner.label} aberta: ${runner.title || ''}`);
    });
    runnerSelectorEl.appendChild(btn);
  });
  positionFloatingRunnerSelector();
}

function renderContextPanel() {
  trayList.innerHTML = '';
  const allParts = getAllParts();

  if (state.currentStep === 'cut') {
    trayPanel.classList.remove('hidden');
    trayTitleEl.textContent = 'Peças Cortadas';
    const detached = allParts.filter((p) => state.detachedParts.has(p.id));
    traySubtitle.textContent = `${detached.length} de ${allParts.length} destacadas`;

    if (detached.length === 0) {
      const li = document.createElement('li');
      li.className = 'empty-msg';
      li.textContent = 'Clique nos pinos laranja para cortar com o alicate.';
      trayList.appendChild(li);
      return;
    }

    detached.forEach((part) => {
      const li = document.createElement('li');
      li.className = 'tray-item';
      li.innerHTML = `
        <div class="tray-item-info">
          <span class="color-swatch" style="background:${part.color}"></span>
          <span class="tray-item-name">${part.name}</span>
        </div>
        <span class="tray-item-status">CORTADA</span>
      `;
      trayList.appendChild(li);
    });
    return;
  }

  if (state.currentStep === 'prep' && currentKit.hasPrep) {
    trayPanel.classList.remove('hidden');
    trayTitleEl.textContent = '2. Pré-montagem (Subpeças)';
    traySubtitle.textContent = 'Escolha uma pecinha cortada e toque no guia azul';

    const detached = allParts.filter((p) => state.detachedParts.has(p.id));
    if (detached.length === 0) {
      const li = document.createElement('li');
      li.className = 'empty-msg';
      li.textContent = 'Corte pecinhas na etapa "1. Corte" para pré-montar.';
      trayList.appendChild(li);
      return;
    }

    detached.forEach((part) => {
      const isDone = state.preAssembledParts.has(part.id);
      const isSelected = state.selectedPartId === part.id;
      const li = document.createElement('li');
      li.className = 'tray-item' + (!isDone ? ' selectable' : '') + (isSelected ? ' selected' : '');
      li.innerHTML = `
        <div class="tray-item-info">
          <span class="color-swatch" style="background:${part.color}"></span>
          <span class="tray-item-name">${part.name}</span>
        </div>
        <span class="tray-item-status ${isDone ? 'assembled-badge' : ''}">${
          isDone ? 'PRONTO' : 'ENCAIXAR'
        }</span>
      `;
      li.addEventListener('click', () => {
        if (!isDone) {
          assemblyManager.selectPrepPart(part.id);
          renderContextPanel();
        }
      });
      trayList.appendChild(li);
    });
    return;
  }

  if (state.currentStep === 'assemble') {
    trayPanel.classList.remove('hidden');
    if (currentKit.hasPrep) {
      trayTitleEl.textContent = '3. Montagem Final';
      traySubtitle.textContent = 'Subconjuntos prontos para encaixar no robô';
      const subs = currentKit.subAssemblies || [];
      subs.forEach((sub) => {
        const isReady = state.completedSubAssemblies.has(sub.id);
        const isMounted = state.assembledParts.has(sub.id);
        const isSelected = state.selectedSubAssemblyId === sub.id;

        const li = document.createElement('li');
        li.className =
          'tray-item' +
          (isReady && !isMounted ? ' selectable' : '') +
          (isSelected ? ' selected' : '');

        let badge = 'PENDENTE';
        let badgeCls = 'tray-item-status';
        if (isMounted) {
          badge = 'MONTADO';
          badgeCls = 'tray-item-status assembled-badge';
        } else if (isReady) {
          badge = 'ENCAIXAR';
        }

        li.innerHTML = `
          <div class="tray-item-info">
            <span class="color-swatch" style="background:#38bdf8"></span>
            <span class="tray-item-name">${sub.name}</span>
          </div>
          <span class="${badgeCls}">${badge}</span>
        `;
        li.addEventListener('click', () => {
          if (isReady && !isMounted) {
            assemblyManager.selectSubAssembly(sub.id);
            renderContextPanel();
          } else if (!isReady) {
            showToast('Conclua este subconjunto na "2. Pré-montagem" primeiro.');
          }
        });
        trayList.appendChild(li);
      });
    } else {
      trayTitleEl.textContent = '2. Montagem';
      traySubtitle.textContent = 'Selecione uma peça cortada para encaixar';
      const detached = allParts.filter((p) => state.detachedParts.has(p.id));
      if (detached.length === 0) {
        const li = document.createElement('li');
        li.className = 'empty-msg';
        li.textContent = 'Corte peças na etapa "1. Corte" primeiro.';
        trayList.appendChild(li);
        return;
      }
      detached.forEach((part) => {
        const isMounted = state.assembledParts.has(part.id);
        const isSelected = state.selectedPartId === part.id;
        const li = document.createElement('li');
        li.className =
          'tray-item' +
          (!isMounted ? ' selectable' : '') +
          (isSelected ? ' selected' : '');
        li.innerHTML = `
          <div class="tray-item-info">
            <span class="color-swatch" style="background:${part.color}"></span>
            <span class="tray-item-name">${part.name}</span>
          </div>
          <span class="tray-item-status ${isMounted ? 'assembled-badge' : ''}">${
            isMounted ? 'MONTADA' : 'ENCAIXAR'
          }</span>
        `;
        li.addEventListener('click', () => {
          if (!isMounted) {
            assemblyManager.selectPart(part.id);
            renderContextPanel();
          }
        });
        trayList.appendChild(li);
      });
    }
    return;
  }

  trayPanel.classList.add('hidden');
}

const runnerManager = new RunnerManager(
  studio.scene,
  studio.camera,
  studio.renderer.domElement,
  state,
  {
    onPartDetached: (partData) => {
      cutCountEl.textContent = String(state.detachedParts.size);
      renderContextPanel();
      showToast(`✓ ${partData.name} cortada!`);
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
      renderContextPanel();
    },
    onPrepPartSnapped: (partData) => {
      renderContextPanel();
      showToast(`⚙ ${partData.name} encaixada no subconjunto!`);
    },
    onSubAssemblyCompleted: (sub) => {
      renderContextPanel();
      showToast(`✓ ${sub.name} concluído! Pronto para a montagem final.`);
    },
    onPartAssembled: (partData) => {
      assembledCountEl.textContent = String(state.assembledParts.size);
      renderContextPanel();
      showToast(`⚙ ${partData.name} encaixada!`);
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
    onPaintApplied: (label, detailDesc) => {
      showToast(`🎨 ${label} (${detailDesc})`);
    },
    onPaintChanged: (msg) => {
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

toggleHudBtn.addEventListener('click', () => setCleanHud(true));
restoreHudBtn.addEventListener('click', () => setCleanHud(false));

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
  });

  modeAirbrushBtn.addEventListener('click', () => {
    state.activeTool = 'airbrush';
    modeAirbrushBtn.classList.add('active');
    modeBrushBtn.classList.remove('active');
  });

  undoPaintBtn.addEventListener('click', () => paintingManager.undoPaint());
  resetPaintBtn.addEventListener('click', () => paintingManager.resetAllPaint());
}

buildPaintControls();

function setStep(step) {
  if (step === 'prep' && !currentKit.hasPrep) {
    step = 'assemble';
  }

  if ((step === 'paint' || step === 'pose') && state.assembledParts.size === 0) {
    showToast('Encaixe pelo menos 1 parte na montagem antes de avançar.');
    return;
  }

  state.currentStep = step;
  setCleanHud(false);
  renderStepBar();
  renderRunnerSelector();

  paintPanel.classList.add('hidden');
  inspectPanel.classList.add('hidden');
  studio.controls.enabled = true;

  if (step === 'cut') {
    state.activeTool = 'nipper';
    runnerManager.runnerGroup.visible = true;
    assemblyManager.setActive(false);
    paintingManager.setActive(false);
    showcaseManager.setActive(false);
    autoTurnBtn.classList.remove('active');
  } else if (step === 'prep') {
    state.activeTool = 'sub-snap';
    runnerManager.runnerGroup.visible = false;
    paintingManager.setActive(false);
    showcaseManager.setActive(false);
    autoTurnBtn.classList.remove('active');
    assemblyManager.setMode('prep');
    assemblyManager.setActive(true);
  } else if (step === 'assemble') {
    state.activeTool = 'snapfit';
    runnerManager.runnerGroup.visible = false;
    paintingManager.setActive(false);
    showcaseManager.setActive(false);
    autoTurnBtn.classList.remove('active');
    assemblyManager.setMode('final');
    assemblyManager.setActive(true);
  } else if (step === 'paint') {
    state.activeTool = state.activeTool === 'airbrush' ? 'airbrush' : 'brush';
    runnerManager.runnerGroup.visible = false;
    assemblyManager.setActive(false);
    paintPanel.classList.remove('hidden');
    paintingManager.setActive(true);
    showcaseManager.setActive(false);
    autoTurnBtn.classList.remove('active');
  } else if (step === 'pose') {
    state.activeTool = 'inspect';
    runnerManager.runnerGroup.visible = false;
    assemblyManager.setActive(false);
    paintingManager.setActive(false);
    showcaseManager.setActive(true);
    inspectPanel.classList.remove('hidden');
    frameModelForMobile();
  }

  renderContextPanel();
  syncTopCollapseState();
}

function loadKitIntoStudio(kit) {
  currentKit = kit;
  resetState();
  isTopPanelCollapsed = false;
  cutCountEl.textContent = '0';
  assembledCountEl.textContent = '0';
  totalCountEl.textContent = String(getAllParts().length);
  totalAssembledCountEl.textContent = String(getFinalTargetCount());

  activeKitBadge.textContent = kit.id.toUpperCase();
  activeKitTitle.textContent = kit.name;

  runnerManager.loadKit(kit);
  assemblyManager.loadKit(kit);
  paintingManager.loadKit(kit);
  showcaseManager.loadKit(kit);

  libraryScreen.classList.add('hidden');
  hudTop.classList.remove('hidden');
  studio.resetCamera();
  setStep('cut');
}

function openLibrary() {
  setCleanHud(false);
  isTopPanelCollapsed = false;
  libraryScreen.classList.remove('hidden');
  hudTop.classList.add('hidden');
  collapsedTopBar.classList.add('hidden');
  runnerSelectorEl.classList.add('hidden');
  trayPanel.classList.add('hidden');
  paintPanel.classList.add('hidden');
  inspectPanel.classList.add('hidden');
  syncTopCollapseState();
}

function createKitCardElement(kit) {
  const interactivePartCount = kit.runners.reduce((acc, r) => acc + r.parts.length, 0);
  const displayedPartCount = kit.partCount || interactivePartCount;
  const runnerCount = kit.runners.length;
  const prepLabel = kit.hasPrep ? 'Com Pré-Montagem' : 'Sem Pré-Montagem';
  const shouldLoadImg = Boolean(kit.hasBoxArt);

  const coverHtml = shouldLoadImg
    ? `
      <img
        class="kit-cover-img"
        src="img/boxes/${kit.id}.png"
        alt="Capa do kit ${kit.name}"
        loading="lazy"
      />
      <div class="kit-cover-fallback" aria-hidden="true">
        <span class="kit-cover-code">${kit.id.toUpperCase()}</span>
        <span class="kit-cover-sub">${kit.name}</span>
      </div>
    `
    : `
      <div class="kit-cover-fallback" aria-hidden="true">
        <span class="kit-cover-code">${kit.id.toUpperCase()}</span>
        <span class="kit-cover-sub">${kit.name}</span>
      </div>
    `;

  const card = document.createElement('article');
  card.className = 'kit-card';
  card.innerHTML = `
    <div class="kit-card-body">
      <div class="kit-cover-box">
        ${coverHtml}
      </div>

      <div class="kit-card-top">
        <span class="kit-line-tag">LINHA ${kit.lineCode}</span>
        <span class="kit-tier-tag ${kit.tier === 'advanced' ? 'advanced' : ''}">${kit.difficulty}</span>
      </div>

      <h3>${kit.name}</h3>
      <p>${kit.summary}</p>
      <div class="kit-meta">${prepLabel} • ${runnerCount} cartela(s) • ${displayedPartCount} peças</div>
    </div>
    <button type="button" class="kit-open-btn">Abrir na Bancada</button>
  `;

  if (shouldLoadImg) {
    const imgEl = card.querySelector('.kit-cover-img');
    if (imgEl) {
      imgEl.addEventListener('error', () => {
        imgEl.classList.add('is-fallback');
      });
    }
  }

  card.querySelector('.kit-open-btn').addEventListener('click', () => {
    loadKitIntoStudio(kit);
  });

  return card;
}

function createSoonSlotElement(line) {
  const card = document.createElement('article');
  card.className = 'kit-card kit-card--soon';
  card.innerHTML = `
    <div class="kit-card-body">
      <div class="kit-cover-box kit-cover-box--soon">
        <div class="kit-cover-fallback" aria-hidden="true">
          <span class="kit-cover-code">${line.code}</span>
          <span class="kit-cover-sub">${line.level}</span>
        </div>
      </div>

      <div class="kit-card-top">
        <span class="kit-line-tag">LINHA ${line.code}</span>
        <span class="kit-soon-badge">EM BREVE</span>
      </div>

      <h3>${line.placeholderLabel}</h3>
      <p>${line.description}</p>
      <div class="kit-meta">Slot reservado na prateleira</div>
    </div>
    <span class="kit-soon-pill">Disponível em breve</span>
  `;
  return card;
}

function renderKitCatalog() {
  kitCatalogEl.innerHTML = '';

  KIT_LINES.forEach((line) => {
    const lineKits = KITS.filter((k) => k.lineCode === line.code);

    const section = document.createElement('section');
    section.className = 'shelf-section';
    section.setAttribute('aria-label', `${line.name} — ${line.level}`);

    section.innerHTML = `
      <div class="shelf-header">
        <div class="shelf-title-wrap">
          <span class="shelf-code">${line.code}</span>
          <h3 class="shelf-title">${line.name} • ${line.level}</h3>
        </div>
        <p class="shelf-desc">${line.description}</p>
      </div>
      <div class="shelf-track"></div>
    `;

    const track = section.querySelector('.shelf-track');
    if (lineKits.length > 0) {
      lineKits.forEach((kit) => {
        track.appendChild(createKitCardElement(kit));
      });
    } else {
      track.appendChild(createSoonSlotElement(line));
    }

    kitCatalogEl.appendChild(section);
  });
}

openLibraryBtn.addEventListener('click', openLibrary);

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
