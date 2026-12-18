import { KIT_RX01 } from './kits/kit-rx01.js';

export const KIT_MG02 = {
  id: 'mg-02',
  code: 'MG-02',
  name: 'MG-02 Striker Frame',
  line: 'MG',
  pieceCount: 128,
  hasPrep: true,
  coverImage: 'assets/kits/mg-02.jpg',
  accentColor: '#0d9488',
  runners: [
    {
      id: 'runner-mg-a',
      label: 'A',
      color: '#475569',
      width: 5.8,
      depth: 3.6,
      thickness: 0.16,
      position: { x: 0, y: 0.12, z: 0 },
      parts: [
        {
          id: 'mg02-chest',
          name: 'Núcleo Torácico Striker (A1)',
          partCategory: 'torso',
          color: '#2563eb',
          roughness: 0.36,
          metalness: 0.14,
          geometryType: 'chestPlate',
          position: { x: -1.35, y: 0.14, z: 0 },
          mountPos: [0, 1.35, 0.25],
          gates: [
            { id: 'mg02-g1', start: [-2.75, 0.1, 0], end: [-2.1, 0.1, 0] },
            { id: 'mg02-g2', start: [-1.35, 0.1, -1.65], end: [-1.35, 0.1, -0.7] }
          ]
        },
        {
          id: 'mg02-visor',
          name: 'Sensor Óptico Striker (A2)',
          partCategory: 'other',
          color: '#facc15',
          roughness: 0.32,
          metalness: 0.18,
          geometryType: 'visorShield',
          position: { x: 1.35, y: 0.14, z: 0 },
          mountPos: [0, 1.85, 0.2],
          gates: [
            { id: 'mg02-g3', start: [2.75, 0.1, 0], end: [2.05, 0.1, 0] },
            { id: 'mg02-g4', start: [1.35, 0.1, 1.65], end: [1.35, 0.1, 0.55] }
          ]
        }
      ]
    }
  ]
};

export const MECHA_LINES = [
  {
    code: 'RX',
    title: 'Linha RX • Compactos',
    rangeLabel: '25 a 60 peças',
    description: 'Modelos pequenos e compactos, simples e diretos (sem pré-montagem).',
    hasPrep: false,
    kits: [
      {
        ...KIT_RX01,
        code: 'RX-01',
        line: 'RX',
        pieceCount: 38,
        hasPrep: false,
        coverImage: 'assets/kits/rx-01.jpg',
        accentColor: '#0d9488'
      }
    ],
    comingSoonCount: 2
  },
  {
    code: 'MG',
    title: 'Linha MG • Padrão / Equilibrado',
    rangeLabel: '80 a 160 peças',
    description: 'Padrão e equilibrado, estrutura clássica e confiável (com pré-montagem).',
    hasPrep: true,
    kits: [KIT_MG02],
    comingSoonCount: 2
  },
  {
    code: 'MK',
    title: 'Linha MK • Protótipos / Frankenstein',
    rangeLabel: '180 a 320 peças',
    description: 'Protótipos cheios de tecnologia, fios, cara de inacabado ou "Frankenstein" de outros robôs (com pré-montagem).',
    hasPrep: true,
    kits: [],
    comingSoonCount: 3
  },
  {
    code: 'HV',
    title: 'Linha HV • Tanques Super Pesados',
    rangeLabel: '350 a 555 peças',
    description: 'Tanques super pesados, blindados e lentos (com pré-montagem).',
    hasPrep: true,
    kits: [],
    comingSoonCount: 3
  },
  {
    code: 'SP',
    title: 'Linha SP • Alta Velocidade e Armas',
    rangeLabel: '550 a 900 peças',
    description: 'Super rápidos, muitas armas tecnológicas e espadas de luz (com pré-montagem).',
    hasPrep: true,
    kits: [],
    comingSoonCount: 3
  },
  {
    code: 'TITAN',
    title: 'Linha TITAN • Colossais',
    rangeLabel: '1.000+ peças',
    description: 'Gigantes (ao menos 5x maiores que os normais), ar imponente/divino e colossais (com pré-montagem).',
    hasPrep: true,
    kits: [],
    comingSoonCount: 3
  }
];

export function findKitById(kitId) {
  for (const line of MECHA_LINES) {
    const found = (line.kits || []).find((k) => k.id === kitId);
    if (found) {
      return {
        ...found,
        line: found.line || line.code,
        hasPrep: typeof found.hasPrep === 'boolean' ? found.hasPrep : line.hasPrep
      };
    }
  }
  return {
    ...KIT_RX01,
    code: 'RX-01',
    line: 'RX',
    pieceCount: 38,
    hasPrep: false
  };
}
