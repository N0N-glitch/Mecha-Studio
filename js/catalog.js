import { KIT_RX01 } from './kits/kit-rx01.js';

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
        pieceCount: 2,
        hasPrep: false,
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
    kits: [],
    comingSoonCount: 3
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
    pieceCount: 2,
    hasPrep: false
  };
}
