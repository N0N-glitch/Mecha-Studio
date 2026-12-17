export const KIT_MG02 = {
  id: 'mg-02',
  name: 'MG-02 Striker Frame',
  tier: 'advanced',
  hasPrep: true,
  badge: 'AVANÇADO • PRÉ-MONTAGEM',
  summary: 'Múltiplas cartelas e subpeças: monte cabeça, tronco/cintura, braços e pernas antes da montagem final.',
  subAssemblies: [
    {
      id: 'sub-head',
      name: 'Subconjunto: Cabeça',
      targetSocketId: 'head-assembly',
      partIds: ['head-base', 'head-visor', 'head-sensor', 'head-fin-l', 'head-fin-r', 'head-rear']
    },
    {
      id: 'sub-torso',
      name: 'Subconjunto: Tronco e Cintura',
      targetSocketId: 'torso-assembly',
      partIds: ['torso-frame', 'torso-chest', 'torso-waist']
    },
    {
      id: 'sub-arm-l',
      name: 'Subconjunto: Braço Esquerdo',
      targetSocketId: 'arm-left',
      partIds: ['arm-l-shoulder', 'arm-l-limb']
    },
    {
      id: 'sub-arm-r',
      name: 'Subconjunto: Braço Direito',
      targetSocketId: 'arm-right',
      partIds: ['arm-r-shoulder', 'arm-r-limb']
    },
    {
      id: 'sub-legs',
      name: 'Subconjunto: Pernas Completas',
      targetSocketId: 'legs-assembly',
      partIds: ['legs-pelvis', 'legs-left', 'legs-right']
    }
  ],
  assemblyRig: {
    position: { x: 0, y: 0.02, z: 0 },
    sockets: {
      'legs-assembly': { x: 0, y: 1.48, z: 0 },
      'torso-assembly': { x: 0, y: 2.12, z: 0 },
      'arm-left': { x: -0.62, y: 2.34, z: 0 },
      'arm-right': { x: 0.62, y: 2.34, z: 0 },
      'head-assembly': { x: 0, y: 2.68, z: 0.02 }
    }
  },
  runners: [
    {
      id: 'runner-head',
      label: 'H',
      title: 'Cartela H • Peças da Cabeça',
      subAssemblyId: 'sub-head',
      color: '#334155',
      width: 7.4,
      depth: 4.4,
      thickness: 0.16,
      position: { x: 0, y: 0.12, z: 0 },
      dividersX: [-1.2, 1.2],
      midRowZ: 0.05,
      parts: [
        {
          id: 'head-base',
          name: 'Base e Estrutura da Cabeça (H1)',
          subAssemblyId: 'sub-head',
          localPos: [0, 0, 0],
          color: '#334155',
          roughness: 0.44,
          metalness: 0.4,
          geometryType: 'headFrame',
          requires: [],
          position: { x: -2.45, y: 0.22, z: -1.08 },
          gates: [
            { id: 'gate-h1-l', start: [-3.7, 0.14, -1.08], end: [-2.95, 0.14, -1.08] },
            { id: 'gate-h1-t', start: [-2.45, 0.14, -2.2], end: [-2.45, 0.14, -1.55] }
          ]
        },
        {
          id: 'head-visor',
          name: 'Visor Óptico (H2)',
          subAssemblyId: 'sub-head',
          localPos: [0, 0.02, 0.25],
          color: '#22d3ee',
          roughness: 0.16,
          metalness: 0.25,
          geometryType: 'headEyes',
          requires: ['head-base'],
          position: { x: 0, y: 0.22, z: -1.08 },
          gates: [
            { id: 'gate-h2-t', start: [0, 0.14, -2.2], end: [0, 0.14, -1.55] },
            { id: 'gate-h2-b', start: [0, 0.14, 0.05], end: [0, 0.14, -0.6] }
          ]
        },
        {
          id: 'head-sensor',
          name: 'Máscara e Sensor Facial (H3)',
          subAssemblyId: 'sub-head',
          localPos: [0, -0.07, 0.23],
          color: '#f8fafc',
          roughness: 0.3,
          metalness: 0.1,
          geometryType: 'headFaceplate',
          requires: ['head-base'],
          position: { x: 2.45, y: 0.22, z: -1.08 },
          gates: [
            { id: 'gate-h3-r', start: [3.7, 0.14, -1.08], end: [2.95, 0.14, -1.08] },
            { id: 'gate-h3-t', start: [2.45, 0.14, -2.2], end: [2.45, 0.14, -1.55] }
          ]
        },
        {
          id: 'head-fin-l',
          name: 'Haste Esquerda (H4)',
          subAssemblyId: 'sub-head',
          localPos: [-0.16, 0.23, 0.2],
          color: '#facc15',
          roughness: 0.26,
          metalness: 0.28,
          geometryType: 'headVFin',
          side: -1,
          requires: ['head-base'],
          position: { x: -2.45, y: 0.22, z: 1.12 },
          gates: [
            { id: 'gate-h4-l', start: [-3.7, 0.14, 1.12], end: [-2.95, 0.14, 1.12] },
            { id: 'gate-h4-b', start: [-2.45, 0.14, 2.2], end: [-2.45, 0.14, 1.62] }
          ]
        },
        {
          id: 'head-fin-r',
          name: 'Haste Direita (H5)',
          subAssemblyId: 'sub-head',
          localPos: [0.16, 0.23, 0.2],
          color: '#facc15',
          roughness: 0.26,
          metalness: 0.28,
          geometryType: 'headVFin',
          side: 1,
          requires: ['head-base'],
          position: { x: 0, y: 0.22, z: 1.12 },
          gates: [
            { id: 'gate-h5-b', start: [0, 0.14, 2.2], end: [0, 0.14, 1.62] }
          ]
        },
        {
          id: 'head-rear',
          name: 'Detalhe Traseiro da Cabeça (H6)',
          subAssemblyId: 'sub-head',
          localPos: [0, 0.02, -0.24],
          color: '#dc2626',
          roughness: 0.32,
          metalness: 0.2,
          geometryType: 'headRear',
          requires: ['head-base'],
          position: { x: 2.45, y: 0.22, z: 1.12 },
          gates: [
            { id: 'gate-h6-r', start: [3.7, 0.14, 1.12], end: [2.95, 0.14, 1.12] },
            { id: 'gate-h6-b', start: [2.45, 0.14, 2.2], end: [2.45, 0.14, 1.62] }
          ]
        }
      ]
    },
    {
      id: 'runner-torso',
      label: 'T',
      title: 'Cartela T • Tronco e Cintura',
      subAssemblyId: 'sub-torso',
      color: '#475569',
      width: 7.4,
      depth: 4.4,
      thickness: 0.16,
      position: { x: 0, y: 0.12, z: 0 },
      dividersX: [-1.2, 1.2],
      midRowZ: 0.05,
      parts: [
        {
          id: 'torso-frame',
          name: 'Frame Interno do Torso (T1)',
          subAssemblyId: 'sub-torso',
          localPos: [0, 0.06, 0],
          color: '#64748b',
          roughness: 0.48,
          metalness: 0.45,
          geometryType: 'innerFrame',
          requires: [],
          position: { x: -2.45, y: 0.22, z: -1.08 },
          gates: [
            { id: 'gate-t1-l', start: [-3.7, 0.14, -1.08], end: [-2.95, 0.14, -1.08] },
            { id: 'gate-t1-t', start: [-2.45, 0.14, -2.2], end: [-2.45, 0.14, -1.55] }
          ]
        },
        {
          id: 'torso-chest',
          name: 'Blindagem Peitoral (T2)',
          subAssemblyId: 'sub-torso',
          localPos: [0, 0.08, 0.34],
          color: '#dc2626',
          roughness: 0.3,
          metalness: 0.14,
          geometryType: 'chestPlate',
          requires: ['torso-frame'],
          position: { x: 0, y: 0.22, z: -1.08 },
          gates: [
            { id: 'gate-t2-t', start: [0, 0.14, -2.2], end: [0, 0.14, -1.55] },
            { id: 'gate-t2-b', start: [0, 0.14, 0.05], end: [0, 0.14, -0.6] }
          ]
        },
        {
          id: 'torso-waist',
          name: 'Conexão da Cintura (T3)',
          subAssemblyId: 'sub-torso',
          localPos: [0, -0.34, 0],
          color: '#334155',
          roughness: 0.45,
          metalness: 0.35,
          geometryType: 'waistConnector',
          requires: ['torso-frame'],
          position: { x: 2.45, y: 0.22, z: -1.08 },
          gates: [
            { id: 'gate-t3-r', start: [3.7, 0.14, -1.08], end: [2.95, 0.14, -1.08] }
          ]
        }
      ]
    },
    {
      id: 'runner-arm-l',
      label: 'L',
      title: 'Cartela L • Braço Esquerdo',
      subAssemblyId: 'sub-arm-l',
      color: '#475569',
      width: 7.4,
      depth: 4.4,
      thickness: 0.16,
      position: { x: 0, y: 0.12, z: 0 },
      dividersX: [0],
      midRowZ: 0.05,
      parts: [
        {
          id: 'arm-l-shoulder',
          name: 'Ombro Esquerdo (L1)',
          subAssemblyId: 'sub-arm-l',
          localPos: [0, 0.06, 0],
          color: '#dc2626',
          roughness: 0.32,
          metalness: 0.15,
          geometryType: 'shoulderSingle',
          side: -1,
          requires: [],
          position: { x: -1.85, y: 0.22, z: -1.08 },
          gates: [
            { id: 'gate-al1-l', start: [-3.7, 0.14, -1.08], end: [-2.65, 0.14, -1.08] }
          ]
        },
        {
          id: 'arm-l-limb',
          name: 'Braço e Garra Esq. (L2)',
          subAssemblyId: 'sub-arm-l',
          localPos: [0, -0.36, 0.02],
          color: '#f8fafc',
          roughness: 0.34,
          metalness: 0.12,
          geometryType: 'forearmSingle',
          side: -1,
          requires: ['arm-l-shoulder'],
          position: { x: 1.85, y: 0.22, z: -1.08 },
          gates: [
            { id: 'gate-al2-r', start: [3.7, 0.14, -1.08], end: [2.65, 0.14, -1.08] }
          ]
        }
      ]
    },
    {
      id: 'runner-arm-r',
      label: 'R',
      title: 'Cartela R • Braço Direito',
      subAssemblyId: 'sub-arm-r',
      color: '#475569',
      width: 7.4,
      depth: 4.4,
      thickness: 0.16,
      position: { x: 0, y: 0.12, z: 0 },
      dividersX: [0],
      midRowZ: 0.05,
      parts: [
        {
          id: 'arm-r-shoulder',
          name: 'Ombro Direito (R1)',
          subAssemblyId: 'sub-arm-r',
          localPos: [0, 0.06, 0],
          color: '#dc2626',
          roughness: 0.32,
          metalness: 0.15,
          geometryType: 'shoulderSingle',
          side: 1,
          requires: [],
          position: { x: -1.85, y: 0.22, z: -1.08 },
          gates: [
            { id: 'gate-ar1-l', start: [-3.7, 0.14, -1.08], end: [-2.65, 0.14, -1.08] }
          ]
        },
        {
          id: 'arm-r-limb',
          name: 'Braço e Garra Dir. (R2)',
          subAssemblyId: 'sub-arm-r',
          localPos: [0, -0.36, 0.02],
          color: '#f8fafc',
          roughness: 0.34,
          metalness: 0.12,
          geometryType: 'forearmSingle',
          side: 1,
          requires: ['arm-r-shoulder'],
          position: { x: 1.85, y: 0.22, z: -1.08 },
          gates: [
            { id: 'gate-ar2-r', start: [3.7, 0.14, -1.08], end: [2.65, 0.14, -1.08] }
          ]
        }
      ]
    },
    {
      id: 'runner-legs',
      label: 'P',
      title: 'Cartela P • Pernas e Quadril',
      subAssemblyId: 'sub-legs',
      color: '#334155',
      width: 7.4,
      depth: 4.4,
      thickness: 0.16,
      position: { x: 0, y: 0.12, z: 0 },
      dividersX: [-1.2, 1.2],
      midRowZ: 0.05,
      parts: [
        {
          id: 'legs-pelvis',
          name: 'Quadril e Saias (P1)',
          subAssemblyId: 'sub-legs',
          localPos: [0, 0.24, 0],
          color: '#334155',
          roughness: 0.42,
          metalness: 0.35,
          geometryType: 'pelvisUnit',
          requires: [],
          position: { x: -2.45, y: 0.22, z: -1.08 },
          gates: [
            { id: 'gate-p1-l', start: [-3.7, 0.14, -1.08], end: [-2.95, 0.14, -1.08] }
          ]
        },
        {
          id: 'legs-left',
          name: 'Perna Esquerda Completa (P2)',
          subAssemblyId: 'sub-legs',
          localPos: [-0.28, -0.22, 0],
          color: '#f8fafc',
          roughness: 0.34,
          metalness: 0.12,
          geometryType: 'singleLeg',
          side: -1,
          requires: ['legs-pelvis'],
          position: { x: 0, y: 0.22, z: -1.08 },
          gates: [
            { id: 'gate-p2-t', start: [0, 0.14, -2.2], end: [0, 0.14, -1.55] }
          ]
        },
        {
          id: 'legs-right',
          name: 'Perna Direita Completa (P3)',
          subAssemblyId: 'sub-legs',
          localPos: [0.28, -0.22, 0],
          color: '#f8fafc',
          roughness: 0.34,
          metalness: 0.12,
          geometryType: 'singleLeg',
          side: 1,
          requires: ['legs-pelvis'],
          position: { x: 2.45, y: 0.22, z: -1.08 },
          gates: [
            { id: 'gate-p3-r', start: [3.7, 0.14, -1.08], end: [2.95, 0.14, -1.08] }
          ]
        }
      ]
    }
  ]
};
