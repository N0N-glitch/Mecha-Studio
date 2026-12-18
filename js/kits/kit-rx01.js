export const KIT_RX01 = {
  id: 'rx-01',
  code: 'RX-01',
  name: 'RX-01 Vanguard',
  line: 'RX',
  pieceCount: 25,
  hasPreAssembly: false,
  hasPrep: false,
  runnerGroupingMode: 'mixed_line_tag',
  scalingStrategy: 'rx_five_per_runner_with_sp_titan_support',
  runners: [
    {
      id: 'runner-rx-01a',
      tag: 'RX-01A',
      label: 'RX-01A',
      category: 'mixed',
      groupByTypeAndSize: false,
      color: '#1e293b',
      width: 8.6,
      depth: 6.2,
      thickness: 0.16,
      position: { x: 0, y: 0.12, z: 0 },
      parts: [
        {
          id: 'rx01-foot-l',
          name: 'Pé Esquerdo',
          mountOrderGroup: 'foot',
          partCategory: 'foot',
          partSize: 'medium',
          color: '#2563eb',
          roughness: 0.38,
          metalness: 0.1,
          geometryType: 'footLeft',
          position: { x: -2.8, y: 0.18, z: -1.55 },
          mountPos: [-0.65, 0.22, 0.25],
          subparts: ['Solado Esquerdo', 'Peito do Pé Esquerdo', 'Calcanhar Esquerdo'],
          gates: [
            { id: 'g-foot-l-1', start: [-3.42, 0.15, -1.55], end: [-3.18, 0.15, -1.55] },
            { id: 'g-foot-l-2', start: [-2.8, 0.15, -2.18], end: [-2.8, 0.15, -1.92] }
          ]
        },
        {
          id: 'rx01-torso-main',
          name: 'Tronco Principal',
          mountOrderGroup: 'torso',
          partCategory: 'torso',
          partSize: 'medium',
          color: '#f8fafc',
          roughness: 0.36,
          metalness: 0.08,
          geometryType: 'torsoMain',
          position: { x: 0.0, y: 0.18, z: -1.55 },
          mountPos: [0, 1.55, 0.15],
          subparts: ['Núcleo do Tronco', 'Gola Frontal', 'Tomada do Cockpit'],
          gates: [
            { id: 'g-torso-1', start: [-0.55, 0.15, -2.18], end: [-0.35, 0.15, -1.92] },
            { id: 'g-torso-2', start: [0.55, 0.15, -2.18], end: [0.35, 0.15, -1.92] }
          ]
        },
        {
          id: 'rx01-head-main',
          name: 'Cabeça Principal',
          mountOrderGroup: 'extra',
          partCategory: 'head',
          partSize: 'small',
          color: '#f8fafc',
          roughness: 0.35,
          metalness: 0.08,
          geometryType: 'headMain',
          position: { x: 2.8, y: 0.18, z: -1.55 },
          mountPos: [0, 2.08, 0.18],
          subparts: ['Capacete Frontal', 'Bochechas', 'Nuca'],
          gates: [
            { id: 'g-head-1', start: [2.8, 0.15, -2.18], end: [2.8, 0.15, -1.92] }
          ]
        },
        {
          id: 'rx01-shoulder-l',
          name: 'Ombro Esquerdo (Guarda/Armadura)',
          mountOrderGroup: 'extra',
          partCategory: 'shoulder',
          partSize: 'small',
          color: '#2563eb',
          roughness: 0.36,
          metalness: 0.1,
          geometryType: 'shoulderLeft',
          position: { x: -1.5, y: 0.18, z: 1.45 },
          mountPos: [-0.95, 1.72, 0.15],
          subparts: ['Topo do Ombro Esq.', 'Lateral Externa Esq.'],
          gates: [
            { id: 'g-sh-l-1', start: [-1.5, 0.15, 2.12], end: [-1.5, 0.15, 1.85] }
          ]
        },
        {
          id: 'rx01-backpack',
          name: 'Mochila / Propulsores Traseiros',
          mountOrderGroup: 'extra',
          partCategory: 'backpack',
          partSize: 'medium',
          color: '#2563eb',
          roughness: 0.35,
          metalness: 0.16,
          geometryType: 'backpack',
          position: { x: 1.65, y: 0.18, z: 1.45 },
          mountPos: [0, 1.56, -0.45],
          subparts: ['Corpo da Mochila', 'Propulsor Esquerdo', 'Propulsor Direito'],
          gates: [
            { id: 'g-bp-1', start: [1.15, 0.15, 2.12], end: [1.35, 0.15, 1.85] },
            { id: 'g-bp-2', start: [2.15, 0.15, 2.12], end: [1.95, 0.15, 1.85] }
          ]
        }
      ]
    },
    {
      id: 'runner-rx-01b',
      tag: 'RX-01B',
      label: 'RX-01B',
      category: 'mixed',
      groupByTypeAndSize: false,
      color: '#1e293b',
      width: 8.6,
      depth: 6.2,
      thickness: 0.16,
      position: { x: 0, y: 0.12, z: 0 },
      parts: [
        {
          id: 'rx01-foot-r',
          name: 'Pé Direito',
          mountOrderGroup: 'foot',
          partCategory: 'foot',
          partSize: 'medium',
          color: '#2563eb',
          roughness: 0.38,
          metalness: 0.1,
          geometryType: 'footRight',
          position: { x: -2.8, y: 0.18, z: -1.55 },
          mountPos: [0.65, 0.22, 0.25],
          subparts: ['Solado Direito', 'Peito do Pé Direito', 'Calcanhar Direito'],
          gates: [
            { id: 'g-foot-r-1', start: [-3.42, 0.15, -1.55], end: [-3.18, 0.15, -1.55] },
            { id: 'g-foot-r-2', start: [-2.8, 0.15, -2.18], end: [-2.8, 0.15, -1.92] }
          ]
        },
        {
          id: 'rx01-chest-plate',
          name: 'Placa Frontal do Peito',
          mountOrderGroup: 'extra',
          partCategory: 'chestPlate',
          partSize: 'small',
          color: '#2563eb',
          roughness: 0.34,
          metalness: 0.12,
          geometryType: 'chestPlate',
          position: { x: 0.0, y: 0.18, z: -1.55 },
          mountPos: [0, 1.62, 0.56],
          subparts: ['Armadura Peitoral', 'Entrada de Ar Esquerda', 'Entrada de Ar Direita'],
          gates: [
            { id: 'g-chest-1', start: [0.0, 0.15, -2.18], end: [0.0, 0.15, -1.92] }
          ]
        },
        {
          id: 'rx01-thigh-l',
          name: 'Coxa / Perna Esquerda Superior',
          mountOrderGroup: 'leg',
          partCategory: 'thigh',
          partSize: 'medium',
          color: '#f8fafc',
          roughness: 0.38,
          metalness: 0.08,
          geometryType: 'thighLeft',
          position: { x: 2.8, y: 0.18, z: -1.55 },
          mountPos: [-0.65, 0.96, 0.22],
          subparts: ['Coxa Esquerda', 'Articulação Superior Esq.'],
          gates: [
            { id: 'g-th-l-1', start: [2.8, 0.15, -2.18], end: [2.8, 0.15, -1.92] }
          ]
        },
        {
          id: 'rx01-visor',
          name: 'Viseira / Sensor Frontal da Cabeça',
          mountOrderGroup: 'extra',
          partCategory: 'visor',
          partSize: 'small',
          color: '#facc15',
          roughness: 0.28,
          metalness: 0.2,
          geometryType: 'visor',
          position: { x: -1.5, y: 0.18, z: 1.45 },
          mountPos: [0, 2.1, 0.54],
          subparts: ['Lente da Viseira', 'Moldura Sensor'],
          gates: [
            { id: 'g-visor-1', start: [-1.5, 0.15, 2.12], end: [-1.5, 0.15, 1.85] }
          ]
        },
        {
          id: 'rx01-weapon',
          name: 'Rifle / Arma Compacta',
          mountOrderGroup: 'extra',
          partCategory: 'weapon',
          partSize: 'medium',
          color: '#334155',
          roughness: 0.32,
          metalness: 0.25,
          geometryType: 'weapon',
          position: { x: 1.65, y: 0.18, z: 1.45 },
          mountPos: [1.18, 0.95, 0.58],
          subparts: ['Corpo do Rifle', 'Mira Superior', 'Cano Compacto'],
          gates: [
            { id: 'g-weap-1', start: [1.65, 0.15, 2.12], end: [1.65, 0.15, 1.85] }
          ]
        }
      ]
    },
    {
      id: 'runner-rx-01c',
      tag: 'RX-01C',
      label: 'RX-01C',
      category: 'mixed',
      groupByTypeAndSize: false,
      color: '#1e293b',
      width: 8.6,
      depth: 6.2,
      thickness: 0.16,
      position: { x: 0, y: 0.12, z: 0 },
      parts: [
        {
          id: 'rx01-shin-l',
          name: 'Canela / Perna Esquerda Inferior',
          mountOrderGroup: 'leg',
          partCategory: 'shin',
          partSize: 'medium',
          color: '#f8fafc',
          roughness: 0.36,
          metalness: 0.08,
          geometryType: 'shinLeft',
          position: { x: -2.8, y: 0.18, z: -1.55 },
          mountPos: [-0.65, 0.62, 0.22],
          subparts: ['Canela Frontal Esquerda', 'Joelho Esquerdo', 'Panturrilha Esquerda'],
          gates: [
            { id: 'g-shin-l-1', start: [-3.42, 0.15, -1.55], end: [-3.18, 0.15, -1.55] }
          ]
        },
        {
          id: 'rx01-waist',
          name: 'Cintura / Quadris',
          mountOrderGroup: 'waist',
          partCategory: 'waist',
          partSize: 'medium',
          color: '#475569',
          roughness: 0.38,
          metalness: 0.14,
          geometryType: 'waist',
          position: { x: 0.0, y: 0.18, z: -1.55 },
          mountPos: [0, 1.24, 0.18],
          subparts: ['Bloco de Quadris', 'Cinto Central'],
          gates: [
            { id: 'g-waist-1', start: [0.0, 0.15, -2.18], end: [0.0, 0.15, -1.92] }
          ]
        },
        {
          id: 'rx01-crest',
          name: 'Crista / Antena Frontal da Cabeça',
          mountOrderGroup: 'extra',
          partCategory: 'crest',
          partSize: 'small',
          color: '#facc15',
          roughness: 0.3,
          metalness: 0.14,
          geometryType: 'crest',
          position: { x: 2.8, y: 0.18, z: -1.55 },
          mountPos: [0, 2.34, 0.22],
          subparts: ['Crista Central', 'Antena Esquerda', 'Antena Direita'],
          gates: [
            { id: 'g-crest-1', start: [2.8, 0.15, -2.18], end: [2.8, 0.15, -1.92] }
          ]
        },
        {
          id: 'rx01-bicep-l',
          name: 'Braço Esquerdo Superior (Bíceps Esq.)',
          mountOrderGroup: 'extra',
          partCategory: 'bicep',
          partSize: 'small',
          color: '#f8fafc',
          roughness: 0.36,
          metalness: 0.08,
          geometryType: 'bicepLeft',
          position: { x: -1.5, y: 0.18, z: 1.45 },
          mountPos: [-1.12, 1.46, 0.2],
          subparts: ['Bíceps Esquerdo', 'Cotovelo Esquerdo'],
          gates: [
            { id: 'g-bi-l-1', start: [-1.5, 0.15, 2.12], end: [-1.5, 0.15, 1.85] }
          ]
        },
        {
          id: 'rx01-skirt-front',
          name: 'Saia / Proteção Frontal da Cintura',
          mountOrderGroup: 'extra',
          partCategory: 'skirt',
          partSize: 'small',
          color: '#f8fafc',
          roughness: 0.36,
          metalness: 0.08,
          geometryType: 'skirtFront',
          position: { x: 1.65, y: 0.18, z: 1.45 },
          mountPos: [0, 1.05, 0.56],
          subparts: ['Placa Frontal Esquerda', 'Placa Frontal Direita', 'Faixa Central'],
          gates: [
            { id: 'g-skirt-f-1', start: [1.65, 0.15, 2.12], end: [1.65, 0.15, 1.85] }
          ]
        }
      ]
    },
    {
      id: 'runner-rx-01d',
      tag: 'RX-01D',
      label: 'RX-01D',
      category: 'mixed',
      groupByTypeAndSize: false,
      color: '#1e293b',
      width: 8.6,
      depth: 6.2,
      thickness: 0.16,
      position: { x: 0, y: 0.12, z: 0 },
      parts: [
        {
          id: 'rx01-shin-r',
          name: 'Canela / Perna Direita Inferior',
          mountOrderGroup: 'leg',
          partCategory: 'shin',
          partSize: 'medium',
          color: '#f8fafc',
          roughness: 0.36,
          metalness: 0.08,
          geometryType: 'shinRight',
          position: { x: -2.8, y: 0.18, z: -1.55 },
          mountPos: [0.65, 0.62, 0.22],
          subparts: ['Canela Frontal Direita', 'Joelho Direito', 'Panturrilha Direita'],
          gates: [
            { id: 'g-shin-r-1', start: [-3.42, 0.15, -1.55], end: [-3.18, 0.15, -1.55] }
          ]
        },
        {
          id: 'rx01-shoulder-r',
          name: 'Ombro Direito (Guarda/Armadura)',
          mountOrderGroup: 'extra',
          partCategory: 'shoulder',
          partSize: 'small',
          color: '#2563eb',
          roughness: 0.36,
          metalness: 0.1,
          geometryType: 'shoulderRight',
          position: { x: 0.0, y: 0.18, z: -1.55 },
          mountPos: [0.95, 1.72, 0.15],
          subparts: ['Topo do Ombro Dir.', 'Lateral Externa Dir.'],
          gates: [
            { id: 'g-sh-r-1', start: [0.0, 0.15, -2.18], end: [0.0, 0.15, -1.92] }
          ]
        },
        {
          id: 'rx01-forearm-l',
          name: 'Antebraço Esquerdo',
          mountOrderGroup: 'extra',
          partCategory: 'forearm',
          partSize: 'small',
          color: '#f8fafc',
          roughness: 0.36,
          metalness: 0.08,
          geometryType: 'forearmLeft',
          position: { x: 2.8, y: 0.18, z: -1.55 },
          mountPos: [-1.12, 1.18, 0.25],
          subparts: ['Antebraço Esquerdo', 'Pulso Esquerdo'],
          gates: [
            { id: 'g-fa-l-1', start: [2.8, 0.15, -2.18], end: [2.8, 0.15, -1.92] }
          ]
        },
        {
          id: 'rx01-hand-l',
          name: 'Mão Esquerda',
          mountOrderGroup: 'extra',
          partCategory: 'hand',
          partSize: 'small',
          color: '#475569',
          roughness: 0.42,
          metalness: 0.12,
          geometryType: 'handLeft',
          position: { x: -1.5, y: 0.18, z: 1.45 },
          mountPos: [-1.12, 0.92, 0.32],
          subparts: ['Palma Esquerda', 'Dedos Esquerdos'],
          gates: [
            { id: 'g-hand-l-1', start: [-1.5, 0.15, 2.12], end: [-1.5, 0.15, 1.85] }
          ]
        },
        {
          id: 'rx01-skirt-l',
          name: 'Saia / Proteção Lateral Esquerda',
          mountOrderGroup: 'extra',
          partCategory: 'skirtSide',
          partSize: 'small',
          color: '#f8fafc',
          roughness: 0.36,
          metalness: 0.08,
          geometryType: 'skirtSideLeft',
          position: { x: 1.65, y: 0.18, z: 1.45 },
          mountPos: [-0.82, 1.05, 0.22],
          subparts: ['Aba Lateral Esquerda', 'Reforço Inferior Esq.'],
          gates: [
            { id: 'g-sk-l-1', start: [1.65, 0.15, 2.12], end: [1.65, 0.15, 1.85] }
          ]
        }
      ]
    },
    {
      id: 'runner-rx-01e',
      tag: 'RX-01E',
      label: 'RX-01E',
      category: 'mixed',
      groupByTypeAndSize: false,
      color: '#1e293b',
      width: 8.6,
      depth: 6.2,
      thickness: 0.16,
      position: { x: 0, y: 0.12, z: 0 },
      parts: [
        {
          id: 'rx01-thigh-r',
          name: 'Coxa / Perna Direita Superior',
          mountOrderGroup: 'leg',
          partCategory: 'thigh',
          partSize: 'medium',
          color: '#f8fafc',
          roughness: 0.38,
          metalness: 0.08,
          geometryType: 'thighRight',
          position: { x: -2.8, y: 0.18, z: -1.55 },
          mountPos: [0.65, 0.96, 0.22],
          subparts: ['Coxa Direita', 'Articulação Superior Dir.'],
          gates: [
            { id: 'g-th-r-1', start: [-3.42, 0.15, -1.55], end: [-3.18, 0.15, -1.55] }
          ]
        },
        {
          id: 'rx01-bicep-r',
          name: 'Braço Direito Superior (Bíceps Dir.)',
          mountOrderGroup: 'extra',
          partCategory: 'bicep',
          partSize: 'small',
          color: '#f8fafc',
          roughness: 0.36,
          metalness: 0.08,
          geometryType: 'bicepRight',
          position: { x: 0.0, y: 0.18, z: -1.55 },
          mountPos: [1.12, 1.46, 0.2],
          subparts: ['Bíceps Direito', 'Cotovelo Direito'],
          gates: [
            { id: 'g-bi-r-1', start: [0.0, 0.15, -2.18], end: [0.0, 0.15, -1.92] }
          ]
        },
        {
          id: 'rx01-forearm-r',
          name: 'Antebraço Direito',
          mountOrderGroup: 'extra',
          partCategory: 'forearm',
          partSize: 'small',
          color: '#f8fafc',
          roughness: 0.36,
          metalness: 0.08,
          geometryType: 'forearmRight',
          position: { x: 2.8, y: 0.18, z: -1.55 },
          mountPos: [1.12, 1.18, 0.25],
          subparts: ['Antebraço Direito', 'Pulso Direito'],
          gates: [
            { id: 'g-fa-r-1', start: [2.8, 0.15, -2.18], end: [2.8, 0.15, -1.92] }
          ]
        },
        {
          id: 'rx01-hand-r',
          name: 'Mão Direita',
          mountOrderGroup: 'extra',
          partCategory: 'hand',
          partSize: 'small',
          color: '#475569',
          roughness: 0.42,
          metalness: 0.12,
          geometryType: 'handRight',
          position: { x: -1.5, y: 0.18, z: 1.45 },
          mountPos: [1.12, 0.92, 0.32],
          subparts: ['Palma Direita', 'Dedos Direitos'],
          gates: [
            { id: 'g-hand-r-1', start: [-1.5, 0.15, 2.12], end: [-1.5, 0.15, 1.85] }
          ]
        },
        {
          id: 'rx01-skirt-r',
          name: 'Saia / Proteção Lateral Direita',
          mountOrderGroup: 'extra',
          partCategory: 'skirtSide',
          partSize: 'small',
          color: '#f8fafc',
          roughness: 0.36,
          metalness: 0.08,
          geometryType: 'skirtSideRight',
          position: { x: 1.65, y: 0.18, z: 1.45 },
          mountPos: [0.82, 1.05, 0.22],
          subparts: ['Aba Lateral Direita', 'Reforço Inferior Dir.'],
          gates: [
            { id: 'g-sk-r-1', start: [1.65, 0.15, 2.12], end: [1.65, 0.15, 1.85] }
          ]
        }
      ]
    }
  ]
};
