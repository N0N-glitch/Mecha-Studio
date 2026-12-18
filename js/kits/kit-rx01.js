export const KIT_RX01 = {
  id: 'rx-01',
  code: 'RX-01',
  name: 'RX-01 Vanguard',
  line: 'RX',
  pieceCount: 38,
  hasPrep: false,
  runners: [
    {
      id: 'runner-a',
      label: 'A',
      color: '#475569', // Moldura cinza-chumbo
      width: 5.8,
      depth: 3.6,
      thickness: 0.16,
      position: { x: 0, y: 0.12, z: 0 },
      parts: [
        {
          id: 'chest-armor-front',
          name: 'Peitoral Frontal (A1)',
          partCategory: 'torso',
          color: '#2563eb', // Azul Mecha
          roughness: 0.38,
          metalness: 0.08,
          geometryType: 'chestPlate',
          position: { x: -1.35, y: 0.14, z: 0 },
          mountPos: [0, 1.35, 0.25],
          gates: [
            { id: 'gate-a1-left', start: [-2.75, 0.1, 0], end: [-2.1, 0.1, 0] },
            { id: 'gate-a1-top', start: [-1.35, 0.1, -1.65], end: [-1.35, 0.1, -0.7] },
            { id: 'gate-a1-bottom', start: [-1.35, 0.1, 1.65], end: [-1.35, 0.1, 0.7] }
          ]
        },
        {
          id: 'head-visor',
          name: 'Escudo da Viseira (A2)',
          partCategory: 'other',
          color: '#facc15', // Amarelo Clássico Mecha
          roughness: 0.35,
          metalness: 0.12,
          geometryType: 'visorShield',
          position: { x: 1.35, y: 0.14, z: 0 },
          mountPos: [0, 1.85, 0.2],
          gates: [
            { id: 'gate-a2-right', start: [2.75, 0.1, 0], end: [2.05, 0.1, 0] },
            { id: 'gate-a2-top', start: [1.35, 0.1, -1.65], end: [1.35, 0.1, -0.55] },
            { id: 'gate-a2-bottom', start: [1.35, 0.1, 1.65], end: [1.35, 0.1, 0.55] }
          ]
        }
      ]
    }
  ]
};
