import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';

type CameraPresetId = 'overview' | 'corner' | 'park';
type LightingMoodId = 'day' | 'golden' | 'twilight';

interface CameraPreset {
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'overview',
    label: 'Ерөнхий',
    position: [0.5, 11.2, 35.5],
    target: [0.2, 6.8, -0.5],
  },
  {
    id: 'corner',
    label: 'Булан',
    position: [-23.5, 8.0, 23.5],
    target: [-3.8, 6.4, 0.2],
  },
  {
    id: 'park',
    label: 'Хүрээлэн',
    position: [20.5, 10.2, 26.5],
    target: [1.5, 6.2, -0.5],
  },
];

interface LightingMood {
  id: LightingMoodId;
  label: string;
  fogHex: number;
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  sunHex: number;
  sunIntensity: number;
  sunPos: [number, number, number];
  skyHex: number;
  groundHex: number;
  hemiIntensity: number;
  rimHex: number;
  rimIntensity: number;
  windowGlow: number;
  pierGlow: number;
  lampGlow: number;
  mountainHex: number;
  exposure: number;
}

const LIGHTING_MOODS: LightingMood[] = [
  {
    id: 'day',
    label: 'Өдөр',
    fogHex: 0xd3e2ec,
    skyTop: '#6b9ed0',
    skyMid: '#b5d5ec',
    skyHorizon: '#e5edf2',
    sunHex: 0xfff7ea,
    sunIntensity: 2.35,
    sunPos: [28, 32, 26],
    skyHex: 0xdeecf7,
    groundHex: 0x5c6157,
    hemiIntensity: 1.05,
    rimHex: 0xeaf4fc,
    rimIntensity: 0.62,
    windowGlow: 0.14,
    pierGlow: 0.05,
    lampGlow: 0.15,
    mountainHex: 0x8ea1b0,
    exposure: 1.02,
  },
  {
    id: 'golden',
    label: 'Алтан цаг',
    fogHex: 0xdec8b0,
    skyTop: '#4c6d92',
    skyMid: '#c4ab97',
    skyHorizon: '#f2ca9e',
    sunHex: 0xffc98b,
    sunIntensity: 2.45,
    sunPos: [-30, 13, 24],
    skyHex: 0xdae2ec,
    groundHex: 0x544a3c,
    hemiIntensity: 0.85,
    rimHex: 0xffdeb0,
    rimIntensity: 0.78,
    windowGlow: 0.65,
    pierGlow: 0.42,
    lampGlow: 1.15,
    mountainHex: 0x99877a,
    exposure: 1.04,
  },
  {
    id: 'twilight',
    label: 'Үдэш',
    fogHex: 0x101822,
    skyTop: '#070c14',
    skyMid: '#162436',
    skyHorizon: '#2a394b',
    sunHex: 0x8ab0d8,
    sunIntensity: 1.0,
    sunPos: [-22, 20, 24],
    skyHex: 0x2c4057,
    groundHex: 0x121518,
    hemiIntensity: 0.62,
    rimHex: 0x6a8cb5,
    rimIntensity: 0.72,
    windowGlow: 1.35,
    pierGlow: 0.95,
    lampGlow: 2.2,
    mountainHex: 0x1a2533,
    exposure: 1.14,
  },
];

// Module-scope reusable math helpers (zero GC inside render loop)
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _instColor = new THREE.Color();

function seededRand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function createChamferedTowerShape(
  width: number,
  depth: number,
  chamferFrontLeft: number,
  radius: number,
): THREE.Shape {
  const hw = width / 2;
  const hd = depth / 2;
  const r = Math.min(radius, hw * 0.3, hd * 0.3);

  const pts: Array<[number, number]> = [
    [-hw + chamferFrontLeft, hd],
    [hw, hd],
    [hw, -hd],
    [-hw, -hd],
    [-hw, hd - chamferFrontLeft],
  ];

  const shape = new THREE.Shape();
  const n = pts.length;

  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n];
    const curr = pts[i];
    const next = pts[(i + 1) % n];

    const v1x = prev[0] - curr[0];
    const v1y = prev[1] - curr[1];
    const len1 = Math.hypot(v1x, v1y) || 1;

    const v2x = next[0] - curr[0];
    const v2y = next[1] - curr[1];
    const len2 = Math.hypot(v2x, v2y) || 1;

    const d = Math.min(r, len1 * 0.4, len2 * 0.4);
    const p1x = curr[0] + (v1x / len1) * d;
    const p1y = curr[1] + (v1y / len1) * d;
    const p2x = curr[0] + (v2x / len2) * d;
    const p2y = curr[1] + (v2y / len2) * d;

    if (i === 0) {
      shape.moveTo(p1x, p1y);
    } else {
      shape.lineTo(p1x, p1y);
    }
    shape.quadraticCurveTo(curr[0], curr[1], p2x, p2y);
  }
  shape.closePath();
  return shape;
}

