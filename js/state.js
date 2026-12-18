export const state = {
  viewMode: 'library',        // 'library' | 'workbench'
  activeKitId: 'rx-01',
  activeRunnerIndex: 0,
  hudMinimized: false,
  kitHasPreAssembly: false,
  kitHasPrep: false,
  currentStep: 'cut',         // 'cut' | 'pre_assembly' | 'assemble' | 'paint' | 'inspect'
  activeTool: 'nipper',       // 'nipper' | 'sander' | 'brush' | 'airbrush'
  cutGates: new Set(),        // IDs únicos dos pinos já cortados
  detachedParts: new Set(),   // IDs únicos das peças já soltas da cartela
  sandedParts: new Set(),     // Reservado para lixa
  assembledParts: new Set(),  // IDs únicos das peças já montadas
  pendingGuidePartId: null,   // ID da peça atualmente com guia azul semitransparente na cena
  paintTool: 'brush',         // 'brush' | 'airbrush'
  paintFinish: 'standard',    // 'standard' | 'matte' | 'glossy' | 'metallic'
  paintColor: '#2563eb',
  brushShape: 'circle',       // 'circle' | 'square' | 'triangle'
  brushSize: 18,
  naturalLightEnabled: true,
  turntableSpinning: false,
  uiHidden: false
};

export function resetKitSessionState(hasPreAssembly = false) {
  const prep = Boolean(hasPreAssembly);
  state.activeRunnerIndex = 0;
  state.hudMinimized = false;
  state.kitHasPreAssembly = prep;
  state.kitHasPrep = prep;
  state.currentStep = 'cut';
  state.activeTool = 'nipper';
  state.cutGates.clear();
  state.detachedParts.clear();
  state.sandedParts.clear();
  state.assembledParts.clear();
  state.pendingGuidePartId = null;
  state.paintTool = 'brush';
  state.paintFinish = 'standard';
  state.paintColor = '#2563eb';
  state.brushShape = 'circle';
  state.brushSize = 18;
  state.naturalLightEnabled = true;
  state.turntableSpinning = false;
  state.uiHidden = false;
}

export function resetState() {
  state.viewMode = 'library';
  state.activeKitId = 'rx-01';
  resetKitSessionState(false);
}
