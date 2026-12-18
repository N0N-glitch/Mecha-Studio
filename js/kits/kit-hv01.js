export const KIT_HV01 = {
  id: 'hv-01-fortress',
  badge: 'HV-01 • PESADO',
  name: 'HV-01 Fortress',
  tier: 'advanced',
  lineCode: 'HV',
  difficulty: 'Avançado',
  partCount: 460,
  hasBoxArt: true,
  summary:
    'Tanque pesado blindado em verde-oliva, grafite e acentos âmbar, com canhão pesado no braço direito e escudo no esquerdo.',
  hasPrep: true,
  subAssemblies: [
    {
      id: 'sub-torso',
      name: 'Tronco Blindado e Cabeça',
      partIds: ['hv_head_visor', 'hv_chest_armor'],
      targetPos: [0, 2.05, 0],
      color: '#5a6b3c'
    },
    {
      id: 'sub-legs',
      name: 'Pernas Pesadas e Pés',
      partIds: ['hv_leg_right', 'hv_leg_left'],
      targetPos: [0, 0.85, 0],
      color: '#4f5e34'
    },
    {
      id: 'sub-right-arm',
      name: 'Braço Direito e Canhão Pesado',
      partIds: ['hv_shoulder_right', 'hv_heavy_cannon'],
      targetPos: [-1.18, 1.82, 0.08],
      color: '#3f474e'
    },
    {
      id: 'sub-left-shield',
      name: 'Braço Esquerdo e Escudo',
      partIds: ['hv_shoulder_left', 'hv_arm_shield'],
      targetPos: [1.22, 1.82, 0.08],
      color: '#5a6b3c'
    }
  ],
  runners: [
    {
      id: 'runner-T',
      label: 'T',
      title: 'Tronco, Cabeça e Saias Blindadas',
      color: '#5a6b3c',
      origin: [-1.6, 1.7, 0],
      parts: [
        {
          id: 'hv_head_visor',
          name: 'Cabeça com Visor Âmbar',
          subAssemblyId: 'sub-torso',
          color: '#f59e0b',
          partType: 'head',
          runnerPos: [-0.7, 0.65, 0],
          localOffset: [0, 0.72, 0.04],
          scale: [0.85, 0.82, 0.9]
        },
        {
          id: 'hv_chest_armor',
          name: 'Peitoral Blindado e Saias',
          subAssemblyId: 'sub-torso',
          color: '#5a6b3c',
          partType: 'torso',
          runnerPos: [0.65, 0.65, 0],
          localOffset: [0, 0, 0],
          scale: [1.34, 1.18, 1.15]
        }
      ]
    },
    {
      id: 'runner-P',
      label: 'P',
      title: 'Pernas Super Pesadas e Pés',
      color: '#4f5e34',
      origin: [1.6, 1.7, 0],
      parts: [
        {
          id: 'hv_leg_right',
          name: 'Perna Direita Pesada',
          subAssemblyId: 'sub-legs',
          color: '#4f5e34',
          partType: 'leg_right',
          runnerPos: [-0.68, -0.55, 0],
          localOffset: [-0.56, -1.12, 0],
          scale: [1.28, 1.16, 1.32]
        },
        {
          id: 'hv_leg_left',
          name: 'Perna Esquerda Pesada',
          subAssemblyId: 'sub-legs',
          color: '#4f5e34',
          partType: 'leg_left',
          runnerPos: [0.68, -0.55, 0],
          localOffset: [0.56, -1.12, 0],
          scale: [1.28, 1.16, 1.32]
        }
      ]
    },
    {
      id: 'runner-A',
      label: 'A',
      title: 'Ombreira Direita e Canhão Pesado',
      color: '#3f474e',
      origin: [-1.6, -1.3, 0],
      parts: [
        {
          id: 'hv_shoulder_right',
          name: 'Ombreira Direita Blindada',
          subAssemblyId: 'sub-right-arm',
          color: '#5a6b3c',
          partType: 'arm_right',
          runnerPos: [-0.68, 0.45, 0],
          localOffset: [0, 0.24, 0],
          scale: [1.25, 1.05, 1.22]
        },
        {
          id: 'hv_heavy_cannon',
          name: 'Canhão Pesado do Braço Direito',
          subAssemblyId: 'sub-right-arm',
          color: '#374151',
          partType: 'arm_right',
          runnerPos: [0.68, 0.45, 0],
          localOffset: [-0.06, -0.42, 0.24],
          scale: [0.95, 1.25, 1.35]
        }
      ]
    },
    {
      id: 'runner-E',
      label: 'E',
      title: 'Ombreira Esquerda e Placa/Escudo',
      color: '#5a6b3c',
      origin: [1.6, -1.3, 0],
      parts: [
        {
          id: 'hv_shoulder_left',
          name: 'Ombreira Esquerda Blindada',
          subAssemblyId: 'sub-left-shield',
          color: '#5a6b3c',
          partType: 'arm_left',
          runnerPos: [-0.68, -0.55, 0],
          localOffset: [0, 0.24, 0],
          scale: [1.25, 1.05, 1.22]
        },
        {
          id: 'hv_arm_shield',
          name: 'Escudo Blindado Esquerdo',
          subAssemblyId: 'sub-left-shield',
          color: '#4b5832',
          partType: 'arm_left',
          runnerPos: [0.68, -0.55, 0],
          localOffset: [0.22, -0.34, 0.16],
          scale: [0.92, 1.22, 1.18]
        }
      ]
    }
  ]
};
