export const state = {
  currentStep: 'cortar', // 'montar' | 'cortar' | 'encaixar' | 'pintar' | 'inspecao'
  activeTool: 'nipper', // 'nipper' | 'sander' | 'brush' | 'airbrush'
  cutGates: new Set(),     // IDs dos pinos já cortados
  detachedParts: new Set(), // IDs das peças já soltas da cartela
  sandedParts: new Set(),   // Reservado para lixa
  assembledParts: new Set() // Reservado para montagem
};

export function resetState() {
  state.currentStep = 'cortar';
  state.activeTool = 'nipper';
  state.cutGates.clear();
  state.detachedParts.clear();
  state.sandedParts.clear();
  state.assembledParts.clear();
}
