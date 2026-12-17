export const KIT_MG02 = {
  id: 'mg-02',
  name: 'MG-02 Striker Frame',
  tier: 'advanced',
  badge: 'AVANÇADO • SUBPEÇAS',
  summary: 'Kit detalhado com cabeça dividida em frame, sensores ópticos, máscara facial e antenas individuais.',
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
      dividersX: [-1.85, 0, 1.85],
      midRowZ: 0.05,
      parts: [
        {
          id: 'torso-inner-frame',
          name: 'Frame do Torso (B1)',
          bagLabel: 'Saquinho B1 • Frame & Núcleo',
          color: '#64748b',
          roughness: 0.48,
          metalness: 0.45,
          geometryType: 'innerFrame',
          requires: [],
          position: { x: -2.75, y: 0.22, z: -1.08 },
          gates: [
            { id: 'gate-b1-left', start: [-3.7, 0.14, -1.08], end: [-3.15, 0.14, -1.08] },
            { id: 'gate-b1-top', start: [-2.75, 0.14, -2.2], end: [-2.75, 0.14, -1.55] }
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
          position: { x: -0.92, y: 0.22, z: -1.08 },
          gates: [
            { id: 'gate-b2-top', start: [-0.92, 0.14, -2.2], end: [-0.92, 0.14, -1.55] },
            { id: 'gate-b2-bot', start: [-0.92, 0.14, 0.05], end: [-0.92, 0.14, -0.6] }
          ]
        },
        {
          id: 'head-frame',
          name: 'Estrutura Cabeça (B3)',
          bagLabel: 'Saquinho B3 • Subpeças da Cabeça',
          color: '#334155',
          roughness: 0.45,
          metalness: 0.4,
          geometryType: 'headFrame',
          requires: ['torso-inner-frame'],
          position: { x: 0.92, y: 0.22, z: -1.08 },
          gates: [
            { id: 'gate-b3-top', start: [0.92, 0.14, -2.2], end: [0.92, 0.14, -1.55] },
            { id: 'gate-b3-bot', start: [0.92, 0.14, 0.05], end: [0.92, 0.14, -0.6] }
          ]
        },
        {
          id: 'head-eyes',
          name: 'Olhos e Sensores (B4)',
          bagLabel: 'Saquinho B3 • Subpeças da Cabeça',
          color: '#22d3ee',
          roughness: 0.15,
          metalness: 0.2,
          geometryType: 'headEyes',
          requires: ['head-frame'],
          position: { x: 2.75, y: 0.22, z: -1.08 },
          gates: [
            { id: 'gate-b4-right', start: [3.7, 0.14, -1.08], end: [3.15, 0.14, -1.08] }
          ]
        },
        {
          id: 'head-faceplate',
          name: 'Máscara Facial (B5)',
          bagLabel: 'Saquinho B3 • Subpeças da Cabeça',
          color: '#f8fafc',
          roughness: 0.32,
          metalness: 0.08,
          geometryType: 'headFaceplate',
          requires: ['head-frame'],
          position: { x: -2.75, y: 0.22, z: 1.12 },
          gates: [
            { id: 'gate-b5-left', start: [-3.7, 0.14, 1.12], end: [-3.15, 0.14, 1.12] }
          ]
        },
        {
          id: 'head-vfin-l',
          name: 'Haste Esquerda (B6)',
          bagLabel: 'Saquinho B3 • Subpeças da Cabeça',
          color: '#facc15',
          roughness: 0.28,
          metalness: 0.25,
          geometryType: 'headVFin',
          side: -1,
          requires: ['head-frame'],
          position: { x: -0.92, y: 0.22, z: 1.12 },
          gates: [
            { id: 'gate-b6-bot', start: [-0.92, 0.14, 2.2], end: [-0.92, 0.14, 1.62] }
          ]
        },
        {
          id: 'head-vfin-r',
          name: 'Haste Direita (B7)',
          bagLabel: 'Saquinho B3 • Subpeças da Cabeça',
          color: '#facc15',
          roughness: 0.28,
          metalness: 0.25,
          geometryType: 'headVFin',
          side: 1,
          requires: ['head-frame'],
          position: { x: 0.92, y: 0.22, z: 1.12 },
          gates: [
            { id: 'gate-b7-bot', start: [0.92, 0.14, 2.2], end: [0.92, 0.14, 1.62] }
          ]
        },
        {
          id: 'shoulder-arms',
          name: 'Ombros e Braços (B8)',
          bagLabel: 'Saquinho B4 • Braços e Ombros',
          color: '#dc2626',
          roughness: 0.34,
          metalness: 0.15,
          geometryType: 'armsUnit',
          requires: ['torso-inner-frame'],
          position: { x: 2.75, y: 0.22, z: 1.12 },
          gates: [
            { id: 'gate-b8-right', start: [3.7, 0.14, 1.12], end: [3.15, 0.14, 1.12] }
          ]
        }
      ]
    }
  ]
};
