export const state = {
  currentStep: 'cut',          // 'cut' | 'prep' | 'assemble' | 'paint' | 'pose'
  activeTool: 'nipper',        // 'nipper' | 'bag-opener' | 'sander' | 'brush' | 'airbrush' | 'snapfit' | 'inspect'
  selectedPartId: null,        // ID da peça selecionada na bandeja
  paintColor: '#2563eb',       // Cor ativa de pintura
  paintFinish: 'matte',        // 'matte' | 'gloss' | 'metallic'
  cutGates: new Set(),         // IDs dos pinos já cortados
  detachedParts: new Set(),    // IDs das peças já soltas da cartela
  openedBags: new Set(),       // IDs/rótulos dos saquinhos já abertos na pré-montagem
  sandedParts: new Set(),      // Reservado para lixa
  assembledParts: new Set(),   // IDs das peças já encaixadas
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
  state.openedBags.clear();
  state.sandedParts.clear();
  state.assembledParts.clear();
  state.paintedParts.clear();
  state.paintHistory = [];
}