function createSkyTexture(mood: LightingMood): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, mood.skyTop);
    grad.addColorStop(0.38, mood.skyMid);
    grad.addColorStop(0.56, mood.skyHorizon);
    grad.addColorStop(1.0, mood.skyHorizon);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Subtle atmospheric high-altitude wisps
    for (let i = 0; i < 24; i++) {
      const cx = seededRand(i + 1) * 512;
      const cy = 50 + seededRand(i + 40) * 85;
      const rx = 38 + seededRand(i + 80) * 70;
      const ry = 5 + seededRand(i + 120) * 10;
      const alpha = mood.id === 'twilight' ? 0.04 : 0.14;
      const cloudGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, rx);
      cloudGrad.addColorStop(0, `rgba(255, 250, 244, ${alpha})`);
      cloudGrad.addColorStop(1, 'rgba(255, 250, 244, 0)');
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, ry / rx);
      ctx.fillStyle = cloudGrad;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFacadePanelTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#e7e8e6';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(110, 118, 125, 0.18)';
    ctx.lineWidth = 1;
    for (let y = 0; y <= 512; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
    for (let x = 0; x <= 512; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createContextFacadeTexture(
  baseHex: string,
  windowHex: string,
  maxAniso: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 512);
    for (let row = 0; row < 16; row++) {
      for (let col = 0; col < 6; col++) {
        const x = 14 + col * 39;
        const y = 14 + row * 31;
        const lit = seededRand(row * 13 + col * 7) > 0.72;
        ctx.fillStyle = lit ? '#7b735f' : windowHex;
        ctx.fillRect(x, y, 24, 18);
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, 24, 18);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createMeadowGroundTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#5c6a48';
    ctx.fillRect(0, 0, 512, 512);

    // Organic meadow & steppe color variation (matching autumn/late-summer park photos)
    for (let i = 0; i < 650; i++) {
      const x = seededRand(i * 3 + 1) * 512;
      const y = seededRand(i * 3 + 2) * 512;
      const r = 8 + seededRand(i * 3 + 3) * 28;
      const tone = seededRand(i * 7);
      ctx.fillStyle =
        tone < 0.35
          ? 'rgba(116, 114, 72, 0.16)'
          : tone < 0.7
            ? 'rgba(72, 95, 56, 0.18)'
            : 'rgba(136, 128, 86, 0.12)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createAsphaltTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#2c3035';
    ctx.fillRect(0, 0, 512, 256);

    // Fine mineral asphalt speckle
    for (let i = 0; i < 1800; i++) {
      const x = seededRand(i * 5 + 1) * 512;
      const y = seededRand(i * 5 + 2) * 256;
      const bright = seededRand(i * 5 + 3) > 0.5 ? 255 : 0;
      ctx.fillStyle = `rgba(${bright}, ${bright}, ${bright}, 0.045)`;
      ctx.fillRect(x, y, 2, 2);
    }

    // Subtle tire wear paths
    ctx.fillStyle = 'rgba(18, 20, 23, 0.22)';
    ctx.fillRect(0, 48, 512, 34);
    ctx.fillRect(0, 174, 512, 34);

    // Road edge lines
    ctx.fillStyle = 'rgba(235, 236, 232, 0.75)';
    ctx.fillRect(0, 14, 512, 4);
    ctx.fillRect(0, 238, 512, 4);

    // Center dashed lane dividers
    ctx.fillStyle = 'rgba(238, 224, 190, 0.85)';
    for (let x = 16; x < 512; x += 64) {
      ctx.fillRect(x, 125, 34, 5);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(6, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createPaverTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#bdb8ae';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(72, 70, 65, 0.22)';
    ctx.lineWidth = 1.5;
    for (let y = 0; y <= 256; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
    for (let x = 0; x <= 256; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(12, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export default function VisionPark3DScene() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [activePreset, setActivePreset] = useState<CameraPresetId>('overview');
  const [activeMood, setActiveMood] = useState<LightingMoodId>('day');
  const [controlsCollapsed, setControlsCollapsed] = useState(false);
  const [autoOrbit, setAutoOrbit] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const controlsBridgeRef = useRef<{
    setCameraPreset: (presetId: CameraPresetId) => void;
    setLightingMood: (moodId: LightingMoodId) => void;
    setAutoOrbit: (enabled: boolean) => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param) || '');
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const width = container.clientWidth || 1200;
    const height = container.clientHeight || 640;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(canvas);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };
    const handleContextRestored = () => {
      setWebglUnavailable(false);
    };
    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    const initialMood = LIGHTING_MOODS[0];
    scene.background = new THREE.Color(initialMood.fogHex);
    scene.fog = new THREE.FogExp2(initialMood.fogHex, 0.0052);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.5, 280);
    camera.position.set(...CAMERA_PRESETS[0].position);

    const controls = new OrbitControls(camera, canvas);
    controls.target.set(...CAMERA_PRESETS[0].target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minPolarAngle = 0.22;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minDistance = 16;
    controls.maxDistance = 62;
    controls.enablePan = false;
    controls.autoRotate = false;
    controls.autoRotateSpeed = 0.42;
    controls.update();

    // Three-point architectural lighting rig
    const hemiLight = new THREE.HemisphereLight(
      initialMood.skyHex,
      initialMood.groundHex,
      initialMood.hemiIntensity,
    );
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(initialMood.sunHex, initialMood.sunIntensity);
    sunLight.position.set(...initialMood.sunPos);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 4;
    sunLight.shadow.camera.far = 110;
    const d = 34;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(initialMood.rimHex, initialMood.rimIntensity);
    rimLight.position.set(-28, 16, -26);
    scene.add(rimLight);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const disposables: Array<{ dispose: () => void }> = [envTarget];
    const trackTex = <T extends THREE.Texture>(t: T): T => {
      disposables.push(t);
      return t;
    };
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      disposables.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      disposables.push(m);
      return m;
    };

    const skyTextures: Record<LightingMoodId, THREE.CanvasTexture> = {
      day: trackTex(createSkyTexture(LIGHTING_MOODS[0])),
      golden: trackTex(createSkyTexture(LIGHTING_MOODS[1])),
      twilight: trackTex(createSkyTexture(LIGHTING_MOODS[2])),
    };

    const panelTex = trackTex(createFacadePanelTexture(maxAniso));
    const meadowTex = trackTex(createMeadowGroundTexture(maxAniso));
    const asphaltTex = trackTex(createAsphaltTexture(maxAniso));
    const paverTex = trackTex(createPaverTexture(maxAniso));
    const eastAptTex = trackTex(createContextFacadeTexture('#e8e2d2', '#4c5f6b', maxAniso));
    const westAptTex = trackTex(createContextFacadeTexture('#4d5259', '#32414d', maxAniso));

    // =========================================================================
    // SKY DOME & DISTANT BOGD KHAN MOUNTAIN RIDGE
    // =========================================================================
    const skyDomeMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: skyTextures.day,
        side: THREE.BackSide,
        fog: false,
        depthWrite: false,
      }),
    );
    const skyDome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(165, 32, 20)), skyDomeMat);
    scene.add(skyDome);

    const mountainMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: initialMood.mountainHex,
        roughness: 0.96,
        metalness: 0.0,
      }),
    );

    const mountainGroup = new THREE.Group();
    scene.add(mountainGroup);
    const peakCount = 26;
    for (let i = 0; i < peakCount; i++) {
      const angle = (i / peakCount) * Math.PI * 2;
      const dist = 96 + seededRand(i + 10) * 18;
      const ridgeW = 24 + seededRand(i + 20) * 18;
      const ridgeH = 6.5 + seededRand(i + 30) * 11.5;
      // Higher mountain backdrop toward the south/background (-Z / +X)
      const southBoost = Math.sin(angle) < 0 ? 1.35 : 0.7;
      const peak = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(ridgeW, ridgeH * southBoost, 6)),
        mountainMat,
      );
      peak.position.set(
        Math.cos(angle) * dist,
        (ridgeH * southBoost) / 2 - 1.2,
        Math.sin(angle) * dist,
      );
      peak.rotation.y = seededRand(i + 50) * Math.PI;
      mountainGroup.add(peak);
    }

    // =========================================================================
    // ARCHITECTURAL MATERIALS (HERO TOWERS & REALISTIC SITE CONTEXT)
    // =========================================================================
    const whiteBandMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf1f0ec,
        roughness: 0.42,
        metalness: 0.08,
      }),
    );

    const stonePanelMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: panelTex,
        color: 0xe6e3dc,
        roughness: 0.62,
        metalness: 0.05,
      }),
    );

    const champagneTrimMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd6bfa0,
        emissive: new THREE.Color(0xffce91),
        emissiveIntensity: initialMood.pierGlow,
        roughness: 0.35,
        metalness: 0.35,
      }),
    );

    const darkMullionMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x22262b,
        roughness: 0.45,
        metalness: 0.4,
      }),
    );

    const curtainGlassMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x3b586b,
        metalness: 0.28,
        roughness: 0.07,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        emissive: new THREE.Color(0xffd79e),
        emissiveIntensity: initialMood.windowGlow * 0.22,
      }),
    );

    const crownBlueGlassMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x2e5e82,
        metalness: 0.3,
        roughness: 0.06,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
      }),
    );

    const warmWindowGlowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x334754,
        emissive: new THREE.Color(0xffce85),
        emissiveIntensity: initialMood.windowGlow,
        roughness: 0.28,
        metalness: 0.12,
      }),
    );

    const balconyGlassMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x99b9cc,
        transparent: true,
        opacity: 0.52,
        roughness: 0.08,
        metalness: 0.1,
        clearcoat: 1.0,
      }),
    );

    const meadowGroundMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: meadowTex,
        roughness: 0.94,
        metalness: 0.0,
      }),
    );

    const parkTurfMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: meadowTex,
        color: 0x9eb08d,
        roughness: 0.9,
        metalness: 0.0,
      }),
    );

    const asphaltMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: asphaltTex,
        roughness: 0.85,
        metalness: 0.04,
      }),
    );

    const asphaltPlainMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2d3136,
        roughness: 0.86,
        metalness: 0.03,
      }),
    );

    const paverMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: paverTex,
        color: 0xd6d1c7,
        roughness: 0.82,
        metalness: 0.02,
      }),
    );

    const curbMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xc2bdb3,
        roughness: 0.78,
        metalness: 0.04,
      }),
    );

    const laneStripeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xebe9e2,
        roughness: 0.65,
        metalness: 0.0,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );

    const lampHeadMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfff3d8,
        emissive: new THREE.Color(0xffd38c),
        emissiveIntensity: initialMood.lampGlow,
        roughness: 0.2,
      }),
    );

    const solarPanelMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x162b42,
        roughness: 0.18,
        metalness: 0.65,
        clearcoat: 0.9,
      }),
    );

    // =========================================================================
    // CONTINUOUS PARK TERRAIN, ROADS, CURBS, SIDEWALKS & PARKING BAY
    // =========================================================================
    const siteGroup = new THREE.Group();
    scene.add(siteGroup);

    // Seamless ground stretching to mountain horizon
    const horizonPlane = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(155, 72)),
      meadowGroundMat,
    );
    horizonPlane.rotation.x = -Math.PI / 2;
    horizonPlane.position.y = 0;
    horizonPlane.receiveShadow = true;
    siteGroup.add(horizonPlane);

    // Manicured National Garden Park lawn zone around the complex (y >= 0.02 offset)
    const manicuredPark = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(58, 0.06, 46)),
      parkTurfMat,
    );
    manicuredPark.position.set(4, 0.03, -2);
    manicuredPark.receiveShadow = true;
    siteGroup.add(manicuredPark);

    // Gentle park terrain berms in foreground National Garden Park area
    [
      { x: 11.5, z: 16.5, r: 6.2, sx: 1.6, sz: 1.0 },
      { x: -1.5, z: 18.0, r: 5.5, sx: 1.8, sz: 0.9 },
      { x: 20.5, z: 12.0, r: 6.8, sx: 1.4, sz: 1.3 },
      { x: 18.0, z: -15.5, r: 7.4, sx: 1.5, sz: 1.1 },
    ].forEach((m) => {
      const mound = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(m.r, 18, 10)), parkTurfMat);
      mound.scale.set(m.sx, 0.08, m.sz);
      mound.position.set(m.x, 0.0, m.z);
      mound.receiveShadow = true;
      siteGroup.add(mound);
    });

    // Main East-West Avenue (front-left to right in front of complex)
    const mainAvenue = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(110, 0.08, 6.6)), asphaltMat);
    mainAvenue.position.set(0, 0.05, 9.6);
    mainAvenue.receiveShadow = true;
    siteGroup.add(mainAvenue);

    // West North-South Intersection Avenue (left of Tower A, seen in image_3c019277 & image_ea418297)
    const westAvenue = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(6.2, 0.08, 92)),
      asphaltPlainMat,
    );
    westAvenue.position.set(-15.8, 0.055, -8.0);
    westAvenue.receiveShadow = true;
    siteGroup.add(westAvenue);

    // Intersection patch + rounded corner apron
    const intersectionApron = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(7.2, 0.082, 7.2)),
      asphaltPlainMat,
    );
    intersectionApron.position.set(-15.8, 0.056, 9.6);
    intersectionApron.receiveShadow = true;
    siteGroup.add(intersectionApron);

    // Pedestrian Crosswalk Stripes across West Avenue & Main Avenue intersection
    for (let i = -3; i <= 3; i++) {
      const stripeA = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(0.45, 2.2)),
        laneStripeMat,
      );
      stripeA.rotation.x = -Math.PI / 2;
      stripeA.position.set(-11.2, 0.098, 9.6 + i * 0.85);
      siteGroup.add(stripeA);

      const stripeB = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(2.2, 0.45)),
        laneStripeMat,
      );
      stripeB.rotation.x = -Math.PI / 2;
      stripeB.position.set(-15.8 + i * 0.82, 0.098, 5.2);
      siteGroup.add(stripeB);
    }

    // Foreground Parking Strip along Park Promenade (matching image_f137728c)
    const parkingBay = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(20.5, 0.085, 3.6)),
      asphaltPlainMat,
    );
    parkingBay.position.set(-1.5, 0.058, 7.4);
    parkingBay.receiveShadow = true;
    siteGroup.add(parkingBay);

    for (let s = 0; s <= 8; s++) {
      const stallLine = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(0.08, 2.4)),
        laneStripeMat,
      );
      stallLine.rotation.x = -Math.PI / 2;
      stallLine.position.set(-10.8 + s * 2.3, 0.105, 7.4);
      siteGroup.add(stallLine);
    }

    // Raised Granite Curbs & Stone-Paver Pedestrian Promenade
    const plazaPaving = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(29.0, 0.12, 5.4)), paverMat);
    plazaPaving.position.set(0.4, 0.08, 3.6);
    plazaPaving.receiveShadow = true;
    siteGroup.add(plazaPaving);

    const frontCurb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(29.2, 0.15, 0.28)), curbMat);
    frontCurb.position.set(0.4, 0.095, 6.25);
    frontCurb.receiveShadow = true;
    siteGroup.add(frontCurb);

    // Park Footpath meandering south into National Garden Park (matching image_f137728c foreground)
    const parkWalkway = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.09, 26)), paverMat);
    parkWalkway.position.set(1.2, 0.06, 25.5);
    parkWalkway.rotation.y = -0.18;
    parkWalkway.receiveShadow = true;
    siteGroup.add(parkWalkway);

    const eastParkPath = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(40, 0.09, 2.4)), paverMat);
    eastParkPath.position.set(18.0, 0.06, 15.2);
    eastParkPath.rotation.y = 0.08;
    eastParkPath.receiveShadow = true;
    siteGroup.add(eastParkPath);

    // =========================================================================
    // TOWER A (Left Corner Tower: Rounded-Chamfered Bands + Cantilevered Podium + Crown)
    // =========================================================================
    const towerA = new THREE.Group();
    towerA.position.set(-6.0, 0.14, 0.6);
    siteGroup.add(towerA);

    function makeExtrudedBand(
      shape: THREE.Shape,
      height: number,
      mat: THREE.Material,
      yPos: number,
      offsetX = 0,
      offsetZ = 0,
    ): THREE.Mesh {
      const geo = trackGeo(
        new THREE.ExtrudeGeometry(shape, {
          depth: height,
          bevelEnabled: false,
          curveSegments: 10,
        }),
      );
      geo.rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(offsetX, yPos, offsetZ);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      return mesh;
    }

    const podiumLevels = [
      { w: 7.4, d: 6.2, chamfer: 1.6, ox: -0.4, oz: 0.45, y: 0.0 },
      { w: 8.6, d: 6.7, chamfer: 1.9, ox: -0.95, oz: 0.65, y: 0.96 },
      { w: 9.2, d: 7.0, chamfer: 2.1, ox: -1.25, oz: 0.78, y: 1.92 },
    ];

    podiumLevels.forEach((lvl, idx) => {
      const glassShape = createChamferedTowerShape(
        lvl.w - 0.25,
        lvl.d - 0.25,
        lvl.chamfer * 0.92,
        0.55,
      );
      towerA.add(
        makeExtrudedBand(
          glassShape,
          0.74,
          idx === 0 ? darkMullionMat : curtainGlassMat,
          lvl.y,
          lvl.ox,
          lvl.oz,
        ),
      );

      const bandShape = createChamferedTowerShape(lvl.w, lvl.d, lvl.chamfer, 0.6);
      towerA.add(makeExtrudedBand(bandShape, 0.34, whiteBandMat, lvl.y + 0.64, lvl.ox, lvl.oz));
    });

    const terraceRailShape = createChamferedTowerShape(9.1, 6.9, 2.05, 0.58);
    towerA.add(makeExtrudedBand(terraceRailShape, 0.32, balconyGlassMat, 2.9, -1.25, 0.78));

    [-3.9, -4.7].forEach((ux, idx) => {
      const pole = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 6)),
        darkMullionMat,
      );
      pole.position.set(ux, 3.22, 2.2 - idx * 1.1);
      towerA.add(pole);

      const canopy = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.55, 0.18, 8)),
        whiteBandMat,
      );
      canopy.position.set(ux, 3.58, 2.2 - idx * 1.1);
      canopy.castShadow = true;
      towerA.add(canopy);
    });

    const shaftStartY = 2.92;
    const floorStep = 0.78;
    const shaftFloors = 15;
    const shaftGlassShape = createChamferedTowerShape(5.55, 5.1, 1.35, 0.45);
    const shaftBandShape = createChamferedTowerShape(5.9, 5.45, 1.4, 0.52);

    towerA.add(
      makeExtrudedBand(shaftGlassShape, shaftFloors * floorStep, curtainGlassMat, shaftStartY),
    );

    for (let f = 0; f < shaftFloors; f++) {
      const fy = shaftStartY + f * floorStep;
      if (f % 2 === 1) {
        towerA.add(
          makeExtrudedBand(
            createChamferedTowerShape(5.58, 5.13, 1.35, 0.45),
            0.36,
            warmWindowGlowMat,
            fy + 0.08,
          ),
        );
      }
      towerA.add(makeExtrudedBand(shaftBandShape, 0.28, whiteBandMat, fy + 0.5));
    }

    const crownY = shaftStartY + shaftFloors * floorStep;
    towerA.add(
      makeExtrudedBand(
        createChamferedTowerShape(5.72, 5.28, 1.38, 0.48),
        1.35,
        crownBlueGlassMat,
        crownY,
      ),
    );

    const finCount = 12;
    for (let i = 0; i < finCount; i++) {
      const fx = -2.4 + (i / (finCount - 1)) * 4.8;
      const frontFin = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.08, 1.38, 0.14)),
        whiteBandMat,
      );
      frontFin.position.set(fx, crownY + 0.69, 2.66);
      towerA.add(frontFin);

      const backFin = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.08, 1.38, 0.14)),
        whiteBandMat,
      );
      backFin.position.set(fx, crownY + 0.69, -2.66);
      towerA.add(backFin);
    }

    towerA.add(
      makeExtrudedBand(
        createChamferedTowerShape(5.85, 5.4, 1.4, 0.5),
        0.16,
        whiteBandMat,
        crownY + 1.35,
      ),
    );

    const spireMast = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.03, 0.07, 1.75, 8)),
      darkMullionMat,
    );
    spireMast.position.set(-0.4, crownY + 2.35, -0.2);
    towerA.add(spireMast);

    const connectingLink = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(4.4, 1.15, 2.6)),
      whiteBandMat,
    );
    connectingLink.position.set(-1.5, 0.72, -1.2);
    connectingLink.castShadow = true;
    connectingLink.receiveShadow = true;
    siteGroup.add(connectingLink);

    // =========================================================================
    // TOWER B (Right Wide Residential Slab Block: 3 Portal Bays, Balconies, Overhang Roof)
    // =========================================================================
    const towerB = new THREE.Group();
    towerB.position.set(5.4, 0.14, -1.6);
    siteGroup.add(towerB);

    const bWidth = 11.4;
    const bDepth = 4.6;
    const bFloors = 16;
    const bFloorH = 0.78;
    const bShaftH = bFloors * bFloorH;

    const bCore = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(bWidth - 0.35, bShaftH, bDepth - 0.35)),
      curtainGlassMat,
    );
    bCore.position.set(0, bShaftH / 2, 0);
    bCore.castShadow = true;
    bCore.receiveShadow = true;
    towerB.add(bCore);

    for (let f = 1; f < bFloors; f += 2) {
      const glow = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(bWidth - 0.32, 0.38, bDepth - 0.32)),
        warmWindowGlowMat,
      );
      glow.position.set(0, f * bFloorH + 0.36, 0);
      towerB.add(glow);
    }

    [-bWidth / 2 + 0.14, bWidth / 2 - 0.14].forEach((sx) => {
      const sideWall = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.32, bShaftH + 0.9, bDepth)),
        stonePanelMat,
      );
      sideWall.position.set(sx, (bShaftH + 0.9) / 2, 0);
      sideWall.castShadow = true;
      sideWall.receiveShadow = true;
      towerB.add(sideWall);
    });

    const pierXPositions = [-5.45, -1.85, 1.85, 5.45];
    pierXPositions.forEach((px, pIdx) => {
      const pierW = pIdx === 0 || pIdx === 3 ? 0.56 : 0.68;
      const frontPier = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(pierW, bShaftH + 1.35, 0.42)),
        stonePanelMat,
      );
      frontPier.position.set(px, (bShaftH + 1.35) / 2, bDepth / 2 + 0.08);
      frontPier.castShadow = true;
      frontPier.receiveShadow = true;
      towerB.add(frontPier);

      const backPier = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(pierW, bShaftH + 1.35, 0.42)),
        stonePanelMat,
      );
      backPier.position.set(px, (bShaftH + 1.35) / 2, -bDepth / 2 - 0.08);
      backPier.castShadow = true;
      backPier.receiveShadow = true;
      towerB.add(backPier);

      const trim = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.1, bShaftH + 0.4, 0.46)),
        champagneTrimMat,
      );
      trim.position.set(px, (bShaftH + 0.4) / 2, bDepth / 2 + 0.07);
      towerB.add(trim);
    });

    [-3.65, 0, 3.65].forEach((bx) => {
      const header = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(3.25, 0.72, 0.48)),
        stonePanelMat,
      );
      header.position.set(bx, bShaftH + 0.98, bDepth / 2 + 0.1);
      header.castShadow = true;
      towerB.add(header);

      const warmSoffit = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.9, 0.12, 0.38)),
        champagneTrimMat,
      );
      warmSoffit.position.set(bx, bShaftH + 0.58, bDepth / 2 + 0.05);
      towerB.add(warmSoffit);
    });

    const balconyCols = [-4.45, -2.85, -0.8, 0.8, 2.85, 4.45];
    for (let f = 1; f <= bFloors; f++) {
      const fy = f * bFloorH;
      const slabBand = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(bWidth + 0.12, 0.12, bDepth + 0.16)),
        whiteBandMat,
      );
      slabBand.position.set(0, fy, 0);
      slabBand.receiveShadow = true;
      towerB.add(slabBand);

      if (f < bFloors) {
        balconyCols.forEach((cx) => {
          const balSlab = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(1.15, 0.08, 0.5)),
            whiteBandMat,
          );
          balSlab.position.set(cx, fy + 0.02, bDepth / 2 + 0.22);
          balSlab.castShadow = true;
          towerB.add(balSlab);

          const balRail = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(1.13, 0.28, 0.06)),
            balconyGlassMat,
          );
          balRail.position.set(cx, fy + 0.2, bDepth / 2 + 0.44);
          towerB.add(balRail);
        });
      }
    }

    const penthouseCore = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(bWidth - 0.6, 0.95, bDepth - 0.5)),
      curtainGlassMat,
    );
    penthouseCore.position.set(0, bShaftH + 0.48, 0);
    towerB.add(penthouseCore);

    const roofOverhang = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(bWidth + 1.15, 0.26, bDepth + 1.35)),
      whiteBandMat,
    );
    roofOverhang.position.set(0, bShaftH + 1.48, 0.15);
    roofOverhang.castShadow = true;
    towerB.add(roofOverhang);

    // =========================================================================
    // CONTEXTUAL SURROUNDING URBAN BUILDINGS (MATCHING THE 6 SITE RENDERS)
    // =========================================================================
    const contextGroup = new THREE.Group();
    siteGroup.add(contextGroup);

    const eastAptMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: eastAptTex,
        roughness: 0.72,
        metalness: 0.04,
      }),
    );
    const greenCrownMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3f8c54,
        roughness: 0.6,
        metalness: 0.06,
      }),
    );
    const westDarkAptMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: westAptTex,
        roughness: 0.75,
        metalness: 0.08,
      }),
    );
    const tealAnnexMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2c6458,
        roughness: 0.72,
        metalness: 0.06,
      }),
    );
    const ochreAccentMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xb78f42,
        roughness: 0.68,
        metalness: 0.05,
      }),
    );
    const paleMassingMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xdce1e4,
        roughness: 0.85,
        metalness: 0.02,
      }),
    );

    // East Residential Apartment Complex (Cream facade + emerald green crown parapets, image_cebee55d right)
    [
      { x: 18.8, z: -2.2, w: 5.8, h: 10.6, d: 4.8 },
      { x: 25.4, z: -4.8, w: 6.2, h: 11.4, d: 5.0 },
      { x: 24.2, z: 2.2, w: 5.4, h: 9.8, d: 4.6 },
    ].forEach((b) => {
      const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(b.w, b.h, b.d)), eastAptMat);
      body.position.set(b.x, b.h / 2, b.z);
      body.castShadow = true;
      body.receiveShadow = true;
      contextGroup.add(body);

      const greenCrown = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(b.w + 0.16, 1.15, b.d + 0.16)),
        greenCrownMat,
      );
      greenCrown.position.set(b.x, b.h + 0.55, b.z);
      greenCrown.castShadow = true;
      contextGroup.add(greenCrown);
    });

    // Lower white service/podium annex next to East apartments
    const eastLowAnnex = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(8.5, 3.6, 5.2)),
      paleMassingMat,
    );
    eastLowAnnex.position.set(22.2, 1.8, 0.2);
    eastLowAnnex.castShadow = true;
    eastLowAnnex.receiveShadow = true;
    contextGroup.add(eastLowAnnex);

    // West Dark Charcoal Apartment Block + Teal/Ochre Commercial Annex (image_3c019277 & image_ea418297)
    const westTower = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(5.6, 9.6, 8.8)),
      westDarkAptMat,
    );
    westTower.position.set(-23.2, 4.8, -5.8);
    westTower.castShadow = true;
    westTower.receiveShadow = true;
    contextGroup.add(westTower);

    // Vertical glazed stairwell spine on west tower (seen in image_ea418297)
    const stairwellGlass = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.18, 9.2, 1.6)),
      curtainGlassMat,
    );
    stairwellGlass.position.set(-20.38, 4.6, -5.8);
    contextGroup.add(stairwellGlass);

    const tealAnnex = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(5.4, 4.2, 6.2)),
      tealAnnexMat,
    );
    tealAnnex.position.set(-23.0, 2.1, -13.6);
    tealAnnex.castShadow = true;
    tealAnnex.receiveShadow = true;
    contextGroup.add(tealAnnex);

    const ochreBand = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(5.48, 3.8, 1.4)),
      ochreAccentMat,
    );
    ochreBand.position.set(-23.0, 1.9, -12.6);
    contextGroup.add(ochreBand);

    // Far-West Pale Urban Context Massing (seen on far left of image_cebee55d)
    [
      { x: -33.5, z: -1.5, w: 6.4, h: 11.2, d: 6.4 },
      { x: -34.2, z: -10.5, w: 7.0, h: 10.4, d: 6.8 },
      { x: -31.8, z: 6.2, w: 8.4, h: 4.5, d: 5.2 },
    ].forEach((m) => {
      const mass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(m.w, m.h, m.d)), paleMassingMat);
      mass.position.set(m.x, m.h / 2, m.z);
      mass.castShadow = true;
      mass.receiveShadow = true;
      contextGroup.add(mass);
    });

    // =========================================================================
    // REALISTIC SCALE CARS (PARKED & AVENUE TRAFFIC, IMAGE_F137728C & IMAGE_3C019277)
    // =========================================================================
    const wheelMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x16181a, roughness: 0.78, metalness: 0.15 }),
    );
    const carGlassMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x1e2c36,
        roughness: 0.08,
        metalness: 0.35,
        clearcoat: 1.0,
      }),
    );
    const headlightMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfff8e6,
        emissive: new THREE.Color(0xffe6b0),
        emissiveIntensity: initialMood.lampGlow * 0.9,
      }),
    );
    const carBodyMats = [0xefede8, 0xb8bec4, 0x22262b, 0x3b4d5e, 0x7d3230].map((hex) =>
      trackMat(
        new THREE.MeshPhysicalMaterial({
          color: hex,
          roughness: 0.24,
          metalness: 0.55,
          clearcoat: 0.9,
          clearcoatRoughness: 0.1,
        }),
      ),
    );

    const chassisGeo = trackGeo(new THREE.BoxGeometry(1.75, 0.38, 0.86));
    const cabinGeo = trackGeo(new THREE.BoxGeometry(0.95, 0.32, 0.74));
    const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 10));
    wheelGeo.rotateX(Math.PI / 2);
    const lightStripGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.1, 0.66));

    function createScaleCar(colorIdx: number): THREE.Group {
      const car = new THREE.Group();
      const bodyMat = carBodyMats[colorIdx % carBodyMats.length];

      const chassis = new THREE.Mesh(chassisGeo, bodyMat);
      chassis.position.y = 0.28;
      chassis.castShadow = true;
      car.add(chassis);

      const cabin = new THREE.Mesh(cabinGeo, carGlassMat);
      cabin.position.set(-0.08, 0.56, 0);
      cabin.castShadow = true;
      car.add(cabin);

      const lamps = new THREE.Mesh(lightStripGeo, headlightMat);
      lamps.position.set(0.86, 0.3, 0);
      car.add(lamps);

      [
        [-0.52, 0.16, 0.42],
        [0.52, 0.16, 0.42],
        [-0.52, 0.16, -0.42],
        [0.52, 0.16, -0.42],
      ].forEach(([wx, wy, wz]) => {
        const w = new THREE.Mesh(wheelGeo, wheelMat);
        w.position.set(wx, wy, wz);
        car.add(w);
      });

      return car;
    }

    // Parked cars in front parking bay (image_f137728c)
    [-9.6, -7.2, -5.0, -2.7, -0.3, 2.0, 4.3, 6.6].forEach((cx, idx) => {
      const car = createScaleCar(idx);
      car.position.set(cx, 0.09, 7.4);
      car.rotation.y = Math.PI / 2 + (idx % 2 === 0 ? 0.02 : -0.02);
      siteGroup.add(car);
    });

    // Moving traffic cars on main avenue & intersection (image_3c019277 & image_ea418297)
    [
      { x: -9.5, z: 10.9, ry: 0, c: 0 },
      { x: 4.5, z: 10.9, ry: 0, c: 2 },
      { x: -3.2, z: 8.6, ry: Math.PI, c: 1 },
      { x: -14.7, z: 3.5, ry: Math.PI / 2, c: 3 },
      { x: -16.9, z: -2.2, ry: -Math.PI / 2, c: 0 },
    ].forEach((v) => {
      const car = createScaleCar(v.c);
      car.position.set(v.x, 0.09, v.z);
      car.rotation.y = v.ry;
      siteGroup.add(car);
    });

    // =========================================================================
    // MULTI-PART ORGANIC BROADLEAF TREES, EVERGREENS, BENCHES & SOLAR LAMPS
    // =========================================================================
    // 1) Broadleaf deciduous park trees (trunk + 3 organic rounded canopy lobes)
    const broadleafSpecs: Array<[number, number, number]> = [
      [-12.2, 4.8, 1.05],
      [-10.4, 5.2, 0.92],
      [-6.5, 5.5, 0.88],
      [-2.8, 5.3, 0.95],
      [0.6, 5.7, 1.05],
      [4.2, 5.4, 0.98],
      [8.0, 5.5, 1.12],
      [11.4, 5.0, 1.02],
      [13.8, 3.6, 1.15],
      [14.2, -0.8, 1.2],
      [13.4, -5.4, 1.1],
      [10.2, -8.0, 1.02],
      [4.0, -8.4, 1.16],
      [-2.0, -8.2, 1.08],
      [-8.6, -7.8, 1.1],
      [-12.0, -4.6, 1.02],
      [-19.5, 13.8, 1.18],
      [-14.2, 15.4, 1.08],
      [-6.5, 14.8, 1.0],
      [4.5, 14.5, 1.1],
      [10.8, 14.2, 1.16],
      [16.5, 13.5, 1.08],
      [21.8, 11.4, 1.14],
      [14.2, 19.8, 1.22],
      [-1.8, 21.5, 1.15],
      [-9.5, 20.2, 1.18],
      [8.2, 22.4, 1.25],
      [-21.2, 5.4, 1.05],
      [-20.8, 1.2, 0.95],
      [17.2, -9.8, 1.15],
    ];

    const barkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4c3f34, roughness: 0.92 }));
    const deciduousMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.84 }),
    );

    const bTrunkGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.12, 1.35, 7));
    bTrunkGeo.translate(0, 0.675, 0);
    const bLobeMainGeo = trackGeo(new THREE.DodecahedronGeometry(0.86, 1));
    bLobeMainGeo.translate(0, 1.95, 0);
    const bLobeSideAGeo = trackGeo(new THREE.DodecahedronGeometry(0.64, 1));
    bLobeSideAGeo.translate(0.42, 1.65, 0.25);
    const bLobeSideBGeo = trackGeo(new THREE.DodecahedronGeometry(0.6, 1));
    bLobeSideBGeo.translate(-0.38, 1.72, -0.28);

    const bTrunkInst = new THREE.InstancedMesh(bTrunkGeo, barkMat, broadleafSpecs.length);
    const bLobeMainInst = new THREE.InstancedMesh(
      bLobeMainGeo,
      deciduousMat,
      broadleafSpecs.length,
    );
    const bLobeAInst = new THREE.InstancedMesh(
      bLobeSideAGeo,
      deciduousMat,
      broadleafSpecs.length,
    );
    const bLobeBInst = new THREE.InstancedMesh(
      bLobeSideBGeo,
      deciduousMat,
      broadleafSpecs.length,
    );
    bTrunkInst.castShadow = true;
    bLobeMainInst.castShadow = true;
    bLobeMainInst.receiveShadow = true;
    bLobeAInst.castShadow = true;
    bLobeBInst.castShadow = true;

    broadleafSpecs.forEach(([tx, tz, scale], idx) => {
      _dummy.position.set(tx, 0.05, tz);
      _dummy.rotation.set(0, idx * 1.15, 0);
      _dummy.scale.set(scale, scale, scale);
      _dummy.updateMatrix();

      bTrunkInst.setMatrixAt(idx, _dummy.matrix);
      bLobeMainInst.setMatrixAt(idx, _dummy.matrix);
      bLobeAInst.setMatrixAt(idx, _dummy.matrix);
      bLobeBInst.setMatrixAt(idx, _dummy.matrix);

      // Mix sage greens & warm autumn-gold Mongolian park foliage hues
      const isAutumnTouch = idx % 6 === 2;
      const hue = isAutumnTouch ? 0.13 + (idx % 3) * 0.015 : 0.26 + ((idx % 4) - 1.5) * 0.02;
      const sat = isAutumnTouch ? 0.36 : 0.28;
      const light = 0.26 + (idx % 4) * 0.035;
      _instColor.setHSL(hue, sat, light);
      bLobeMainInst.setColorAt(idx, _instColor);
      _instColor.offsetHSL(0.01, -0.02, 0.025);
      bLobeAInst.setColorAt(idx, _instColor);
      _instColor.offsetHSL(-0.01, 0, -0.02);
      bLobeBInst.setColorAt(idx, _instColor);
    });

    [bTrunkInst, bLobeMainInst, bLobeAInst, bLobeBInst].forEach((inst) => {
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.computeBoundingSphere();
      siteGroup.add(inst);
    });

    // 2) Tiered Conical Evergreen Pines along promenade & park (image_9f5a2509 foreground)
    const pineSpecs: Array<[number, number, number]> = [
      [-9.2, 5.9, 0.95],
      [-4.8, 6.0, 0.9],
      [-0.8, 6.1, 1.02],
      [2.6, 5.9, 0.92],
      [6.2, 6.0, 1.0],
      [9.8, 5.8, 0.96],
      [13.4, 6.2, 1.05],
      [16.8, 7.2, 1.1],
      [-11.2, 14.2, 1.05],
      [-3.5, 16.5, 1.0],
      [6.8, 17.8, 1.12],
      [13.5, 16.4, 1.08],
      [19.5, 16.8, 1.15],
      [24.5, 13.8, 1.06],
      [-18.2, 18.2, 1.08],
      [-14.5, -10.5, 1.1],
      [0.8, -11.2, 1.14],
      [11.2, -11.8, 1.08],
    ];

    const pineLowerGeo = trackGeo(new THREE.ConeGeometry(0.75, 1.35, 8));
    pineLowerGeo.translate(0, 1.05, 0);
    const pineMidGeo = trackGeo(new THREE.ConeGeometry(0.58, 1.15, 8));
    pineMidGeo.translate(0, 1.78, 0);
    const pineTopGeo = trackGeo(new THREE.ConeGeometry(0.38, 0.95, 8));
    pineTopGeo.translate(0, 2.42, 0);
    const pineMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 }));

    const pTrunkInst = new THREE.InstancedMesh(bTrunkGeo, barkMat, pineSpecs.length);
    const pLowerInst = new THREE.InstancedMesh(pineLowerGeo, pineMat, pineSpecs.length);
    const pMidInst = new THREE.InstancedMesh(pineMidGeo, pineMat, pineSpecs.length);
    const pTopInst = new THREE.InstancedMesh(pineTopGeo, pineMat, pineSpecs.length);
    pLowerInst.castShadow = true;
    pMidInst.castShadow = true;
    pTopInst.castShadow = true;

    pineSpecs.forEach(([px, pz, scale], idx) => {
      _dummy.position.set(px, 0.05, pz);
      _dummy.rotation.set(0, idx * 0.7, 0);
      _dummy.scale.set(scale, scale, scale);
      _dummy.updateMatrix();
      pTrunkInst.setMatrixAt(idx, _dummy.matrix);
      pLowerInst.setMatrixAt(idx, _dummy.matrix);
      pMidInst.setMatrixAt(idx, _dummy.matrix);
      pTopInst.setMatrixAt(idx, _dummy.matrix);

      _instColor.setHSL(0.35 + (idx % 3) * 0.015, 0.3, 0.16 + (idx % 4) * 0.02);
      pLowerInst.setColorAt(idx, _instColor);
      pMidInst.setColorAt(idx, _instColor);
      pTopInst.setColorAt(idx, _instColor);
    });

    [pTrunkInst, pLowerInst, pMidInst, pTopInst].forEach((inst) => {
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.computeBoundingSphere();
      siteGroup.add(inst);
    });

    // 3) Composite Solar Park Light Poles (visible prominently in image_f137728c)
    const solarPoleGeo = trackGeo(new THREE.CylinderGeometry(0.04, 0.055, 2.35, 7));
    solarPoleGeo.translate(0, 1.175, 0);
    const solarPanelGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.04, 0.34));
    const lampEmitterGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.06, 0.14));

    const solarPolePositions: Array<[number, number, number]> = [
      [-9.4, 13.2, 0],
      [-5.2, 13.4, 0],
      [-1.0, 13.5, 0],
      [3.2, 13.6, 0],
      [7.6, 13.4, 0],
      [12.0, 13.2, 0],
      [16.4, 13.4, 0],
      [-1.4, 20.5, 0.2],
      [3.5, 21.8, -0.2],
    ];

    solarPolePositions.forEach(([lx, lz, ry]) => {
      const poleGrp = new THREE.Group();
      poleGrp.position.set(lx, 0.06, lz);
      poleGrp.rotation.y = ry;

      const mast = new THREE.Mesh(solarPoleGeo, darkMullionMat);
      mast.castShadow = true;
      poleGrp.add(mast);

      const panel = new THREE.Mesh(solarPanelGeo, solarPanelMat);
      panel.position.set(0, 2.42, 0.05);
      panel.rotation.x = 0.48;
      poleGrp.add(panel);

      const lamp = new THREE.Mesh(lampEmitterGeo, lampHeadMat);
      lamp.position.set(0, 2.15, -0.2);
      poleGrp.add(lamp);

      siteGroup.add(poleGrp);
    });

    // 4) Avenue Streetlight Poles (image_3c019277 & image_ea418297)
    const streetPoleGeo = trackGeo(new THREE.CylinderGeometry(0.05, 0.075, 4.2, 7));
    streetPoleGeo.translate(0, 2.1, 0);
    const crossArmGeo = trackGeo(new THREE.BoxGeometry(1.5, 0.06, 0.06));
    const streetLampGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.08, 0.16));

    [
      [-13.0, 12.6, 0],
      [-3.5, 12.6, 0],
      [6.5, 12.6, 0],
      [15.5, 12.6, 0],
      [-13.0, -0.5, Math.PI / 2],
      [-13.0, -10.5, Math.PI / 2],
    ].forEach(([sx, sz, ry]) => {
      const sGrp = new THREE.Group();
      sGrp.position.set(sx, 0.06, sz);
      sGrp.rotation.y = ry;

      const mast = new THREE.Mesh(streetPoleGeo, curbMat);
      mast.castShadow = true;
      sGrp.add(mast);

      const arm = new THREE.Mesh(crossArmGeo, curbMat);
      arm.position.set(0, 4.15, 0);
      sGrp.add(arm);

      const lampL = new THREE.Mesh(streetLampGeo, lampHeadMat);
      lampL.position.set(-0.68, 4.08, 0);
      sGrp.add(lampL);

      const lampR = new THREE.Mesh(streetLampGeo, lampHeadMat);
      lampR.position.set(0.68, 4.08, 0);
      sGrp.add(lampR);

      siteGroup.add(sGrp);
    });

    // 5) Minimalist Park Benches along Pedestrian Promenade
    const benchWoodMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x7c5a3c, roughness: 0.72 }),
    );
    const benchSeatGeo = trackGeo(new THREE.BoxGeometry(1.15, 0.08, 0.42));
    const benchLegGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.26, 0.36));

    [-5.8, -1.2, 3.6, 8.8].forEach((bx) => {
      const bench = new THREE.Group();
      bench.position.set(bx, 0.14, 5.2);
      const seat = new THREE.Mesh(benchSeatGeo, benchWoodMat);
      seat.position.y = 0.26;
      seat.castShadow = true;
      bench.add(seat);
      [-0.45, 0.45].forEach((lx) => {
        const leg = new THREE.Mesh(benchLegGeo, darkMullionMat);
        leg.position.set(lx, 0.13, 0);
        bench.add(leg);
      });
      siteGroup.add(bench);
    });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // =========================================================================
    // COALESCED ON-DEMAND RENDERING & SMOOTH DAMPED TRANSITIONS
    // =========================================================================
    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let transitioning = false;
    let autoRotateEnabled = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      try {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } catch {
        frameId = window.setTimeout(cb, 80);
      }
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        if (disposed) return;
        renderDirty = false;
        const delta = Math.min((now - lastTime) / 1000, 0.1);
        lastTime = now;

        let needsFollowUp = false;

        if (transitioning) {
          const lambda = 6.5;
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, lambda, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, lambda, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, lambda, delta);

          controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLook.x, lambda, delta);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLook.y, lambda, delta);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLook.z, lambda, delta);

          if (
            camera.position.distanceToSquared(_targetPos) < 0.01 &&
            controls.target.distanceToSquared(_targetLook) < 0.01
          ) {
            camera.position.copy(_targetPos);
            controls.target.copy(_targetLook);
            transitioning = false;
          } else {
            needsFollowUp = true;
          }
        }

        const didControlMove = controls.update();
        if (didControlMove && controls.enableDamping) {
          needsFollowUp = true;
        }
        if (autoRotateEnabled && !isSoftwareGl) {
          needsFollowUp = true;
        }

        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (disposed) return;
          if (renderDirty || needsFollowUp) {
            requestRender();
          }
        };

        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    const onControlStart = () => {
      transitioning = false;
    };
    const onControlChange = () => {
      requestRender();
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('change', onControlChange);

    controlsBridgeRef.current = {
      setCameraPreset: (presetId: CameraPresetId) => {
        const preset = CAMERA_PRESETS.find((p) => p.id === presetId) ?? CAMERA_PRESETS[0];
        _targetPos.set(...preset.position);
        _targetLook.set(...preset.target);
        if (isSoftwareGl) {
          camera.position.copy(_targetPos);
          controls.target.copy(_targetLook);
          transitioning = false;
        } else {
          transitioning = true;
        }
        requestRender();
      },
      setLightingMood: (moodId: LightingMoodId) => {
        const mood = LIGHTING_MOODS.find((m) => m.id === moodId) ?? LIGHTING_MOODS[0];
        (scene.background as THREE.Color).setHex(mood.fogHex);
        if (scene.fog instanceof THREE.FogExp2) {
          scene.fog.color.setHex(mood.fogHex);
        }
        skyDomeMat.map = skyTextures[moodId];
        skyDomeMat.needsUpdate = true;
        mountainMat.color.setHex(mood.mountainHex);
        sunLight.color.setHex(mood.sunHex);
        sunLight.intensity = mood.sunIntensity;
        sunLight.position.set(...mood.sunPos);
        hemiLight.color.setHex(mood.skyHex);
        hemiLight.groundColor.setHex(mood.groundHex);
        hemiLight.intensity = mood.hemiIntensity;
        rimLight.color.setHex(mood.rimHex);
        rimLight.intensity = mood.rimIntensity;
        warmWindowGlowMat.emissiveIntensity = mood.windowGlow;
        curtainGlassMat.emissiveIntensity = mood.windowGlow * 0.22;
        champagneTrimMat.emissiveIntensity = mood.pierGlow;
        lampHeadMat.emissiveIntensity = mood.lampGlow;
        headlightMat.emissiveIntensity = mood.lampGlow * 0.9;
        renderer.toneMappingExposure = mood.exposure;
        requestRender();
      },
      setAutoOrbit: (enabled: boolean) => {
        autoRotateEnabled = enabled && !isSoftwareGl;
        controls.autoRotate = autoRotateEnabled;
        requestRender();
      },
    };

    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 1200;
      const h = container.clientHeight || 640;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', handleResize);

    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', onControlChange);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.dispose();
      disposables.forEach((dItem) => dItem.dispose());
      renderer.dispose();
    };
  }, []);

  const handlePresetClick = (presetId: CameraPresetId) => {
    setActivePreset(presetId);
    controlsBridgeRef.current?.setCameraPreset(presetId);
  };

  const handleMoodClick = (moodId: LightingMoodId) => {
    setActiveMood(moodId);
    controlsBridgeRef.current?.setLightingMood(moodId);
  };

  const handleToggleAutoOrbit = () => {
    const next = !autoOrbit;
    setAutoOrbit(next);
    controlsBridgeRef.current?.setAutoOrbit(next);
  };

  return (
    <div className="relative w-full h-[520px] md:h-[640px] rounded-xl overflow-hidden border border-white/15 bg-[#0F1419] shadow-[0_24px_60px_-18px_rgba(0,0,0,0.72),inset_0_1px_0_0_rgba(255,255,255,0.2)]">
      {webglUnavailable ? (
        <div className="relative w-full h-full">
          <img
            src="/assets/aistudio/image_cebee55d.png"
            alt="Vision Park 3D архитектурын загвар"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D0E]/85 via-transparent to-transparent flex items-end p-8">
            <p className="text-sm text-[#F3F1EC]">
              Vision Park — Хоёр цамхаг болон цэцэрлэгт хүрээлэнгийн ерөнхий архитектур.
            </p>
          </div>
        </div>
      ) : (
        <>
          <div
            ref={mountRef}
            className="w-full h-full cursor-grab active:cursor-grabbing"
            aria-label="Vision Park 3D интерактив загвар"
          />

          <div className="pointer-events-none absolute top-4 left-4 md:top-5 md:left-6">
            <span className="inline-block px-3 py-1.5 rounded-md text-xs font-medium bg-[#0B0D0E]/82 text-[#F3F1EC] border border-white/10 tracking-wide">
              Чирж эргүүлэх · Томруулж харах
            </span>
          </div>

          {/* Collapsible Bottom Control Dock (solid rgba surface without backdrop-filter over WebGL) */}
          <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center max-w-[94vw]">
            <button
              type="button"
              onClick={() => setControlsCollapsed((prev) => !prev)}
              className="mb-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-[#0B0D0E]/90 text-[#F3F1EC] border border-white/12 hover:bg-[#1A1E21] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              aria-expanded={!controlsCollapsed}
            >
              {controlsCollapsed ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Хяналт</span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Нуух</span>
                </>
              )}
            </button>

            <div
              className={`transition-all duration-200 origin-bottom ${
                controlsCollapsed
                  ? 'opacity-0 translate-y-4 pointer-events-none h-0 overflow-hidden'
                  : 'opacity-100 translate-y-0'
              }`}
            >
              <div className="flex flex-wrap md:flex-nowrap items-center justify-center gap-3 px-4 py-2.5 rounded-xl bg-[#0B0D0E]/92 border border-white/12 text-[#F3F1EC] shadow-2xl">
                <div className="flex items-center gap-1" role="group" aria-label="Камерын өнцөг">
                  {CAMERA_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handlePresetClick(preset.id)}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        activePreset === preset.id
                          ? 'bg-[#C8A977] text-[#0B0D0E] font-semibold'
                          : 'text-[#F3F1EC]/75 hover:text-[#F3F1EC] hover:bg-white/10'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <div className="hidden md:block w-px h-5 bg-white/15" aria-hidden="true" />

                <div className="flex items-center gap-1" role="group" aria-label="Гэрэлтүүлэг">
                  {LIGHTING_MOODS.map((mood) => (
                    <button
                      key={mood.id}
                      type="button"
                      onClick={() => handleMoodClick(mood.id)}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        activeMood === mood.id
                          ? 'bg-[#F3F1EC] text-[#0B0D0E] font-semibold'
                          : 'text-[#F3F1EC]/75 hover:text-[#F3F1EC] hover:bg-white/10'
                      }`}
                    >
                      {mood.label}
                    </button>
                  ))}
                </div>

                <div className="hidden md:block w-px h-5 bg-white/15" aria-hidden="true" />

                <button
                  type="button"
                  onClick={handleToggleAutoOrbit}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    autoOrbit
                      ? 'bg-[#C8A977] text-[#0B0D0E] font-semibold'
                      : 'text-[#F3F1EC]/75 hover:text-[#F3F1EC] hover:bg-white/10'
                  }`}
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Эргэлт</span>
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
