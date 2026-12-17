export const KIT_RX01 = {
  id: 'rx-01',
  name: 'RX-01 Vanguard',
  assemblyRig: {
    position: { x: 0, y: 0.02, z: 0 },
    sockets: {
      'torso-inner-frame': { x: 0, y: 0.95, z: 0 },
      'chest-armor-front': { x: 0, y: 0.95, z: 0.56 },
      'head-visor': { x: 0, y: 1.92, z: 0.08 }
    }
  },
  runners: [
    {
      id: 'runner-a',
      label: 'A',
      color: '#475569',
      width: 6.4,
      depth: 3.8,
      thickness: 0.16,
      position: { x: 0, y: 0.12, z: 0 },
      parts: [
        {
          id: 'torso-inner-frame',
          name: 'Estrutura Interna do Torso (A1)',
          color: '#64748b',
          roughness: 0.5,
          metalness: 0.35,
          geometryType: 'innerFrame',
          requires: [],
          position: { x: -2.05, y: 0.14, z: 0 },
          gates: [
            { id: 'gate-a1-left', start: [-3.2, 0.12, 0], end: [-2.6, 0.12, 0] },
            { id: 'gate-a1-top', start: [-2.05, 0.12, -1.9], end: [-2.05, 0.12, -0.72] },
            { id: 'gate-a1-bottom', start: [-2.05, 0.12, 1.9], end: [-2.05, 0.12, 0.72] }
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
          position: { x: 0, y: 0.14, z: 0 },
          gates: [
            { id: 'gate-a2-top-left', start: [-0.45, 0.14, -1.9], end: [-0.45, 0.14, -0.72] },
            { id: 'gate-a2-top-right', start: [0.45, 0.14, -1.9], end: [0.45, 0.14, -0.72] },
            { id: 'gate-a2-bottom-left', start: [-0.45, 0.14, 1.9], end: [-0.45, 0.14, 0.72] },
            { id: 'gate-a2-bottom-right', start: [0.45, 0.14, 1.9], end: [0.45, 0.14, 0.72] }
          ]
        },
        {
          id: 'head-visor',
          name: 'Escudo da Viseira (A3)',
          color: '#facc15',
          roughness: 0.35,
          metalness: 0.12,
          geometryType: 'visorShield',
          requires: ['torso-inner-frame'],
          position: { x: 2.05, y: 0.14, z: 0 },
          gates: [
            { id: 'gate-a3-right', start: [3.2, 0.12, 0], end: [2.72, 0.12, 0] },
            { id: 'gate-a3-top', start: [2.05, 0.12, -1.9], end: [2.05, 0.12, -0.55] },
            { id: 'gate-a3-bottom', start: [2.05, 0.12, 1.9], end: [2.05, 0.12, 0.55] }
          ]
        }
      ]
    }
  ]
};
