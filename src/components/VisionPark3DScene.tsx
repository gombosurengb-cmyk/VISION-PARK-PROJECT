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
    position: [0.5, 11.5, 34],
    target: [0.2, 7.2, -0.5],
  },
  {
    id: 'corner',
    label: 'Булан',
    position: [-23, 8.2, 23],
    target: [-3.5, 6.8, 0.2],
  },
  {
    id: 'park',
    label: 'Хүрээлэн',
    position: [19, 10.5, 25],
    target: [1.5, 6.5, -0.5],
  },
];

interface LightingMood {
  id: LightingMoodId;
  label: string;
  bgHex: number;
  fogHex: number;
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
  exposure: number;
}

const LIGHTING_MOODS: LightingMood[] = [
  {
    id: 'day',
    label: 'Өдөр',
    bgHex: 0xcbd9e2,
    fogHex: 0xcbd9e2,
    sunHex: 0xfff8ee,
    sunIntensity: 2.35,
    sunPos: [26, 30, 26],
    skyHex: 0xdbeaf5,
    groundHex: 0x565c58,
    hemiIntensity: 1.05,
    rimHex: 0xeaf4fc,
    rimIntensity: 0.6,
    windowGlow: 0.14,
    pierGlow: 0.04,
    exposure: 1.02,
  },
  {
    id: 'golden',
    label: 'Алтан цаг',
    bgHex: 0xd8c8b6,
    fogHex: 0xd8c8b6,
    sunHex: 0xffcf96,
    sunIntensity: 2.45,
    sunPos: [-28, 14, 24],
    skyHex: 0xdbe4ee,
    groundHex: 0x52493d,
    hemiIntensity: 0.85,
    rimHex: 0xffe0b2,
    rimIntensity: 0.72,
    windowGlow: 0.55,
    pierGlow: 0.35,
    exposure: 1.05,
  },
  {
    id: 'twilight',
    label: 'Үдэш',
    bgHex: 0x0f1419,
    fogHex: 0x0f1419,
    sunHex: 0x89aed4,
    sunIntensity: 1.05,
    sunPos: [-22, 20, 24],
    skyHex: 0x2f435a,
    groundHex: 0x131618,
    hemiIntensity: 0.65,
    rimHex: 0x6a8cb5,
    rimIntensity: 0.7,
    windowGlow: 1.25,
    pierGlow: 0.9,
    exposure: 1.12,
  },
];

// Module-scope reusable scratch objects (zero GC in render loop)
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _instColor = new THREE.Color();

