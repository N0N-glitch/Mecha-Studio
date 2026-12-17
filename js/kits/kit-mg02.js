export const KIT_MG02 = {
  id: 'mg-02',
  name: 'MG-02 Striker Frame (Avançado)',
  tier: 'advanced',
  assemblyRig: {
    position: { x: 0, y: 0.02, z: 0 },
    sockets: {
      'legs-unit': { x: 0, y: 1.48, z: 0 },
      'torso-inner-frame': { x: 0, y: 2.12, z: 0 },
      'chest-armor-front': { x: 0, y: 2.14, z: 0.34 },
      'head-frame': { x: 0, y: 2.66, z: 0.02 },
      'head-eyes': { x: 0, y: 2.68, z: 0.25 },
      'head-faceplate': { x: 0, y: 2.61, z: 0.24 },
      'head-vfin-l': { x: -0.16, y: 2.91, z: 0.22 },
      'head-vfin-r': { x: 0.16, y: 2.91, z: 0.22 },
      'shoulder-arms': { x: 0, y: 2.34, z: 0 }
    }
  },
  runners: [
    {
      id: 'runner-b',
      label: 'B',
      color: '#334155',
      width: 7.4,
      depth: 4.4,
      thickness: 0.16,
      position: { x: 0, y: 0.12, z: 0 },
      parts: [
        {
          id: 'torso-inner-frame',
          name: 'Estrutura Interna do Torso (B1)',
          bagLabel: 'Saquinho B1 • Frame & Reatores',
          color: '#64748b',
          roughness: 0.48,
          metalness: 0.45,
          geometryType: 'innerFrame',
          requires: [],
          position: { x: -2.4, y: 0.24, z: -1.05 },
          gates: [
            { id: 'gate-b1-left', start: [-3.7, 0.14, -1.05], end: [-3.02, 0.14, -1.05] },
            { id: 'gate-b1-top', start: [-2.4, 0.14, -2.2], end: [-2.4, 0.14, -1.62] }
          ]
        },
        {
          id: 'chest-armor-front',
          name: 'Peitoral Multi-Camadas (B2)',
          bagLabel: 'Saquinho B2 • Blindagem Peitoral',
          color: '#dc2626',
          roughness: 0.3,
          metalness: 0.12,
          geometryType: 'chestPlate',
          requires: ['torso-inner-frame'],
          position: { x: -0.8, y: 0.24, z: -1.05 },
          gates: [
            { id: 'gate-b2-top', start: [-0.8, 0.14, -2.2], end: [-0.8, 0.14, -1.62] },
            { id: 'gate-b2-bot', start: [-0.8, 0.14, 0.12], end: [-0.8, 0.14, -0.45] }
          ]
        },
        {
          id: 'head-frame',
          name: 'Estrutura Interna da Cabeça (B3)',
          bagLabel: 'Saquinho B3 • Subpeças da Cabeça',
          color: '#334155',
          roughness: 0.45,
          metalness: 0.4,
          geometryType: 'headFrame',
          requires: ['torso-inner-frame'],
          position: { x: 0.8, y: 0.24, z: -1.05 },
          gates: [
            { id: 'gate-b3-top', start: [0.8, 0.14, -2.2], end: [0.8, 0.14, -1.62] },
            { id: 'gate-b3-bot', start: [0.8, 0.14, 0.12], end: [0.8, 0.14, -0.45] }
          ]
        },
        {
          id: 'head-eyes',
          name: 'Olhos e Sensores Ópticos (B4)',
          bagLabel: 'Saquinho B3 • Subpeças da Cabeça',
          color: '#22d3ee',
          roughness: 0.15,
          metalness: 0.2,
          geometryType: 'headEyes',
          requires: ['head-frame'],
          position: { x: 2.4, y: 0.24, z: -1.05 },
          gates: [
            { id: 'gate-b4-right', start: [3.7, 0.14, -1.05], end: [3.02, 0.14, -1.05] }
          ]
        },
        {
          id: 'head-faceplate',
          name: 'Máscara Facial e Queixo (B5)',
          bagLabel: 'Saquinho B3 • Subpeças da Cabeça',
          color: '#f8fafc',
          roughness: 0.32,
          metalness: 0.08,
          geometryType: 'headFaceplate',
          requires: ['head-frame'],
          position: { x: -2.2, y: 0.24, z: 1.15 },
          gates: [
            { id: 'gate-b5-left', start: [-3.7, 0.14, 1.15], end: [-3.02, 0.14, 1.15] }
          ]
        },
        {
          id: 'head-vfin-l',
          name: 'Haste / Antena Esquerda (B6)',
          bagLabel: 'Saquinho B3 • Subpeças da Cabeça',
          color: '#facc15',
          roughness: 0.28,
          metalness: 0.25,
          geometryType: 'headVFin',
          side: -1,
          requires: ['head-frame'],
          position: { x: -0.6, y: 0.24, z: 1.15 },
          gates: [
            { id: 'gate-b6-bot', start: [-0.6, 0.14, 2.2], end: [-0.6, 0.14, 1.68] }
          ]
        },
        {
          id: 'head-vfin-r',
          name: 'Haste / Antena Direita (B7)',
          bagLabel: 'Saquinho B3 • Subpeças da Cabeça',
          color: '#facc15',
          roughness: 0.28,
          metalness: 0.25,
          geometryType: 'headVFin',
          side: 1,
          requires: ['head-frame'],
          position: { x: 0.6, y: 0.24, z: 1.15 },
          gates: [
            { id: 'gate-b7-bot', start: [0.6, 0.14, 2.2], end: [0.6, 0.14, 1.68] }
          ]
        },
        {
          id: 'shoulder-arms',
          name: 'Ombros e Braços Articulados (B8)',
          bagLabel: 'Saquinho B4 • Braços e Ombros',
          color: '#dc2626',
          roughness: 0.34,
          metalness: 0.15,
          geometryType: 'armsUnit',
          requires: ['torso-inner-frame'],
          position: { x: 2.2, y: 0.24, z: 1.15 },
          gates: [
            { id: 'gate-b8-right', start: [3.7, 0.14, 1.15], end: [2.85, 0.14, 1.15] }
          ]
        }
      ]
    }
  ]
};
