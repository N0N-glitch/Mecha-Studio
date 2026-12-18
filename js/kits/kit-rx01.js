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
      width: 7.4,
      depth: 5.0,
      thickness: 0.16,
      position: { x: 0, y: 0.12, z: 0 },
      parts: [
        {
          id: 'rx01-a-foot-l',
          name: 'Pé Esquerdo',
          mountOrderGroup: 'foot',
          partCategory: 'foot',
          partSize: 'medium',
          color: '#2563eb',
          roughness: 0.38,
          metalness: 0.1,
          geometryType: 'footLeft',
          position: { x: -2.35, y: 0.18, z: -1.15 },
          mountPos: [-0.65, 0.22, 0.25],
          subparts: ['Solado Esquerdo', 'Peito do Pé Esquerdo', 'Calcanhar Esquerdo'],
          gates: [
            { id: 'gate-rx01-a-foot-l-1', start: [-2.88, 0.2, -1.15], end: [-2.62, 0.2, -1.15] },
            { id: 'gate-rx01-a-foot-l-2', start: [-2.35, 0.2, -1.68], end: [-2.35, 0.2, -1.42] }
          ]
        },
        {
          id: 'rx01-a-torso-main',
          name: 'Tronco Principal',
          mountOrderGroup: 'torso',
          partCategory: 'torso',
          partSize: 'medium',
          color: '#f8fafc',
          roughness: 0.36,
          metalness: 0.08,
          geometryType: 'torsoMain',
          position: { x: 0.0, y: 0.18, z: -1.15 },
          mountPos: [0, 1.55, 0.15],
          subparts: ['Núcleo do Tronco', 'Gola Frontal', 'Tomada do Cockpit'],
          gates: [
            { id: 'gate-rx01-a-torso-1', start: [-0.48, 0.2, -1.68], end: [-0.28, 0.2, -1.42] },
            { id: 'gate-rx01-a-torso-2', start: [0.48, 0.2, -1.68], end: [0.28, 0.2, -1.42] }
          ]
        },
        {
          id: 'rx01-a-head-main',
          name: 'Cabeça Principal',
          mountOrderGroup: 'extra',
          partCategory: 'head',
          partSize: 'small',
          color: '#f8fafc',
          roughness: 0.35,
          metalness: 0.08,
          geometryType: 'headMain',
          position: { x: 2.35, y: 0.18, z: -1.15 },
          mountPos: [0, 2.08, 0.18],
          subparts: ['Capacete Frontal', 'Bochechas', 'Nuca'],
          gates: [
            { id: 'gate-rx01-a-head-1', start: [2.88, 0.2, -1.15], end: [2.62, 0.2, -1.15] },
            { id: 'gate-rx01-a-head-2', start: [2.35, 0.2, -1.68], end: [2.35, 0.2, -1.42] }
          ]
        },
        {
          id: 'rx01-a-shoulder-l',
          name: 'Ombro Esquerdo (Guarda/Armadura)',
          mountOrderGroup: 'extra',
          partCategory: 'shoulder',
          partSize: 'small',
          color: '#2563eb',
          roughness: 0.36,
          metalness: 0.1,
          geometryType: 'shoulderLeft',
          position: { x: -1.25, y: 0.18, z: 1.05 },
          mountPos: [-0.95, 1.72, 0.15],
          subparts: ['Topo do Ombro Esq.', 'Lateral Externa Esq.'],
          gates: [
            { id: 'gate-rx01-a-sh-l-1', start: [-1.78, 0.2, 1.05], end: [-1.52, 0.2, 1.05] },
            { id: 'gate-rx01-a-sh-l-2', start: [-1.25, 0.2, 1.58], end: [-1.25, 0.2, 1.32] }
          ]
        },
        {
          id: 'rx01-a-backpack',
          name: 'Mochila / Propulsores Traseiros',
          mountOrderGroup: 'extra',
          partCategory: 'backpack',
          partSize: 'medium',
          color: '#2563eb',
          roughness: 0.35,
          metalness: 0.16,
          geometryType: 'backpack',
          position: { x: 1.35, y: 0.18, z: 1.05 },
          mountPos: [0, 1.56, -0.45],
          subparts: ['Corpo da Mochila', 'Propulsor Esquerdo', 'Propulsor Direito'],
          gates: [
            { id: 'gate-rx01-a-bp-1', start: [0.85, 0.2, 1.58], end: [1.05, 0.2, 1.32] },
            { id: 'gate-rx01-a-bp-2', start: [1.85, 0.2, 1.58], end: [1.65, 0.2, 1.32] }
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
      width: 7.4,
      depth: 5.0,
      thickness: 0.16,
      position: { x: 0, y: 0.12, z: 0 },
      parts: [
        {
          id: 'rx01-b-foot-r',
          name: 'Pé Direito',
          mountOrderGroup: 'foot',
          partCategory: 'foot',
          partSize: 'medium',
          color: '#2563eb',
          roughness: 0.38,
          metalness: 0.1,
          geometryType: 'footRight',
          position: { x: -2.35, y: 0.18, z: -1.15 },
          mountPos: [0.65, 0.22, 0.25],
          subparts: ['Solado Direito', 'Peito do Pé Direito', 'Calcanhar Direito'],
          gates: [
            { id: 'gate-rx01-b-foot-r-1', start: [-2.88, 0.2, -1.15], end: [-2.62, 0.2, -1.15] },
            { id: 'gate-rx01-b-foot-r-2', start: [-2.35, 0.2, -1.68], end: [-2.35, 0.2, -1.42] }
          ]
        },
        {
          id: 'rx01-b-chest-plate',
          name: 'Placa Frontal do Peito',
          mountOrderGroup: 'extra',
          partCategory: 'chestPlate',
          partSize: 'small',
          color: '#2563eb',
          roughness: 0.34,
          metalness: 0.12,
          geometryType: 'chestPlate',
          position: { x: 0.0, y: 0.18, z: -1.15 },
          mountPos: [0, 1.62, 0.56],
          subparts: ['Armadura Peitoral', 'Entrada de Ar Esquerda', 'Entrada de Ar Direita'],
          gates: [
            { id: 'gate-rx01-b-chest-1', start: [-0.52, 0.2, -1.15], end: [-0.32, 0.2, -1.15] },
            { id: 'gate-rx01-b-chest-2', start: [0.52, 0.2, -1.15], end: [0.32, 0.2, -1.15] }
          ]
        },
        {
          id: 'rx01-b-thigh-l',
          name: 'Coxa / Perna Esquerda Superior',
          mountOrderGroup: 'leg',
          partCategory: 'thigh',
          partSize: 'medium',
          color: '#f8fafc',
          roughness: 0.38,
          metalness: 0.08,
          geometryType: 'thighLeft',
          position: { x: 2.35, y: 0.18, z: -1.15 },
          mountPos: [-0.65, 0.96, 0.22],
          subparts: ['Coxa Esquerda', 'Articulação Superior Esq.'],
          gates: [
            { id: 'gate-rx01-b-th-l-1', start: [2.88, 0.2, -1.15], end: [2.62, 0.2, -1.15] },
            { id: 'gate-rx01-b-th-l-2', start: [2.35, 0.2, -1.68], end: [2.35, 0.2, -1.42] }
          ]
        },
        {
          id: 'rx01-b-visor',
          name: 'Viseira / Sensor Frontal da Cabeça',
          mountOrderGroup: 'extra',
          partCategory: 'visor',
          partSize: 'small',
          color: '#facc15',
          roughness: 0.28,
          metalness: 0.2,
          geometryType: 'visor',
          position: { x: -1.25, y: 0.18, z: 1.05 },
          mountPos: [0, 2.1, 0.54],
          subparts: ['Lente da Viseira', 'Moldura Sensor'],
          gates: [
            { id: 'gate-rx01-b-visor-1', start: [-1.78, 0.2, 1.05], end: [-1.52, 0.2, 1.05] },
            { id: 'gate-rx01-b-visor-2', start: [-1.25, 0.2, 1.58], end: [-1.25, 0.2, 1.32] }
          ]
        },
        {
          id: 'rx01-b-weapon',
          name: 'Rifle / Arma Compacta',
          mountOrderGroup: 'extra',
          partCategory: 'weapon',
          partSize: 'medium',
          color: '#334155',
          roughness: 0.32,
          metalness: 0.25,
          geometryType: 'weapon',
          position: { x: 1.35, y: 0.18, z: 1.05 },
          mountPos: [1.18, 0.95, 0.58],
          subparts: ['Corpo do Rifle', 'Mira Superior', 'Cano Compacto'],
          gates: [
            { id: 'gate-rx01-b-weap-1', start: [1.35, 0.2, 1.58], end: [1.35, 0.2, 1.32] },
            { id: 'gate-rx01-b-weap-2', start: [1.95, 0.2, 1.05], end: [1.72, 0.2, 1.05] }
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
      width: 7.4,
      depth: 5.0,
      thickness: 0.16,
      position: { x: 0, y: 0.12, z: 0 },
      parts: [
        {
          id: 'rx01-c-shin-l',
          name: 'Canela / Perna Esquerda Inferior',
          mountOrderGroup: 'leg',
          partCategory: 'shin',
          partSize: 'medium',
          color: '#f8fafc',
          roughness: 0.36,
          metalness: 0.08,
          geometryType: 'shinLeft',
          position: { x: -2.35, y: 0.18, z: -1.15 },
          mountPos: [-0.65, 0.62, 0.22],
          subparts: ['Canela Frontal Esquerda', 'Joelho Esquerdo', 'Panturrilha Esquerda'],
          gates: [
            { id: 'gate-rx01-c-shin-l-1', start: [-2.88, 0.2, -1.15], end: [-2.62, 0.2, -1.15] },
            { id: 'gate-rx01-c-shin-l-2', start: [-2.35, 0.2, -1.68], end: [-2.35, 0.2, -1.42] }
          ]
        },
        {
          id: 'rx01-c-waist',
          name: 'Cintura / Quadris',
          mountOrderGroup: 'waist',
          partCategory: 'waist',
          partSize: 'medium',
          color: '#475569',
          roughness: 0.38,
          metalness: 0.14,
          geometryType: 'waist',
          position: { x: 0.0, y: 0.18, z: -1.15 },
          mountPos: [0, 1.24, 0.18],
          subparts: ['Bloco de Quadris', 'Cinto Central'],
          gates: [
            { id: 'gate-rx01-c-waist-1', start: [0.0, 0.2, -1.68], end: [0.0, 0.2, -1.42] },
            { id: 'gate-rx01-c-waist-2', start: [-0.52, 0.2, -1.15], end: [-0.32, 0.2, -1.15] }
          ]
        },
        {
          id: 'rx01-c-crest',
          name: 'Crista / Antena Frontal da Cabeça',
          mountOrderGroup: 'extra',
          partCategory: 'crest',
          partSize: 'small',
          color: '#facc15',
          roughness: 0.3,
          metalness: 0.14,
          geometryType: 'crest',
          position: { x: 2.35, y: 0.18, z: -1.15 },
          mountPos: [0, 2.34, 0.22],
          subparts: ['Crista Central', 'Antena Esquerda', 'Antena Direita'],
          gates: [
            { id: 'gate-rx01-c-crest-1', start: [2.88, 0.2, -1.15], end: [2.62, 0.2, -1.15] },
            { id: 'gate-rx01-c-crest-2', start: [2.35, 0.2, -1.68], end: [2.35, 0.2, -1.42] }
          ]
        },
        {
          id: 'rx01-c-bicep-l',
          name: 'Braço Esquerdo Superior (Bíceps Esq.)',
          mountOrderGroup: 'extra',
          partCategory: 'bicep',
          partSize: 'small',
          color: '#f8fafc',
          roughness: 0.36,
          metalness: 0.08,
          geometryType: 'bicepLeft',
          position: { x: -1.25, y: 0.18, z: 1.05 },
          mountPos: [-1.12, 1.46, 0.2],
          subparts: ['Bíceps Esquerdo', 'Cotovelo Esquerdo'],
          gates: [
            { id: 'gate-rx01-c-bi-l-1', start: [-1.78, 0.2, 1.05], end: [-1.52, 0.2, 1.05] },
            { id: 'gate-rx01-c-bi-l-2', start: [-1.25, 0.2, 1.58], end: [-1.25, 0.2, 1.32] }
          ]
        },
        {
          id: 'rx01-c-skirt-front',
          name: 'Saia / Proteção Frontal da Cintura',
          mountOrderGroup: 'extra',
          partCategory: 'skirt',
          partSize: 'small',
          color: '#f8fafc',
          roughness: 0.36,
          metalness: 0.08,
          geometryType: 'skirtFront',
          position: { x: 1.35, y: 0.18, z: 1.05 },
          mountPos: [0, 1.05, 0.56],
          subparts: ['Placa Frontal Esquerda', 'Placa Frontal Direita', 'Faixa Central'],
          gates: [
            { id: 'gate-rx01-c-skirt-f-1', start: [1.35, 0.2, 1.58], end: [1.35, 0.2, 1.32] },
            { id: 'gate-rx01-c-skirt-f-2', start: [1.88, 0.2, 1.05], end: [1.62, 0.2, 1.05] }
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
      width: 7.4,
      depth: 5.0,
      thickness: 0.16,
      position: { x: 0, y: 0.12, z: 0 },
      parts: [
        {
          id: 'rx01-d-shin-r',
          name: 'Canela / Perna Direita Inferior',
          mountOrderGroup: 'leg',
          partCategory: 'shin',
          partSize: 'medium',
          color: '#f8fafc',
          roughness: 0.36,
          metalness: 0.08,
          geometryType: 'shinRight',
          position: { x: -2.35, y: 0.18, z: -1.15 },
          mountPos: [0.65, 0.62, 0.22],
          subparts: ['Canela Frontal Direita', 'Joelho Direito', 'Panturrilha Direita'],
          gates: [
            { id: 'gate-rx01-d-shin-r-1', start: [-2.88, 0.2, -1.15], end: [-2.62, 0.2, -1.15] },
            { id: 'gate-rx01-d-shin-r-2', start: [-2.35, 0.2, -1.68], end: [-2.35, 0.2, -1.42] }
          ]
        },
        {
          id: 'rx01-d-shoulder-r',
          name: 'Ombro Direito (Guarda/Armadura)',
          mountOrderGroup: 'extra',
          partCategory: 'shoulder',
          partSize: 'small',
          color: '#2563eb',
          roughness: 0.36,
          metalness: 0.1,
          geometryType: 'shoulderRight',
          position: { x: 0.0, y: 0.18, z: -1.15 },
          mountPos: [0.95, 1.72, 0.15],
          subparts: ['Topo do Ombro Dir.', 'Lateral Externa Dir.'],
          gates: [
            { id: 'gate-rx01-d-sh-r-1', start: [0.0, 0.2, -1.68], end: [0.0, 0.2, -1.42] },
            { id: 'gate-rx01-d-sh-r-2', start: [0.52, 0.2, -1.15], end: [0.28, 0.2, -1.15] }
          ]
        },
        {
          id: 'rx01-d-forearm-l',
          name: 'Antebraço Esquerdo',
          mountOrderGroup: 'extra',
          partCategory: 'forearm',
          partSize: 'small',
          color: '#f8fafc',
          roughness: 0.36,
          metalness: 0.08,
          geometryType: 'forearmLeft',
          position: { x: 2.35, y: 0.18, z: -1.15 },
          mountPos: [-1.12, 1.18, 0.25],
          subparts: ['Antebraço Esquerdo', 'Pulso Esquerdo'],
          gates: [
            { id: 'gate-rx01-d-fa-l-1', start: [2.88, 0.2, -1.15], end: [2.62, 0.2, -1.15] },
            { id: 'gate-rx01-d-fa-l-2', start: [2.35, 0.2, -1.68], end: [2.35, 0.2, -1.42] }
          ]
        },
        {
          id: 'rx01-d-hand-l',
          name: 'Mão Esquerda',
          mountOrderGroup: 'extra',
          partCategory: 'hand',
          partSize: 'small',
          color: '#475569',
          roughness: 0.42,
          metalness: 0.12,
          geometryType: 'handLeft',
          position: { x: -1.25, y: 0.18, z: 1.05 },
          mountPos: [-1.12, 0.92, 0.32],
          subparts: ['Palma Esquerda', 'Dedos Esquerdos'],
          gates: [
            { id: 'gate-rx01-d-hand-l-1', start: [-1.78, 0.2, 1.05], end: [-1.52, 0.2, 1.05] },
            { id: 'gate-rx01-d-hand-l-2', start: [-1.25, 0.2, 1.58], end: [-1.25, 0.2, 1.32] }
          ]
        },
        {
          id: 'rx01-d-skirt-l',
          name: 'Saia / Proteção Lateral Esquerda',
          mountOrderGroup: 'extra',
          partCategory: 'skirtSide',
          partSize: 'small',
          color: '#f8fafc',
          roughness: 0.36,
          metalness: 0.08,
          geometryType: 'skirtSideLeft',
          position: { x: 1.35, y: 0.18, z: 1.05 },
          mountPos: [-0.82, 1.05, 0.22],
          subparts: ['Aba Lateral Esquerda', 'Reforço Inferior Esq.'],
          gates: [
            { id: 'gate-rx01-d-sk-l-1', start: [1.35, 0.2, 1.58], end: [1.35, 0.2, 1.32] },
            { id: 'gate-rx01-d-sk-l-2', start: [1.88, 0.2, 1.05], end: [1.62, 0.2, 1.05] }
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
      width: 7.4,
      depth: 5.0,
      thickness: 0.16,
      position: { x: 0, y: 0.12, z: 0 },
      parts: [
        {
          id: 'rx01-e-thigh-r',
          name: 'Coxa / Perna Direita Superior',
          mountOrderGroup: 'leg',
          partCategory: 'thigh',
          partSize: 'medium',
          color: '#f8fafc',
          roughness: 0.38,
          metalness: 0.08,
          geometryType: 'thighRight',
          position: { x: -2.35, y: 0.18, z: -1.15 },
          mountPos: [0.65, 0.96, 0.22],
          subparts: ['Coxa Direita', 'Articulação Superior Dir.'],
          gates: [
            { id: 'gate-rx01-e-th-r-1', start: [-2.88, 0.2, -1.15], end: [-2.62, 0.2, -1.15] },
            { id: 'gate-rx01-e-th-r-2', start: [-2.35, 0.2, -1.68], end: [-2.35, 0.2, -1.42] }
          ]
        },
        {
          id: 'rx01-e-bicep-r',
          name: 'Braço Direito Superior (Bíceps Dir.)',
          mountOrderGroup: 'extra',
          partCategory: 'bicep',
          partSize: 'small',
          color: '#f8fafc',
          roughness: 0.36,
          metalness: 0.08,
          geometryType: 'bicepRight',
          position: { x: 0.0, y: 0.18, z: -1.15 },
          mountPos: [1.12, 1.46, 0.2],
          subparts: ['Bíceps Direito', 'Cotovelo Direito'],
          gates: [
            { id: 'gate-rx01-e-bi-r-1', start: [0.0, 0.2, -1.68], end: [0.0, 0.2, -1.42] },
            { id: 'gate-rx01-e-bi-r-2', start: [0.52, 0.2, -1.15], end: [0.28, 0.2, -1.15] }
          ]
        },
        {
          id: 'rx01-e-forearm-r',
          name: 'Antebraço Direito',
          mountOrderGroup: 'extra',
          partCategory: 'forearm',
          partSize: 'small',
          color: '#f8fafc',
          roughness: 0.36,
          metalness: 0.08,
          geometryType: 'forearmRight',
          position: { x: 2.35, y: 0.18, z: -1.15 },
          mountPos: [1.12, 1.18, 0.25],
          subparts: ['Antebraço Direito', 'Pulso Direito'],
          gates: [
            { id: 'gate-rx01-e-fa-r-1', start: [2.88, 0.2, -1.15], end: [2.62, 0.2, -1.15] },
            { id: 'gate-rx01-e-fa-r-2', start: [2.35, 0.2, -1.68], end: [2.35, 0.2, -1.42] }
          ]
        },
        {
          id: 'rx01-e-hand-r',
          name: 'Mão Direita',
          mountOrderGroup: 'extra',
          partCategory: 'hand',
          partSize: 'small',
          color: '#475569',
          roughness: 0.42,
          metalness: 0.12,
          geometryType: 'handRight',
          position: { x: -1.25, y: 0.18, z: 1.05 },
          mountPos: [1.12, 0.92, 0.32],
          subparts: ['Palma Direita', 'Dedos Direitos'],
          gates: [
            { id: 'gate-rx01-e-hand-r-1', start: [-1.78, 0.2, 1.05], end: [-1.52, 0.2, 1.05] },
            { id: 'gate-rx01-e-hand-r-2', start: [-1.25, 0.2, 1.58], end: [-1.25, 0.2, 1.32] }
          ]
        },
        {
          id: 'rx01-e-skirt-r',
          name: 'Saia / Proteção Lateral Direita',
          mountOrderGroup: 'extra',
          partCategory: 'skirtSide',
          partSize: 'small',
          color: '#f8fafc',
          roughness: 0.36,
          metalness: 0.08,
          geometryType: 'skirtSideRight',
          position: { x: 1.35, y: 0.18, z: 1.05 },
          mountPos: [0.82, 1.05, 0.22],
          subparts: ['Aba Lateral Direita', 'Reforço Inferior Dir.'],
          gates: [
            { id: 'gate-rx01-e-sk-r-1', start: [1.35, 0.2, 1.58], end: [1.35, 0.2, 1.32] },
            { id: 'gate-rx01-e-sk-r-2', start: [1.88, 0.2, 1.05], end: [1.62, 0.2, 1.05] }
          ]
        }
      ]
    }
  ]
};
