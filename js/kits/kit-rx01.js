export const KIT_RX01 = {
  id: 'rx-01',
  name: 'RX-01 Vanguard',
  assemblyRig: {
    position: { x: 0, y: 0.02, z: 0 },
    // Pontos de encaixe relativos ao assemblyRig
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
      width: 5.8,
      depth: 3.6,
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
          position: { x: -1.75, y: 0.14, z: 0 },
          gates: [
            { id: 'gate-a1-left', start: [-2.75, 0.1, 0], end: [-2.25, 0.1, 0] },
            { id: 'gate-a1-top', start: [-1.75, 0.1, -1.65], end: [-1.75, 0.1, -0.75] },
            { id: 'gate-a1-bottom', start: [-1.75, 0.1, 1.65], end: [-1.75, 0.1, 0.75] }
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
            { id: 'gate-a2-top', start: [0, 0.1, -1.65], end: [0, 0.1, -0.7] },
            { id: 'gate-a2-bottom', start: [0, 0.1, 1.65], end: [0, 0.1, 0.7] }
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
          position: { x: 1.75, y: 0.14, z: 0 },
          gates: [
            { id: 'gate-a3-right', start: [2.75, 0.1, 0], end: [2.25, 0.1, 0] },
            { id: 'gate-a3-top', start: [1.75, 0.1, -1.65], end: [1.75, 0.1, -0.55] },
            { id: 'gate-a3-bottom', start: [1.75, 0.1, 1.65], end: [1.75, 0.1, 0.55] }
          ]
        }
      ]
    }
  ]
};
