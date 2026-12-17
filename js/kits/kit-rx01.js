export const KIT_RX01 = {
  id: 'rx-01',
  name: 'RX-01 Vanguard',
  assemblyRig: {
    position: { x: 0, y: 0.02, z: 0 },
    sockets: {
      'torso-inner-frame': { x: 0, y: 1.35, z: 0 },
      'chest-armor-front': { x: 0, y: 1.42, z: 0.44 },
      'head-visor': { x: 0, y: 2.18, z: 0.05 },
      'shoulder-arms': { x: 0, y: 1.62, z: 0 },
      'legs-unit': { x: 0, y: 0.56, z: 0 }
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
      parts: [
        {
          id: 'torso-inner-frame',
          name: 'Estrutura Interna do Torso (A1)',
          color: '#64748b',
          roughness: 0.55,
          metalness: 0.35,
          geometryType: 'innerFrame',
          requires: [],
          position: { x: -2.4, y: 0.14, z: -0.95 },
          gates: [
            { id: 'gate-a1-left', start: [-3.7, 0.12, -0.95], end: [-3.05, 0.12, -0.95] },
            { id: 'gate-a1-top', start: [-2.4, 0.12, -2.2], end: [-2.4, 0.12, -1.6] },
            { id: 'gate-a1-bottom', start: [-2.4, 0.12, 0.25], end: [-2.4, 0.12, -0.3] }
          ]
        },
        {
          id: 'chest-armor-front',
          name: 'Peitoral Frontal (A2)',
          color: '#2563eb',
          roughness: 0.38,
          metalness: 0.08,
          geometryType: 'chestPlate',
          requires: ['torso-inner-frame'],
          position: { x: 0, y: 0.14, z: -0.95 },
          gates: [
            { id: 'gate-a2-top-l', start: [-0.45, 0.14, -2.2], end: [-0.45, 0.14, -1.62] },
            { id: 'gate-a2-top-r', start: [0.45, 0.14, -2.2], end: [0.45, 0.14, -1.62] },
            { id: 'gate-a2-bot-l', start: [-0.45, 0.14, 0.25], end: [-0.45, 0.14, -0.28] },
            { id: 'gate-a2-bot-r', start: [0.45, 0.14, 0.25], end: [0.45, 0.14, -0.28] }
          ]
        },
        {
          id: 'head-visor',
          name: 'Cabeça e Viseira (A3)',
          color: '#f8fafc',
          roughness: 0.34,
          metalness: 0.1,
          geometryType: 'visorShield',
          requires: ['torso-inner-frame'],
          position: { x: 2.4, y: 0.14, z: -0.95 },
          gates: [
            { id: 'gate-a3-right', start: [3.7, 0.12, -0.95], end: [3.08, 0.12, -0.95] },
            { id: 'gate-a3-top', start: [2.4, 0.12, -2.2], end: [2.4, 0.12, -1.55] },
            { id: 'gate-a3-bottom', start: [2.4, 0.12, 0.25], end: [2.4, 0.12, -0.35] }
          ]
        },
        {
          id: 'shoulder-arms',
          name: 'Ombros e Braços (A4)',
          color: '#2563eb',
          roughness: 0.38,
          metalness: 0.1,
          geometryType: 'armsUnit',
          requires: ['torso-inner-frame'],
          position: { x: -1.25, y: 0.14, z: 1.15 },
          gates: [
            { id: 'gate-a4-left', start: [-3.7, 0.12, 1.15], end: [-2.55, 0.12, 1.15] },
            { id: 'gate-a4-bottom', start: [-1.25, 0.12, 2.2], end: [-1.25, 0.12, 1.65] }
          ]
        },
        {
          id: 'legs-unit',
          name: 'Pernas e Base (A5)',
          color: '#f8fafc',
          roughness: 0.36,
          metalness: 0.1,
          geometryType: 'legsUnit',
          requires: ['torso-inner-frame'],
          position: { x: 1.55, y: 0.14, z: 1.15 },
          gates: [
            { id: 'gate-a5-right', start: [3.7, 0.12, 1.15], end: [2.75, 0.12, 1.15] },
            { id: 'gate-a5-bottom', start: [1.55, 0.12, 2.2], end: [1.55, 0.12, 1.68] }
          ]
        }
      ]
    }
  ]
};
