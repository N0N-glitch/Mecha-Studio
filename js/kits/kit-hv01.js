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
      origin: [-1.55, 1.65, 0],
      parts: [
        {
          id: 'hv_head_visor',
          name: 'Cabeça com Visor Âmbar',
          subAssemblyId: 'sub-torso',
          color: '#f59e0b',
          partType: 'head',
          runnerPos: [-0.62, 0.58, 0],
          localOffset: [0, 0.72, 0.04],
          scale: [0.88, 0.85, 0.92]
        },
        {
          id: 'hv_chest_armor',
          name: 'Peitoral Blindado e Saias',
          subAssemblyId: 'sub-torso',
          color: '#5a6b3c',
          partType: 'torso',
          runnerPos: [0.62, 0.58, 0],
          localOffset: [0, 0, 0],
          scale: [1.32, 1.16, 1.14]
        }
      ]
    },
    {
      id: 'runner-P',
      label: 'P',
      title: 'Pernas Super Pesadas e Pés',
      color: '#4f5e34',
      origin: [1.55, 1.65, 0],
      parts: [
        {
          id: 'hv_leg_right',
          name: 'Perna Direita Pesada',
          subAssemblyId: 'sub-legs',
          color: '#4f5e34',
          partType: 'leg_right',
          runnerPos: [-0.62, -0.52, 0],
          localOffset: [-0.54, -1.12, 0],
          scale: [1.26, 1.15, 1.28]
        },
        {
          id: 'hv_leg_left',
          name: 'Perna Esquerda Pesada',
          subAssemblyId: 'sub-legs',
          color: '#4f5e34',
          partType: 'leg_left',
          runnerPos: [0.62, -0.52, 0],
          localOffset: [0.54, -1.12, 0],
          scale: [1.26, 1.15, 1.28]
        }
      ]
    },
    {
      id: 'runner-A',
      label: 'A',
      title: 'Ombreira Direita e Canhão Pesado',
      color: '#3f474e',
      origin: [-1.55, -1.25, 0],
      parts: [
        {
          id: 'hv_shoulder_right',
          name: 'Ombreira Direita Blindada',
          subAssemblyId: 'sub-right-arm',
          color: '#5a6b3c',
          partType: 'arm_right',
          runnerPos: [-0.62, 0.42, 0],
          localOffset: [0, 0.24, 0],
          scale: [1.22, 1.05, 1.2]
        },
        {
          id: 'hv_heavy_cannon',
          name: 'Canhão Pesado do Braço Direito',
          subAssemblyId: 'sub-right-arm',
          color: '#374151',
          partType: 'arm_right',
          runnerPos: [0.62, 0.42, 0],
          localOffset: [-0.06, -0.42, 0.24],
          scale: [0.96, 1.22, 1.32]
        }
      ]
    },
    {
      id: 'runner-E',
      label: 'E',
      title: 'Ombreira Esquerda e Placa/Escudo',
      color: '#5a6b3c',
      origin: [1.55, -1.25, 0],
      parts: [
        {
          id: 'hv_shoulder_left',
          name: 'Ombreira Esquerda Blindada',
          subAssemblyId: 'sub-left-shield',
          color: '#5a6b3c',
          partType: 'arm_left',
          runnerPos: [-0.62, -0.48, 0],
          localOffset: [0, 0.24, 0],
          scale: [1.22, 1.05, 1.2]
        },
        {
          id: 'hv_arm_shield',
          name: 'Escudo Blindado Esquerdo',
          subAssemblyId: 'sub-left-shield',
          color: '#4b5832',
          partType: 'arm_left',
          runnerPos: [0.62, -0.48, 0],
          localOffset: [0.22, -0.34, 0.16],
          scale: [0.94, 1.2, 1.16]
        }
      ]
    }
  ]
};
