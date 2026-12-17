export const state = {
  currentStep: 'cut',        // 'cut' | 'assemble' | 'paint' | 'pose'
  activeTool: 'nipper',      // 'nipper' | 'sander' | 'brush' | 'airbrush' | 'snapfit'
  selectedPartId: null,      // ID da peça selecionada na bandeja para encaixar
  cutGates: new Set(),       // IDs dos pinos já cortados
  detachedParts: new Set(),  // IDs das peças já soltas da cartela
  sandedParts: new Set(),    // Reservado para lixa
  assembledParts: new Set()  // IDs das peças já encaixadas (isAssembled = true)
};

export function isPartAssembled(partId) {
  return state.assembledParts.has(partId);
}

export function resetState() {
  state.currentStep = 'cut';
  state.activeTool = 'nipper';
  state.selectedPartId = null;
  state.cutGates.clear();
  state.detachedParts.clear();
  state.sandedParts.clear();
  state.assembledParts.clear();
}
