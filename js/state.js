export const state = {
  currentStep: 'cut',           // 'cut' | 'prep' | 'assemble' | 'paint' | 'pose'
  activeTool: 'nipper',         // 'nipper' | 'sub-snap' | 'snapfit' | 'brush' | 'airbrush' | 'inspect'
  activeRunnerIndex: 0,         // Índice da cartela ativa no 1. Corte
  selectedPartId: null,         // Peça/subpeça selecionada
  selectedSubAssemblyId: null,  // Subconjunto selecionado na 2. Pré-montagem
  paintColor: '#2563eb',        // Cor ativa de pintura
  paintFinish: 'matte',         // 'matte' | 'gloss' | 'metallic'
  cutGates: new Set(),          // IDs dos pinos já cortados
  detachedParts: new Set(),     // IDs das pecinhas já cortadas da cartela
  preAssembledParts: new Set(), // IDs das pecinhas encaixadas na 2. Pré-montagem
  completedSubAssemblies: new Set(), // IDs dos subconjuntos concluídos na 2. Pré-montagem
  assembledParts: new Set(),    // IDs das peças/subconjuntos montados no robô final
  paintedParts: new Set(),      // IDs das peças que receberam pintura
  paintHistory: []              // Snapshots de canvas para desfazer
};

export function isPartAssembled(partId) {
  return state.assembledParts.has(partId);
}

export function resetState() {
  state.currentStep = 'cut';
  state.activeTool = 'nipper';
  state.activeRunnerIndex = 0;
  state.selectedPartId = null;
  state.selectedSubAssemblyId = null;
  state.paintColor = '#2563eb';
  state.paintFinish = 'matte';
  state.cutGates.clear();
  state.detachedParts.clear();
  state.preAssembledParts.clear();
  state.completedSubAssemblies.clear();
  state.assembledParts.clear();
  state.paintedParts.clear();
  state.paintHistory = [];
}
