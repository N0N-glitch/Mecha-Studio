export const state = {
  currentStep: 'cut', // 'cut' | 'assemble' | 'paint' | 'pose'
  activeTool: 'nipper', // 'nipper' | 'sander' | 'brush' | 'airbrush'
  cutGates: new Set(),     // IDs dos pinos já cortados
  detachedParts: new Set(), // IDs das peças já soltas da cartela
  sandedParts: new Set(),   // Reservado para lixa
  assembledParts: new Set() // Reservado para montagem (Passo 2)
};

export function resetState() {
  state.currentStep = 'cut';
  state.activeTool = 'nipper';
  state.cutGates.clear();
  state.detachedParts.clear();
  state.sandedParts.clear();
  state.assembledParts.clear();
}
