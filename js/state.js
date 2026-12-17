export const state = {
  currentStep: 'cut',          // 'cut' | 'assemble' | 'paint' | 'pose'
  activeTool: 'nipper',        // 'nipper' | 'sander' | 'brush' | 'airbrush' | 'snapfit'
  selectedPartId: null,        // ID da peça selecionada na bandeja
  paintColor: '#2563eb',       // Cor ativa de pintura
  paintFinish: 'matte',        // 'matte' | 'gloss' | 'metallic'
  cutGates: new Set(),         // IDs dos pinos já cortados
  detachedParts: new Set(),    // IDs das peças já soltas da cartela
  sandedParts: new Set(),      // Reservado para lixa
  assembledParts: new Set(),   // IDs das peças já encaixadas (isAssembled = true)
  paintedParts: new Set(),     // IDs das peças que receberam pintura
  paintHistory: []             // Snapshots de canvas para desfazer
};

export function isPartAssembled(partId) {
  return state.assembledParts.has(partId);
}

export function resetState() {
  state.currentStep = 'cut';
  state.activeTool = 'nipper';
  state.selectedPartId = null;
  state.paintColor = '#2563eb';
  state.paintFinish = 'matte';
  state.cutGates.clear();
  state.detachedParts.clear();
  state.sandedParts.clear();
  state.assembledParts.clear();
  state.paintedParts.clear();
  state.paintHistory = [];
}