/**
 * Creates a rounded chamfered architectural footprint matching Tower A
 * (rectangular core with one angled chamfer corner and smooth rounded corners).
 */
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
    scene.background = new THREE.Color(initialMood.bgHex);
    scene.fog = new THREE.FogExp2(initialMood.fogHex, 0.0072);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.5, 220);
    camera.position.set(...CAMERA_PRESETS[0].position);

    const controls = new OrbitControls(camera, canvas);
    controls.target.set(...CAMERA_PRESETS[0].target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minPolarAngle = 0.2;
    controls.maxPolarAngle = Math.PI / 2 - 0.05;
    controls.minDistance = 16;
    controls.maxDistance = 58;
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
    sunLight.shadow.camera.far = 90;
    const d = 26;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(initialMood.rimHex, initialMood.rimIntensity);
    rimLight.position.set(-24, 15, -24);
    scene.add(rimLight);

    // Architectural Materials matching the 6 Vision Park renders
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const panelTex = createFacadePanelTexture(maxAniso);

    const disposables: Array<{ dispose: () => void }> = [panelTex, envTarget];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      disposables.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      disposables.push(m);
      return m;
    };

    // Crisp off-white architectural horizontal bands (Tower A & Tower B piers)
    const whiteBandMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf1f0ec,
        roughness: 0.42,
        metalness: 0.08,
      }),
    );

    // Pale architectural stone/concrete cladding (Tower B piers & side walls)
    const stonePanelMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: panelTex,
        color: 0xe6e3dc,
        roughness: 0.62,
        metalness: 0.05,
      }),
    );

    // Warm champagne-gold accent trim (Tower B top portal recess & architectural uplight trim)
    const champagneTrimMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd6bfa0,
        emissive: new THREE.Color(0xffce91),
        emissiveIntensity: initialMood.pierGlow,
        roughness: 0.35,
        metalness: 0.35,
      }),
    );

    // Dark charcoal podium mullions & spandrel glass recess
    const darkMullionMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x22262b,
        roughness: 0.45,
        metalness: 0.4,
      }),
    );

    // Sky-reflective blue-tinted architectural curtain glass
    const curtainGlassMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x3b586b,
        metalness: 0.25,
        roughness: 0.07,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        emissive: new THREE.Color(0xffd79e),
        emissiveIntensity: initialMood.windowGlow * 0.22,
      }),
    );

    // Rooftop blue glass lantern crown (Tower A top floor)
    const crownBlueGlassMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x2e5e82,
        metalness: 0.3,
        roughness: 0.06,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
      }),
    );

    // Warm interior window glow plates (visible especially in Golden & Twilight)
    const warmWindowGlowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x334754,
        emissive: new THREE.Color(0xffce85),
        emissiveIntensity: initialMood.windowGlow,
        roughness: 0.28,
        metalness: 0.12,
      }),
    );

    // Translucent glass balcony railings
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

    const plinthMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1b1e21,
        roughness: 0.85,
        metalness: 0.08,
      }),
    );

    const asphaltRoadMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2a2d31,
        roughness: 0.88,
        metalness: 0.02,
      }),
    );

    const lawnMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x4f6344,
        roughness: 0.92,
        metalness: 0.0,
      }),
    );

    const walkwayMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xc9c5bc,
        roughness: 0.8,
        metalness: 0.02,
      }),
    );

    // =========================================================================
    // SITE GROUND, PLINTH, AVENUE & LANDSCAPED PARK
    // =========================================================================
    const siteGroup = new THREE.Group();
    scene.add(siteGroup);

    const horizonPlane = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(120, 64)), lawnMat);
    horizonPlane.rotation.x = -Math.PI / 2;
    horizonPlane.position.y = -0.35;
    horizonPlane.receiveShadow = true;
    siteGroup.add(horizonPlane);

    // Architectural dark obsidian scale-model plinth
    const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(36, 0.65, 28)), plinthMat);
    plinth.position.set(0, -0.325, 0);
    plinth.receiveShadow = true;
    siteGroup.add(plinth);

    // Park green turf deck (y offset >= 0.02 above plinth)
    const parkTurf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(34.6, 0.08, 26.6)), lawnMat);
    parkTurf.position.set(0, 0.02, 0);
    parkTurf.receiveShadow = true;
    siteGroup.add(parkTurf);

    // Street avenue & forecourt curving in front-left of Tower A (matching photos)
    const avenueRoad = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(34.6, 0.09, 6.2)),
      asphaltRoadMat,
    );
    avenueRoad.position.set(0, 0.04, 9.2);
    avenueRoad.receiveShadow = true;
    siteGroup.add(avenueRoad);

    const sideRoad = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(5.2, 0.09, 20.4)),
      asphaltRoadMat,
    );
    sideRoad.position.set(-13.8, 0.04, -1.0);
    sideRoad.receiveShadow = true;
    siteGroup.add(sideRoad);

    // Paved pedestrian promenade & plaza apron
    const walkway = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(27.5, 0.12, 5.2)),
      walkwayMat,
    );
    walkway.position.set(0.5, 0.07, 4.4);
    walkway.receiveShadow = true;
    siteGroup.add(walkway);

    // =========================================================================
    // TOWER A (Left Corner Tower: Rounded-Chamfered Bands + Cantilevered Podium + Crown)
    // =========================================================================
    const towerA = new THREE.Group();
    towerA.position.set(-6.0, 0.12, 0.6);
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

    // 1) Sculpted Cantilevered 3-Level Podium Base (flaring outward toward front-left)
    const podiumLevels = [
      { w: 7.4, d: 6.2, chamfer: 1.6, h: 0.72, ox: -0.4, oz: 0.45, y: 0.0 },
      { w: 8.6, d: 6.7, chamfer: 1.9, h: 0.68, ox: -0.95, oz: 0.65, y: 0.96 },
      { w: 9.2, d: 7.0, chamfer: 2.1, h: 0.64, ox: -1.25, oz: 0.78, y: 1.92 },
    ];

    podiumLevels.forEach((lvl, idx) => {
      const glassShape = createChamferedTowerShape(
        lvl.w - 0.25,
        lvl.d - 0.25,
        lvl.chamfer * 0.92,
        0.55,
      );
      const glassBand = makeExtrudedBand(
        glassShape,
        0.74,
        idx === 0 ? darkMullionMat : curtainGlassMat,
        lvl.y,
        lvl.ox,
        lvl.oz,
      );
      towerA.add(glassBand);

      const bandShape = createChamferedTowerShape(lvl.w, lvl.d, lvl.chamfer, 0.6);
      const whiteRibbon = makeExtrudedBand(
        bandShape,
        0.34,
        whiteBandMat,
        lvl.y + 0.64,
        lvl.ox,
        lvl.oz,
      );
      towerA.add(whiteRibbon);
    });

    // Podium Terrace Glass Railing & Umbrellas (visible in image_cebee55d & image_b9b81769)
    const terraceRailShape = createChamferedTowerShape(9.1, 6.9, 2.05, 0.58);
    const terraceRail = makeExtrudedBand(
      terraceRailShape,
      0.32,
      balconyGlassMat,
      2.9,
      -1.25,
      0.78,
    );
    towerA.add(terraceRail);

    // Subtle terrace canopy umbrellas on the cantilevered podium deck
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

    // 2) Main Tower A Shaft (15 upper stories of alternating white bands & dark glass)
    const shaftStartY = 2.92;
    const floorStep = 0.78;
    const shaftFloors = 15;
    const shaftGlassShape = createChamferedTowerShape(5.55, 5.1, 1.35, 0.45);
    const shaftBandShape = createChamferedTowerShape(5.9, 5.45, 1.4, 0.52);

    // Continuous inner glass core for shaft
    const shaftCore = makeExtrudedBand(
      shaftGlassShape,
      shaftFloors * floorStep,
      curtainGlassMat,
      shaftStartY,
      0,
      0,
    );
    towerA.add(shaftCore);

    // Alternating horizontal white wrap-around slab bands + warm glow bands
    for (let f = 0; f < shaftFloors; f++) {
      const fy = shaftStartY + f * floorStep;

      if (f % 2 === 1) {
        const glowSlice = makeExtrudedBand(
          createChamferedTowerShape(5.58, 5.13, 1.35, 0.45),
          0.36,
          warmWindowGlowMat,
          fy + 0.08,
          0,
          0,
        );
        towerA.add(glowSlice);
      }

      const spandrelBand = makeExtrudedBand(
        shaftBandShape,
        0.28,
        whiteBandMat,
        fy + 0.5,
        0,
        0,
      );
      towerA.add(spandrelBand);
    }

    // 3) Tower A Blue-Glazed Vertical-Finned Crown & Architectural Spire
    const crownY = shaftStartY + shaftFloors * floorStep;
    const crownGlass = makeExtrudedBand(
      createChamferedTowerShape(5.72, 5.28, 1.38, 0.48),
      1.35,
      crownBlueGlassMat,
      crownY,
      0,
      0,
    );
    towerA.add(crownGlass);

    // Vertical white architectural fins around rooftop crown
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

    // Rooftop cap + architectural mast spire
    const roofCap = makeExtrudedBand(
      createChamferedTowerShape(5.85, 5.4, 1.4, 0.5),
      0.16,
      whiteBandMat,
      crownY + 1.35,
      0,
      0,
    );
    towerA.add(roofCap);

    const spireMast = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.03, 0.07, 1.75, 8)),
      darkMullionMat,
    );
    spireMast.position.set(-0.4, crownY + 2.35, -0.2);
    towerA.add(spireMast);

    // Connecting low podium link between Tower A and Tower B
    const connectingLink = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(4.4, 1.15, 2.6)),
      whiteBandMat,
    );
    connectingLink.position.set(-1.5, 0.7, -1.2);
    connectingLink.castShadow = true;
    connectingLink.receiveShadow = true;
    siteGroup.add(connectingLink);

    // =========================================================================
    // TOWER B (Right Wide Residential Slab Block: 3 Portal Bays, Balconies, Overhang Roof)
    // =========================================================================
    const towerB = new THREE.Group();
    towerB.position.set(5.4, 0.12, -1.6);
    siteGroup.add(towerB);

    const bWidth = 11.4;
    const bDepth = 4.6;
    const bFloors = 16;
    const bFloorH = 0.78;
    const bShaftH = bFloors * bFloorH;

    // 1) Recessed Curtain-Wall Core
    const bCore = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(bWidth - 0.35, bShaftH, bDepth - 0.35)),
      curtainGlassMat,
    );
    bCore.position.set(0, bShaftH / 2, 0);
    bCore.castShadow = true;
    bCore.receiveShadow = true;
    towerB.add(bCore);

    // Warm alternating interior window glow slices
    for (let f = 1; f < bFloors; f += 2) {
      const glow = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(bWidth - 0.32, 0.38, bDepth - 0.32)),
        warmWindowGlowMat,
      );
      glow.position.set(0, f * bFloorH + 0.36, 0);
      towerB.add(glow);
    }

    // 2) Pale Stone End Side Walls (left & right elevations)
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

    // 3) Monumental Vertical Portal Piers + Top Crown Headers (3-bay signature from image_cebee55d)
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
      towerB.add(backPier);

      // Subtle warm architectural pier trim inside bays
      const trim = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.1, bShaftH + 0.4, 0.46)),
        champagneTrimMat,
      );
      trim.position.set(px, (bShaftH + 0.4) / 2, bDepth / 2 + 0.07);
      towerB.add(trim);
    });

    // Three projecting top portal headers connecting the piers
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

    // 4) Horizontal floor slab trims + Projecting Glass Balconies across all 3 bays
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

    // 5) Recessed Top Penthouse Floor & Wide Cantilevered Roof Overhang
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
    // INSTANCED PARK TREES & PATHWAY SOLAR POLES (matching foreground photos)
    // =========================================================================
    const treePositions: Array<[number, number, number]> = [
      [-12.2, 4.6, 1.05],
      [-10.8, 5.2, 0.9],
      [-6.8, 5.6, 0.85],
      [-3.1, 5.4, 0.92],
      [0.4, 5.8, 1.05],
      [3.8, 5.3, 0.95],
      [7.4, 5.6, 1.1],
      [10.8, 5.1, 1.0],
      [13.4, 3.8, 1.15],
      [14.0, -0.6, 1.2],
      [13.2, -5.2, 1.1],
      [10.2, -7.8, 1.0],
      [4.2, -8.4, 1.15],
      [-1.8, -8.2, 1.05],
      [-8.5, -7.6, 1.1],
      [-11.8, -4.8, 1.0],
      [12.2, 10.6, 0.95],
      [6.4, 11.4, 0.88],
      [-14.6, 10.4, 0.92],
    ];

    const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.11, 1.1, 7));
    trunkGeo.translate(0, 0.55, 0);
    const trunkMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x4b3f35, roughness: 0.9 }),
    );
    const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
    trunkInst.castShadow = true;

    const canopyGeo = trackGeo(new THREE.ConeGeometry(0.82, 2.35, 8));
    canopyGeo.translate(0, 2.1, 0);
    const foliageMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86 }),
    );
    const canopyInst = new THREE.InstancedMesh(canopyGeo, foliageMat, treePositions.length);
    canopyInst.castShadow = true;
    canopyInst.receiveShadow = true;

    treePositions.forEach(([tx, tz, scale], idx) => {
      _dummy.position.set(tx, 0.06, tz);
      _dummy.rotation.set(0, idx * 0.9, 0);
      _dummy.scale.set(scale, scale, scale);
      _dummy.updateMatrix();
      trunkInst.setMatrixAt(idx, _dummy.matrix);
      canopyInst.setMatrixAt(idx, _dummy.matrix);

      const hue = 0.29 + ((idx % 5) - 2) * 0.015;
      const sat = 0.26 + (idx % 3) * 0.05;
      const light = 0.23 + (idx % 4) * 0.035;
      _instColor.setHSL(hue, sat, light);
      canopyInst.setColorAt(idx, _instColor);
    });

    trunkInst.instanceMatrix.needsUpdate = true;
    canopyInst.instanceMatrix.needsUpdate = true;
    if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
    trunkInst.computeBoundingSphere();
    canopyInst.computeBoundingSphere();
    siteGroup.add(trunkInst, canopyInst);

    // Subtle pathway light poles along promenade (seen in image_f137728c)
    const lampXs = [-8.2, -3.8, 1.2, 6.2, 11.2];
    const poleGeo = trackGeo(new THREE.CylinderGeometry(0.035, 0.045, 1.55, 6));
    poleGeo.translate(0, 0.775, 0);
    const lampInst = new THREE.InstancedMesh(poleGeo, darkMullionMat, lampXs.length);
    lampXs.forEach((lx, idx) => {
      _dummy.position.set(lx, 0.12, 6.55);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      lampInst.setMatrixAt(idx, _dummy.matrix);
    });
    lampInst.instanceMatrix.needsUpdate = true;
    lampInst.computeBoundingSphere();
    siteGroup.add(lampInst);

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
        (scene.background as THREE.Color).setHex(mood.bgHex);
        if (scene.fog instanceof THREE.FogExp2) {
          scene.fog.color.setHex(mood.fogHex);
        }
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
