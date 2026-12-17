export const KIT_RX01 = {
  id: 'rx-01',
  name: 'RX-01 Vanguard',
  tier: 'starter',
  badge: 'INICIAL • SIMPLES',
  summary: 'Kit de entrada com 5 peças essenciais para praticar corte, encaixe snap-fit, pintura e inspeção.',
  assemblyRig: {
    position: { x: 0, y: 0.02, z: 0 },
    sockets: {
      'legs-unit': { x: 0, y: 1.48, z: 0 },
      'torso-inner-frame': { x: 0, y: 2.12, z: 0 },
      'chest-armor-front': { x: 0, y: 2.14, z: 0.34 },
      'shoulder-arms': { x: 0, y: 2.34, z: 0 },
      'head-visor': { x: 0, y: 2.68, z: 0.02 }
    }
  },
  runners: [
    {
      id: 'runner-a',
      label: 'A',
      color: '#475569',
      width: 7.4,
      depth: 4.4,
      thickness: 0.16,
      position: { x: 0, y: 0.12, z: 0 },
      dividersX: [-1.2, 1.2],
      midRowZ: 0.05,
      parts: [
        {
          id: 'torso-inner-frame',
          name: 'Estrutura Interna do Torso (A1)',
          bagLabel: 'Saquinho A1 • Frame do Torso',
          color: '#64748b',
          roughness: 0.55,
          metalness: 0.35,
          geometryType: 'innerFrame',
          requires: [],
          position: { x: -2.45, y: 0.22, z: -1.08 },
          gates: [
            { id: 'gate-a1-left', start: [-3.7, 0.14, -1.08], end: [-2.95, 0.14, -1.08] },
            { id: 'gate-a1-top', start: [-2.45, 0.14, -2.2], end: [-2.45, 0.14, -1.55] }
          ]
        },
        {
          id: 'chest-armor-front',
          name: 'Peitoral Frontal (A2)',
          bagLabel: 'Saquinho A2 • Blindagem Peitoral',
          color: '#2563eb',
          roughness: 0.38,
          metalness: 0.08,
          geometryType: 'chestPlate',
          requires: ['torso-inner-frame'],
          position: { x: 0, y: 0.22, z: -1.08 },
          gates: [
            { id: 'gate-a2-top', start: [0, 0.14, -2.2], end: [0, 0.14, -1.55] },
            { id: 'gate-a2-bottom', start: [0, 0.14, 0.05], end: [0, 0.14, -0.6] }
          ]
        },
        {
          id: 'head-visor',
          name: 'Cabeça e Viseira (A3)',
          bagLabel: 'Saquinho A3 • Cabeça & Viseira',
          color: '#f8fafc',
          roughness: 0.34,
          metalness: 0.1,
          geometryType: 'visorShield',
          requires: ['torso-inner-frame'],
          position: { x: 2.45, y: 0.22, z: -1.08 },
          gates: [
            { id: 'gate-a3-right', start: [3.7, 0.14, -1.08], end: [2.95, 0.14, -1.08] },
            { id: 'gate-a3-top', start: [2.45, 0.14, -2.2], end: [2.45, 0.14, -1.55] }
          ]
        },
        {
          id: 'shoulder-arms',
          name: 'Ombros e Braços (A4)',
          bagLabel: 'Saquinho A4 • Ombros e Braços',
          color: '#2563eb',
          roughness: 0.38,
          metalness: 0.1,
          geometryType: 'armsUnit',
          requires: ['torso-inner-frame'],
          position: { x: -1.85, y: 0.22, z: 1.12 },
          gates: [
            { id: 'gate-a4-left', start: [-3.7, 0.14, 1.12], end: [-2.65, 0.14, 1.12] },
            { id: 'gate-a4-bottom', start: [-1.85, 0.14, 2.2], end: [-1.85, 0.14, 1.62] }
          ]
        },
        {
          id: 'legs-unit',
          name: 'Pernas e Base (A5)',
          bagLabel: 'Saquinho A5 • Pernas e Pés',
          color: '#f8fafc',
          roughness: 0.36,
          metalness: 0.1,
          geometryType: 'legsUnit',
          requires: ['torso-inner-frame'],
          position: { x: 1.85, y: 0.22, z: 1.12 },
          gates: [
            { id: 'gate-a5-right', start: [3.7, 0.14, 1.12], end: [2.65, 0.14, 1.12] },
            { id: 'gate-a5-bottom', start: [1.85, 0.14, 2.2], end: [1.85, 0.14, 1.62] }
          ]
        }
      ]
    }
  ]
};
