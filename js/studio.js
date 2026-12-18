import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const DEFAULT_CAM_POS = new THREE.Vector3(0, 6.2, 6.8);
const DEFAULT_TARGET = new THREE.Vector3(0, 0.15, 0);

function createCuttingMatTexture() {
  const width = 2048;
  const height = 1365;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Fundo verde clássico de tapete de corte (self-healing mat)
  ctx.fillStyle = '#1b5e4c';
  ctx.fillRect(0, 0, width, height);

  // Leve ruído/textura fosca
  ctx.fillStyle = 'rgba(255, 255, 255, 0.015)';
  for (let i = 0; i < 4000; i++) {
    const x = Math.random() * width;
    const y = Math.random() * height;
    ctx.fillRect(x, y, 2, 2);
  }

  const margin = 90;
  const gridW = width - margin * 2;
  const gridH = height - margin * 2;
  const cols = 30;
  const rows = 20;
  const stepX = gridW / cols;
  const stepY = gridH / rows;

  // Sub-grade fina (5mm visual)
  ctx.strokeStyle = 'rgba(220, 252, 231, 0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i <= cols * 2; i++) {
    const x = margin + i * (stepX / 2);
    ctx.moveTo(x, margin);
    ctx.lineTo(x, margin + gridH);
  }
  for (let j = 0; j <= rows * 2; j++) {
    const y = margin + j * (stepY / 2);
    ctx.moveTo(margin, y);
    ctx.lineTo(margin + gridW, y);
  }
  ctx.stroke();

  // Grade principal (1cm visual)
  ctx.strokeStyle = 'rgba(236, 253, 245, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i <= cols; i++) {
    const x = margin + i * stepX;
    ctx.moveTo(x, margin);
    ctx.lineTo(x, margin + gridH);
  }
  for (let j = 0; j <= rows; j++) {
    const y = margin + j * stepY;
    ctx.moveTo(margin, y);
    ctx.lineTo(margin + gridW, y);
  }
  ctx.stroke();

  // Linhas reforçadas a cada 5 unidades
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i <= cols; i += 5) {
    const x = margin + i * stepX;
    ctx.moveTo(x, margin);
    ctx.lineTo(x, margin + gridH);
  }
  for (let j = 0; j <= rows; j += 5) {
    const y = margin + j * stepY;
    ctx.moveTo(margin, y);
    ctx.lineTo(margin + gridW, y);
  }
  ctx.stroke();

  // Borda externa dupla
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.lineWidth = 5;
  ctx.strokeRect(margin - 8, margin - 8, gridW + 16, gridH + 16);

  // Números da régua (topo e base)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.font = 'bold 24px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let i = 0; i <= cols; i += 1) {
    if (i % 2 === 0 || i === cols) {
      const x = margin + i * stepX;
      ctx.fillText(String(i), x, margin - 38);
      ctx.fillText(String(i), x, margin + gridH + 38);
    }
  }

  // Números verticais (esquerda e direita)
  for (let j = 0; j <= rows; j += 2) {
    const y = margin + j * stepY;
    ctx.fillText(String(rows - j), margin - 42, y);
    ctx.fillText(String(rows - j), margin + gridW + 42, y);
  }

  // Marca d'água de estúdio
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('MECHA KIT STUDIO • A3 CUTTING MAT', margin + 12, margin + gridH - 22);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function createStudio(container) {
  const scene = new THREE.Scene();
  const dayBg = new THREE.Color('#dde4e9');
  const nightBg = new THREE.Color('#090d16');
  scene.background = dayBg.clone();
  scene.fog = new THREE.Fog(dayBg.getHex(), 18, 36);

  const camera = new THREE.PerspectiveCamera(
    42,
    container.clientWidth / container.clientHeight,
    0.1,
    100
  );
  camera.position.copy(DEFAULT_CAM_POS);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(DEFAULT_TARGET);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 2.6;
  controls.maxDistance = 14;
  controls.maxPolarAngle = Math.PI / 2 - 0.06; // Impede atravessar a mesa
  controls.update();

  // Iluminação de estúdio (3 pontos suave + hemisférica)
  const hemiLight = new THREE.HemisphereLight('#ffffff', '#94a3b8', 0.85);
  hemiLight.position.set(0, 12, 0);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight('#fff8f0', 1.35);
  keyLight.position.set(6, 11, 7);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.width = 2048;
  keyLight.shadow.mapSize.height = 2048;
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 25;
  const d = 7;
  keyLight.shadow.camera.left = -d;
  keyLight.shadow.camera.right = d;
  keyLight.shadow.camera.top = d;
  keyLight.shadow.camera.bottom = -d;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight('#dbeafe', 0.55);
  fillLight.position.set(-7, 6, -4);
  scene.add(fillLight);

  function setNaturalLightEnabled(enabled) {
    const isOn = Boolean(enabled);
    hemiLight.intensity = isOn ? 0.85 : 0.03;
    keyLight.intensity = isOn ? 1.35 : 0.0;
    fillLight.intensity = isOn ? 0.55 : 0.02;

    const bgHex = isOn ? dayBg.getHex() : nightBg.getHex();
    scene.background.setHex(bgHex);
    if (scene.fog) {
      scene.fog.color.setHex(bgHex);
    }
  }

  // Tampo da bancada (madeira clara fosca / laminado de estúdio)
  const deskGeo = new THREE.BoxGeometry(20, 0.4, 14);
  const deskMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 0.78,
    metalness: 0.04
  });
  const desk = new THREE.Mesh(deskGeo, deskMat);
  desk.position.y = -0.22;
  desk.receiveShadow = true;
  scene.add(desk);

  // Tapete de corte verde quadriculado (A3)
  const matTexture = createCuttingMatTexture();
  const matGeo = new THREE.BoxGeometry(8.6, 0.04, 5.7);
  const matEdge = new THREE.MeshStandardMaterial({ color: '#14493b', roughness: 0.88 });
  const matTop = new THREE.MeshStandardMaterial({
    map: matTexture,
    roughness: 0.82,
    metalness: 0.02
  });
  const cuttingMat = new THREE.Mesh(matGeo, [
    matEdge, matEdge, matTop, matEdge, matEdge, matEdge
  ]);
  cuttingMat.position.y = 0;
  cuttingMat.receiveShadow = true;
  scene.add(cuttingMat);

  // Animação suave de reset de câmera
  let isResetting = false;
  function resetCamera() {
    isResetting = true;
  }

  controls.addEventListener('start', () => {
    isResetting = false;
  });

  function update() {
    if (isResetting) {
      camera.position.lerp(DEFAULT_CAM_POS, 0.12);
      controls.target.lerp(DEFAULT_TARGET, 0.12);
      if (
        camera.position.distanceTo(DEFAULT_CAM_POS) < 0.02 &&
        controls.target.distanceTo(DEFAULT_TARGET) < 0.02
      ) {
        camera.position.copy(DEFAULT_CAM_POS);
        controls.target.copy(DEFAULT_TARGET);
        isResetting = false;
      }
    }
    controls.update();
  }

  function resize() {
    const w = container.clientWidth;
    const h = container.clientHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  window.addEventListener('resize', resize);

  return {
    scene,
    camera,
    renderer,
    controls,
    update,
    resetCamera,
    setNaturalLightEnabled
  };
}
