export const state = {
  currentStep: 'cut', // 'cut' | 'assemble' | 'paint' | 'inspect'
  activeTool: 'nipper', // 'nipper' | 'sander' | 'brush' | 'airbrush'
  cutGates: new Set(),     // IDs dos pinos já cortados
  detachedParts: new Set(), // IDs das peças já soltas da cartela
  sandedParts: new Set(),   // Reservado para lixa
  assembledParts: new Set(), // IDs das peças já montadas
  paintTool: 'brush',       // 'brush' | 'airbrush'
  paintFinish: 'standard',  // 'standard' | 'matte' | 'glossy' | 'metallic'
  paintColor: '#2563eb',
  brushShape: 'circle',     // 'circle' | 'square' | 'triangle'
  brushSize: 18,
  naturalLightEnabled: true,
  turntableSpinning: false,
  uiHidden: false
};

export function resetState() {
  state.currentStep = 'cut';
  state.activeTool = 'nipper';
  state.cutGates.clear();
  state.detachedParts.clear();
  state.sandedParts.clear();
  state.assembledParts.clear();
  state.paintTool = 'brush';
  state.paintFinish = 'standard';
  state.paintColor = '#2563eb';
  state.brushShape = 'circle';
  state.brushSize = 18;
  state.naturalLightEnabled = true;
  state.turntableSpinning = false;
  state.uiHidden = false;
}
