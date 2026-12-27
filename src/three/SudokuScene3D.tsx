import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type {
  ActiveConflict,
  CellCoord,
  ColorPalette,
  GameMode,
  Grid,
  NotesGrid,
  ShimmerWave,
  SmartHint,
  ThemeId,
} from '../types/sudoku';
import { getReadableColor } from '../utils/themeColor';
import { THEME_3D_PALETTES } from './theme3DConfig';
import {
  buildCellSignature,
  createContactShadowTexture,
  createMicroBumpTexture,
  createThemeSurfaceTexture,
  paintCellFaceCanvas,
} from './proceduralTextures';

interface SudokuScene3DProps {
  variant: 'title' | 'playing';
  puzzle: Grid;
  grid: Grid;
  notes: NotesGrid;
  owners: Grid;
  selected: CellCoord;
  onSelectCell: (coord: CellCoord) => void;
  gameMode: GameMode;
  is3DMode: boolean;
  isPaused: boolean;
  theme: ThemeId;
  colors: ColorPalette;
  autoContrast: boolean;
  activeHint: SmartHint | null;
  activeConflict: ActiveConflict | null;
  shimmerWave: ShimmerWave | null;
  popCell: { r: number; c: number; token: number } | null;
  resetCameraTrigger: number;
  victoryTrigger: number;
}

const CELL_PITCH = 1.02;
const BOX_EXTRA_GAP = 0.14;
const TILE_SIZE = 0.92;
const TILE_HEIGHT = 0.22;
const BOARD_SPAN = CELL_PITCH * 9 + BOX_EXTRA_GAP * 2; // ~9.46
const FRAME_THICKNESS = 0.56;
const BOARD_OUTER = BOARD_SPAN + FRAME_THICKNESS * 2;

const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _dummy = new THREE.Object3D();

function cellCoordToWorldXZ(r: number, c: number): [number, number] {
  const boxC = Math.floor(c / 3);
  const boxR = Math.floor(r / 3);
  const x = (c - 4) * CELL_PITCH + (boxC - 1) * BOX_EXTRA_GAP;
  const z = (r - 4) * CELL_PITCH + (boxR - 1) * BOX_EXTRA_GAP;
  return [x, z];
}

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

interface TileRuntime {
  r: number;
  c: number;
  baseX: number;
  baseZ: number;
  group: THREE.Group;
  bodyMesh: THREE.Mesh;
  bodyMat: THREE.MeshPhysicalMaterial;
  faceMesh: THREE.Mesh;
  faceMat: THREE.MeshStandardMaterial;
  canvas: HTMLCanvasElement;
  texture: THREE.CanvasTexture;
  signature: string;
  // Spring animation state
  y: number;
  vy: number;
  scale: number;
  vScale: number;
  popTimer: number;
  shimmerDelay: number;
  shimmerTimer: number;
  conflictTimer: number;
  baseHex: string;
}

export function SudokuScene3D(props: SudokuScene3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;

  // Track last handled animation tokens so React re-renders never re-trigger animations
  const lastPopTokenRef = useRef<number>(-1);
  const lastConflictTokenRef = useRef<number>(-1);
  const lastShimmerTokenRef = useRef<number>(-1);
  const lastResetCamRef = useRef<number>(props.resetCameraTrigger);
  const lastVictoryRef = useRef<number>(props.victoryTrigger);

  // Dirty flags communicated from React props into the persistent WebGL loop
  const dirtyVisualsRef = useRef<boolean>(true);
  const dirtyThemeRef = useRef<boolean>(true);
  const dirtyCameraRef = useRef<boolean>(true);
  const lastVariantRef = useRef<string>(props.variant);
  const lastModeRef = useRef<boolean>(props.is3DMode);
  const lastThemeRef = useRef<ThemeId>(props.theme);

  useEffect(() => {
    dirtyVisualsRef.current = true;
    if (lastThemeRef.current !== props.theme) {
      lastThemeRef.current = props.theme;
      dirtyThemeRef.current = true;
    }
    if (lastVariantRef.current !== props.variant || lastModeRef.current !== props.is3DMode) {
      lastVariantRef.current = props.variant;
      lastModeRef.current = props.is3DMode;
      dirtyCameraRef.current = true;
    }
  });

  useEffect(() => {
    const mountEl = mountRef.current;
    if (!mountEl) return;

    const isSoftwareGl = detectSoftwareGl();

    // Renderer
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = THEME_3D_PALETTES[propsRef.current.theme].exposure;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(mountEl.clientWidth || window.innerWidth, mountEl.clientHeight || window.innerHeight);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.setAttribute('aria-label', 'Bàn cờ Sudoku 3D tương tác');
    mountEl.appendChild(renderer.domElement);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    // Scene + Fog
    const scene = new THREE.Scene();
    const initialPal = THEME_3D_PALETTES[propsRef.current.theme];
    scene.background = new THREE.Color(initialPal.bgHex);
    scene.fog = new THREE.FogExp2(initialPal.fogHex, 0.0155);

    // Mandatory studio RoomEnvironment reflection map
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Camera
    const aspect = (mountEl.clientWidth || window.innerWidth) / (mountEl.clientHeight || window.innerHeight);
    const camera = new THREE.PerspectiveCamera(36, aspect, 0.5, 140);
    camera.position.set(0, 15.5, 13.5);

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 8.5;
    controls.maxDistance = 54;
    controls.minPolarAngle = 0.04;
    controls.maxPolarAngle = Math.PI * 0.44;
    controls.target.set(0, 0, 0.8);

    // Camera transition target (cleared when arrived or when user grabs controls in 3D mode)
    let camTransitionActive = true;
    const desiredCamPos = new THREE.Vector3();
    const desiredTarget = new THREE.Vector3();
    controls.addEventListener('start', () => {
      if (propsRef.current.variant === 'playing' && propsRef.current.is3DMode) {
        camTransitionActive = false;
      }
    });

    // Studio 3-Point Lighting Rig
    const hemiLight = new THREE.HemisphereLight(
      initialPal.hemiSkyHex,
      initialPal.hemiGroundHex,
      initialPal.hemiIntensity,
    );
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(initialPal.keyLightHex, initialPal.keyLightIntensity);
    keyLight.position.set(10, 19, 11);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 4;
    keyLight.shadow.camera.far = 48;
    const sd = 8.5;
    keyLight.shadow.camera.left = -sd;
    keyLight.shadow.camera.right = sd;
    keyLight.shadow.camera.top = sd;
    keyLight.shadow.camera.bottom = -sd;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(initialPal.rimLightHex, initialPal.rimLightIntensity);
    rimLight.position.set(-12, 10, -13);
    scene.add(rimLight);

    // Micro bump texture shared across tiles
    const microBumpTex = createMicroBumpTexture();

    // Dynamic theme textures
    let frameTex = createThemeSurfaceTexture(propsRef.current.theme, 'frame', maxAnisotropy);
    let floorTex = createThemeSurfaceTexture(propsRef.current.theme, 'floor', maxAnisotropy);

    // 1. Studio Ground Floor Plane
    const floorGeo = new THREE.CircleGeometry(72, 64);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      color: initialPal.floorHex,
      map: floorTex,
      roughness: 0.88,
      metalness: 0.02,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.y = -0.62;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    // Main Board Assembly Group
    const boardGroup = new THREE.Group();
    scene.add(boardGroup);

    // 2. Soft Radial Contact Shadow Plane
    const shadowTex = createContactShadowTexture();
    const contactGeo = new THREE.PlaneGeometry(BOARD_OUTER * 1.75, BOARD_OUTER * 1.75);
    contactGeo.rotateX(-Math.PI / 2);
    const contactMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: initialPal.contactShadowOpacity,
      depthWrite: false,
    });
    const contactShadow = new THREE.Mesh(contactGeo, contactMat);
    contactShadow.position.y = -0.59;
    contactShadow.renderOrder = 1;
    boardGroup.add(contactShadow);

    // 3. Recessed Under-Plinth Base (adds stepped architectural 3D weight)
    const plinthGeo = new RoundedBoxGeometry(BOARD_OUTER - 0.55, 0.34, BOARD_OUTER - 0.55, 3, 0.08);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: initialPal.plinthHex,
      roughness: 0.55,
      metalness: 0.2,
    });
    const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
    plinthMesh.position.y = -0.43;
    plinthMesh.castShadow = true;
    plinthMesh.receiveShadow = true;
    boardGroup.add(plinthMesh);

    // 4. Outer Architectural Frame Slab
    const frameGeo = new RoundedBoxGeometry(BOARD_OUTER, 0.44, BOARD_OUTER, 4, 0.14);
    const frameMat = new THREE.MeshStandardMaterial({
      color: initialPal.frameHex,
      map: frameTex,
      roughness: initialPal.frameRoughness,
      metalness: initialPal.frameMetalness,
    });
    const frameMesh = new THREE.Mesh(frameGeo, frameMat);
    frameMesh.position.y = -0.18;
    frameMesh.castShadow = true;
    frameMesh.receiveShadow = true;
    boardGroup.add(frameMesh);

    // 5. Recessed Inner Grid Bed
    const bedGeo = new THREE.BoxGeometry(BOARD_SPAN + 0.12, 0.08, BOARD_SPAN + 0.12);
    const bedMat = new THREE.MeshStandardMaterial({
      color: initialPal.bedHex,
      roughness: 0.78,
      metalness: 0.06,
    });
    const bedMesh = new THREE.Mesh(bedGeo, bedMat);
    bedMesh.position.y = 0.02;
    bedMesh.receiveShadow = true;
    boardGroup.add(bedMesh);

    // 6. Beveled Inner Accent Trim Rails (4 strips framing the 9x9 grid)
    const trimMat = new THREE.MeshStandardMaterial({
      color: initialPal.trimHex,
      roughness: initialPal.trimRoughness,
      metalness: initialPal.trimMetalness,
      emissive: new THREE.Color(initialPal.trimEmissive),
      emissiveIntensity: initialPal.trimEmissiveIntensity,
    });
    const railLen = BOARD_SPAN + 0.24;
    const railHalf = BOARD_SPAN / 2 + 0.12;
    const railGeoH = new THREE.BoxGeometry(railLen + 0.12, 0.12, 0.1);
    const railGeoV = new THREE.BoxGeometry(0.1, 0.12, railLen + 0.12);
    const railTop = new THREE.Mesh(railGeoH, trimMat);
    railTop.position.set(0, 0.085, -railHalf);
    const railBot = new THREE.Mesh(railGeoH, trimMat);
    railBot.position.set(0, 0.085, railHalf);
    const railLeft = new THREE.Mesh(railGeoV, trimMat);
    railLeft.position.set(-railHalf, 0.085, 0);
    const railRight = new THREE.Mesh(railGeoV, trimMat);
    railRight.position.set(railHalf, 0.085, 0);
    boardGroup.add(railTop, railBot, railLeft, railRight);

    // 7. Four Corner Metallic Anchor Studs
    const studGeo = new THREE.CylinderGeometry(0.12, 0.145, 0.11, 20);
    const studMat = new THREE.MeshStandardMaterial({
      color: initialPal.studHex,
      metalness: initialPal.studMetalness,
      roughness: initialPal.studRoughness,
    });
    const studOffset = BOARD_OUTER / 2 - 0.28;
    const studCorners: Array<[number, number]> = [
      [-studOffset, -studOffset],
      [studOffset, -studOffset],
      [-studOffset, studOffset],
      [studOffset, studOffset],
    ];
    for (const [sx, sz] of studCorners) {
      const stud = new THREE.Mesh(studGeo, studMat);
      stud.position.set(sx, 0.075, sz);
      stud.castShadow = true;
      boardGroup.add(stud);
    }

    // 8. Raised 3x3 Box Divider Rails (cast authentic depth shadows between 3x3 subgrids)
    const dividerMat = new THREE.MeshStandardMaterial({
      color: initialPal.dividerHex,
      roughness: initialPal.dividerRoughness,
      metalness: initialPal.dividerMetalness,
      emissive: new THREE.Color(propsRef.current.theme === 'cyberpunk' ? '#ff00aa' : '#000000'),
      emissiveIntensity: propsRef.current.theme === 'cyberpunk' ? 0.65 : 0,
    });
    const divHGeo = new THREE.BoxGeometry(BOARD_SPAN + 0.04, 0.13, 0.1);
    const divVGeo = new THREE.BoxGeometry(0.1, 0.13, BOARD_SPAN + 0.04);
    const divOffsets = [
      -(1.5 * CELL_PITCH + BOX_EXTRA_GAP * 0.5),
      1.5 * CELL_PITCH + BOX_EXTRA_GAP * 0.5,
    ];
    for (const off of divOffsets) {
      const hBar = new THREE.Mesh(divHGeo, dividerMat);
      hBar.position.set(0, 0.105, off);
      hBar.castShadow = true;
      hBar.receiveShadow = true;
      const vBar = new THREE.Mesh(divVGeo, dividerMat);
      vBar.position.set(off, 0.105, 0);
      vBar.castShadow = true;
      vBar.receiveShadow = true;
      boardGroup.add(hBar, vBar);
    }

    // 9. Selected Cell Glowing Halo Collar (underneath selected tile)
    const collarGeo = new RoundedBoxGeometry(TILE_SIZE + 0.12, 0.08, TILE_SIZE + 0.12, 2, 0.03);
    const collarMat = new THREE.MeshStandardMaterial({
      color: initialPal.accentHex,
      emissive: new THREE.Color(initialPal.accentHex),
      emissiveIntensity: 0.9,
      roughness: 0.25,
      metalness: 0.2,
      transparent: true,
      opacity: 0.9,
    });
    const collarMesh = new THREE.Mesh(collarGeo, collarMat);
    collarMesh.position.y = 0.07;
    boardGroup.add(collarMesh);

    // 10. 81 Individual Beveled 3D Sudoku Keycap Tiles
    const tileBodyGeo = new RoundedBoxGeometry(TILE_SIZE, TILE_HEIGHT, TILE_SIZE, 3, 0.045);
    const tileFaceGeo = new THREE.PlaneGeometry(TILE_SIZE - 0.075, TILE_SIZE - 0.075);
    tileFaceGeo.rotateX(-Math.PI / 2);

    const tiles: TileRuntime[] = [];
    const clickableMeshes: THREE.Object3D[] = [];

    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const [bx, bz] = cellCoordToWorldXZ(r, c);
        const group = new THREE.Group();
        group.position.set(bx, 0.15, bz);

        const bodyMat = new THREE.MeshPhysicalMaterial({
          color: initialPal.tileBaseHex,
          roughness: initialPal.tileRoughness,
          metalness: initialPal.tileMetalness,
          clearcoat: initialPal.tileClearcoat,
          clearcoatRoughness: 0.26,
          bumpMap: microBumpTex,
          bumpScale: 0.004,
        });
        const bodyMesh = new THREE.Mesh(tileBodyGeo, bodyMat);
        bodyMesh.castShadow = true;
        bodyMesh.receiveShadow = true;
        bodyMesh.userData = { r, c };
        group.add(bodyMesh);
        clickableMeshes.push(bodyMesh);

        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 256;
        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = Math.min(maxAnisotropy, 8);
        const faceMat = new THREE.MeshStandardMaterial({
          map: texture,
          roughness: 0.88,
          metalness: 0.0,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        });
        const faceMesh = new THREE.Mesh(tileFaceGeo, faceMat);
        faceMesh.position.y = TILE_HEIGHT / 2 + 0.003;
        faceMesh.userData = { r, c };
        group.add(faceMesh);
        clickableMeshes.push(faceMesh);

        boardGroup.add(group);
        tiles.push({
          r,
          c,
          baseX: bx,
          baseZ: bz,
          group,
          bodyMesh,
          bodyMat,
          faceMesh,
          faceMat,
          canvas,
          texture,
          signature: '',
          y: 0.15,
          vy: 0,
          scale: 1,
          vScale: 0,
          popTimer: 0,
          shimmerDelay: 0,
          shimmerTimer: 0,
          conflictTimer: 0,
          baseHex: initialPal.tileBaseHex,
        });
      }
    }

    // 11. 3D Smart Hint Floating Beacon (rotating emerald octahedron + halo ring)
    const hintGroup = new THREE.Group();
    const hintGeo = new THREE.OctahedronGeometry(0.18, 0);
    const hintMat = new THREE.MeshStandardMaterial({
      color: '#10b981',
      emissive: '#10b981',
      emissiveIntensity: 0.95,
      roughness: 0.18,
      metalness: 0.35,
    });
    const hintCrystal = new THREE.Mesh(hintGeo, hintMat);
    const hintRingGeo = new THREE.TorusGeometry(0.32, 0.032, 12, 32);
    hintRingGeo.rotateX(Math.PI / 2);
    const hintRing = new THREE.Mesh(hintRingGeo, hintMat);
    hintRing.position.y = -0.2;
    hintGroup.add(hintCrystal, hintRing);
    hintGroup.visible = false;
    boardGroup.add(hintGroup);

    // 12. 3D Conflict Laser Beams Container
    const beamGroup = new THREE.Group();
    const beamGeo = new THREE.CylinderGeometry(0.055, 0.055, 1, 12);
    const beamMat = new THREE.MeshBasicMaterial({
      color: '#ff2e4c',
      transparent: true,
      opacity: 0.92,
    });
    boardGroup.add(beamGroup);

    // 13. Subtle Ambient Studio Motes (InstancedMesh around perimeter for cinematic depth)
    const MOTE_COUNT = 32;
    const moteGeo = new THREE.OctahedronGeometry(0.09, 0);
    const moteMat = new THREE.MeshStandardMaterial({
      color: initialPal.accentHex,
      roughness: 0.35,
      metalness: 0.65,
      transparent: true,
      opacity: 0.42,
    });
    const motesMesh = new THREE.InstancedMesh(moteGeo, moteMat, MOTE_COUNT);
    const moteSeeds = Array.from({ length: MOTE_COUNT }, (_, i) => ({
      angle: (i / MOTE_COUNT) * Math.PI * 2 + Math.random() * 0.4,
      radius: 7.4 + Math.random() * 6.5,
      baseY: 0.4 + Math.random() * 3.8,
      speed: 0.05 + Math.random() * 0.08,
      scale: 0.55 + Math.random() * 1.15,
      bobPhase: Math.random() * Math.PI * 2,
    }));
    scene.add(motesMesh);

    // Hover + Click Raycasting (ignoring camera orbit drags!)
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let hoveredCell: CellCoord | null = null;
    let pointerDownPos: { x: number; y: number } | null = null;
    let lastMoveRaycast = 0;

    function updatePointerNdc(clientX: number, clientY: number) {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    }

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      if (propsRef.current.variant !== 'playing' || propsRef.current.isPaused) {
        if (hoveredCell) {
          hoveredCell = null;
          renderer.domElement.style.cursor = 'default';
        }
        return;
      }
      const now = performance.now();
      if (now - lastMoveRaycast < 45) return;
      lastMoveRaycast = now;

      updatePointerNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        const { r, c } = hits[0].object.userData as CellCoord;
        hoveredCell = { r, c };
        renderer.domElement.style.cursor = 'pointer';
      } else {
        hoveredCell = null;
        renderer.domElement.style.cursor = propsRef.current.is3DMode ? 'grab' : 'default';
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!pointerDownPos) return;
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      pointerDownPos = null;
      if (dist > 6) return; // Was dragging to orbit camera!
      if (propsRef.current.variant !== 'playing' || propsRef.current.isPaused) return;

      updatePointerNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        const { r, c } = hits[0].object.userData as CellCoord;
        propsRef.current.onSelectCell({ r, c });
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Camera framing helper respecting viewport aspect ratio + HUD safe zone
    function computeCameraTargets() {
      const p = propsRef.current;
      const w = mountEl!.clientWidth || window.innerWidth;
      const h = mountEl!.clientHeight || window.innerHeight;
      const asp = Math.max(0.45, w / h);

      if (p.variant === 'title') {
        // Hero angled showcase pushed cleanly right for unobstructed left title card
        const shiftX = asp > 1.1 ? -2.6 : 0;
        desiredTarget.set(shiftX, 0.0, 0.3);
        desiredCamPos.set(shiftX + 3.2, asp > 1.1 ? 12.8 : 17.5, asp > 1.1 ? 14.2 : 18.5);
        controls.minPolarAngle = 0.04;
        controls.enableRotate = false;
        controls.enableZoom = false;
        controls.enablePan = false;
      } else if (!p.is3DMode) {
        // Fixed, dead-straight, centered overhead 2D flat mode framed cleanly inside HUD safe zone
        controls.minPolarAngle = 0.0001;
        controls.enableRotate = false;
        controls.enableZoom = false;
        controls.enablePan = false;

        const topSafePx = asp < 0.9 ? 132 : 76;
        const bottomSafePx = asp < 0.9 ? 262 : 254;
        const safeH = Math.max(220, h - topSafePx - bottomSafePx);
        const safeW = Math.max(240, w - (asp < 0.9 ? 28 : 80));
        const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
        const targetPxSize = Math.min(safeH * 0.92, safeW * 0.94);
        const worldHAtBoard = (BOARD_OUTER * h) / targetPxSize;
        const dist = Math.max(16, (worldHAtBoard * 0.5) / tanHalfFov);
        controls.maxDistance = Math.max(54, dist + 8);

        const safeCenterY = (topSafePx + (h - bottomSafePx)) * 0.5;
        const ndcShiftY = (h * 0.5 - safeCenterY) / (h * 0.5);
        const offsetZ = ndcShiftY * worldHAtBoard * 0.5;

        desiredTarget.set(0, 0, offsetZ);
        desiredCamPos.set(0, dist, offsetZ + 0.001);
      } else {
        controls.minPolarAngle = 0.04;
        controls.maxDistance = 54;
        controls.enableRotate = true;
        controls.enableZoom = true;
        controls.enablePan = false;
        // Scale camera distance gracefully on narrow mobile viewports & lift board above bottom HUD
        const portraitBoost = asp < 0.9 ? (0.95 / asp) * 11.4 : 0;
        const distY = asp < 0.9 ? 21.8 + portraitBoost * 0.85 : 19.6;
        const distZ = asp < 0.9 ? 15.8 + portraitBoost * 0.65 : 14.8;
        desiredTarget.set(0, 0, asp < 0.9 ? 2.1 : 3.1);
        desiredCamPos.set(asp < 0.9 ? 0 : 0.75, distY, distZ);
      }
    }

    // Apply initial camera immediately on mount
    computeCameraTargets();
    camera.position.copy(desiredCamPos);
    controls.target.copy(desiredTarget);
    controls.update();
    camTransitionActive = false;

    // Theme updater
    function applyTheme(themeId: ThemeId) {
      const pal = THEME_3D_PALETTES[themeId];
      scene.background = new THREE.Color(pal.bgHex);
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.set(pal.fogHex);
      }
      renderer.toneMappingExposure = pal.exposure;

      const oldFrameTex = frameTex;
      const oldFloorTex = floorTex;
      frameTex = createThemeSurfaceTexture(themeId, 'frame', maxAnisotropy);
      floorTex = createThemeSurfaceTexture(themeId, 'floor', maxAnisotropy);

      floorMat.color.set(pal.floorHex);
      floorMat.map = floorTex;
      floorMat.needsUpdate = true;

      frameMat.color.set(pal.frameHex);
      frameMat.map = frameTex;
      frameMat.roughness = pal.frameRoughness;
      frameMat.metalness = pal.frameMetalness;
      frameMat.needsUpdate = true;

      plinthMat.color.set(pal.plinthHex);
      bedMat.color.set(pal.bedHex);

      trimMat.color.set(pal.trimHex);
      trimMat.roughness = pal.trimRoughness;
      trimMat.metalness = pal.trimMetalness;
      trimMat.emissive.set(pal.trimEmissive);
      trimMat.emissiveIntensity = pal.trimEmissiveIntensity;

      dividerMat.color.set(pal.dividerHex);
      dividerMat.roughness = pal.dividerRoughness;
      dividerMat.metalness = pal.dividerMetalness;
      dividerMat.emissive.set(themeId === 'cyberpunk' ? '#ff00aa' : '#000000');
      dividerMat.emissiveIntensity = themeId === 'cyberpunk' ? 0.65 : 0;

      studMat.color.set(pal.studHex);
      studMat.metalness = pal.studMetalness;
      studMat.roughness = pal.studRoughness;

      collarMat.color.set(pal.accentHex);
      collarMat.emissive.set(pal.accentHex);

      moteMat.color.set(pal.accentHex);
      contactMat.opacity = pal.contactShadowOpacity;

      hemiLight.color.set(pal.hemiSkyHex);
      hemiLight.groundColor.set(pal.hemiGroundHex);
      hemiLight.intensity = pal.hemiIntensity;
      keyLight.color.set(pal.keyLightHex);
      keyLight.intensity = pal.keyLightIntensity;
      rimLight.color.set(pal.rimLightHex);
      rimLight.intensity = pal.rimLightIntensity;

      oldFrameTex.dispose();
      oldFloorTex.dispose();
      dirtyVisualsRef.current = true;
    }

    // Conflict beams builder
    function rebuildConflictBeams(conflict: ActiveConflict | null) {
      while (beamGroup.children.length > 0) {
        beamGroup.remove(beamGroup.children[0]);
      }
      if (!conflict || conflict.targets.length === 0) return;

      const [sx, sz] = cellCoordToWorldXZ(conflict.source.r, conflict.source.c);
      _vecA.set(sx, 0.56, sz);

      for (const tgt of conflict.targets) {
        const [tx, tz] = cellCoordToWorldXZ(tgt.r, tgt.c);
        _vecB.set(tx, 0.56, tz);
        const dist = _vecA.distanceTo(_vecB);
        if (dist < 0.01) continue;

        const mesh = new THREE.Mesh(beamGeo, beamMat);
        mesh.position.addVectors(_vecA, _vecB).multiplyScalar(0.5);
        mesh.scale.set(1, dist, 1);
        const dir = _vecB.clone().sub(_vecA).normalize();
        mesh.quaternion.setFromUnitVectors(_up, dir);
        beamGroup.add(mesh);
      }
    }

    // Sync tile visual textures & states when props change
    function syncBoardVisuals() {
      const p = propsRef.current;
      const pal = THEME_3D_PALETTES[p.theme];
      const sel = p.selected;
      const selVal = p.grid[sel.r]?.[sel.c] ?? 0;
      const selBoxR = Math.floor(sel.r / 3);
      const selBoxC = Math.floor(sel.c / 3);

      const givenColor = getReadableColor(p.colors.given, p.theme, p.autoContrast);
      const p1Color = getReadableColor(p.colors.p1, p.theme, p.autoContrast);
      const p2Color = getReadableColor(p.colors.p2, p.theme, p.autoContrast);
      const notesColor = getReadableColor(p.colors.notes, p.theme, p.autoContrast);

      const conflictSet = new Set<string>();
      if (p.activeConflict) {
        conflictSet.add(`${p.activeConflict.source.r}-${p.activeConflict.source.c}`);
        for (const t of p.activeConflict.targets) {
          conflictSet.add(`${t.r}-${t.c}`);
        }
      }

      // Position collar beneath selected tile
      if (p.variant === 'playing') {
        const [cx, cz] = cellCoordToWorldXZ(sel.r, sel.c);
        collarMesh.visible = true;
        collarMesh.position.set(cx, 0.085, cz);
      } else {
        collarMesh.visible = false;
      }

      // Hint beacon visibility
      if (p.variant === 'playing' && p.activeHint) {
        const [hx, hz] = cellCoordToWorldXZ(p.activeHint.r, p.activeHint.c);
        hintGroup.visible = true;
        hintGroup.position.set(hx, 0.92, hz);
      } else {
        hintGroup.visible = false;
      }

      for (const tile of tiles) {
        const { r, c } = tile;
        const val = p.grid[r]?.[c] ?? 0;
        const isGiven = (p.puzzle[r]?.[c] ?? 0) !== 0;
        const owner = p.owners[r]?.[c] ?? 0;
        const isSelected = p.variant === 'playing' && r === sel.r && c === sel.c;
        const isPeer =
          p.variant === 'playing' &&
          !isSelected &&
          (r === sel.r ||
            c === sel.c ||
            (Math.floor(r / 3) === selBoxR && Math.floor(c / 3) === selBoxC));
        const isSameDigit =
          p.variant === 'playing' && selVal > 0 && val === selVal && !isSelected;
        const isConflict = conflictSet.has(`${r}-${c}`);
        const isHintTarget =
          p.variant === 'playing' &&
          !!p.activeHint &&
          p.activeHint.r === r &&
          p.activeHint.c === c;

        // Title showcase decorative coloring on a few clues
        let valueColor = givenColor;
        if (p.variant === 'title' && isGiven) {
          if ((r + c) % 7 === 0) valueColor = p1Color;
          else if ((r * 3 + c) % 11 === 0) valueColor = p2Color;
        } else if (!isGiven && val > 0) {
          valueColor = p.gameMode === '2P' && owner === 2 ? p2Color : p1Color;
        }

        const bgHex = isGiven ? pal.tileGivenHex : pal.tileBaseHex;
        tile.baseHex = bgHex;

        const faceParams = {
          value: val,
          notes: p.notes[r]?.[c] ?? [],
          isGiven,
          isSelected,
          isPeer,
          isSameDigit,
          isConflict,
          isHintTarget,
          valueColor,
          notesColor,
          highlightColor: p.colors.highlight,
          bgHex,
          accentHex: pal.accentHex,
          theme: p.theme,
          owner,
          is2P: p.gameMode === '2P',
        };

        const sig = buildCellSignature(faceParams);
        if (sig !== tile.signature) {
          tile.signature = sig;
          paintCellFaceCanvas(tile.canvas, faceParams);
          tile.texture.needsUpdate = true;

          // Physical body material tint matching tile state
          tile.bodyMat.color.set(
            isConflict ? '#ef4444' : isSelected ? pal.accentHex : isGiven ? pal.tileEdgeHex : pal.tileBaseHex,
          );
          tile.bodyMat.roughness = isGiven ? pal.tileRoughness : Math.max(0.18, pal.tileRoughness - 0.14);
          tile.bodyMat.clearcoat = isGiven ? pal.tileClearcoat * 0.6 : Math.min(1, pal.tileClearcoat + 0.25);
        }
      }
    }

    // Handle one-shot animation triggers (pop, conflict, shimmer, camera reset, victory wave)
    function processTriggers() {
      const p = propsRef.current;

      if (p.popCell && p.popCell.token !== lastPopTokenRef.current) {
        lastPopTokenRef.current = p.popCell.token;
        const tile = tiles[p.popCell.r * 9 + p.popCell.c];
        if (tile) {
          tile.y = 0.72;
          tile.vy = -1.2;
          tile.scale = 1.18;
          tile.popTimer = 0.42;
        }
      }

      if (p.activeConflict?.token !== lastConflictTokenRef.current) {
        lastConflictTokenRef.current = p.activeConflict?.token ?? -1;
        rebuildConflictBeams(p.activeConflict);
        if (p.activeConflict) {
          const all = [p.activeConflict.source, ...p.activeConflict.targets];
          for (const pt of all) {
            const tile = tiles[pt.r * 9 + pt.c];
            if (tile) tile.conflictTimer = 1.2;
          }
        }
      }

      if (p.shimmerWave && p.shimmerWave.token !== lastShimmerTokenRef.current) {
        lastShimmerTokenRef.current = p.shimmerWave.token;
        for (const sc of p.shimmerWave.cells) {
          const tile = tiles[sc.r * 9 + sc.c];
          if (tile) {
            tile.shimmerDelay = sc.delayMs / 1000;
            tile.shimmerTimer = 0.7;
          }
        }
      }

      if (p.resetCameraTrigger !== lastResetCamRef.current) {
        lastResetCamRef.current = p.resetCameraTrigger;
        dirtyCameraRef.current = true;
      }

      if (p.victoryTrigger !== lastVictoryRef.current) {
        lastVictoryRef.current = p.victoryTrigger;
        for (const tile of tiles) {
          const dist = Math.hypot(tile.r - 4, tile.c - 4);
          tile.shimmerDelay = dist * 0.085;
          tile.shimmerTimer = 1.05;
        }
      }
    }

    // Pre-warm shaders on GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Handle container resize cleanly
    const handleResize = () => {
      const w = mountEl.clientWidth || window.innerWidth;
      const h = mountEl.clientHeight || window.innerHeight;
      if (w < 10 || h < 10) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      computeCameraTargets();
      camTransitionActive = true;
    };
    window.addEventListener('resize', handleResize);

    // Animation loop (paced via afterDraw on software WebGL per Three.js skill!)
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;

      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      const p = propsRef.current;

      if (dirtyThemeRef.current) {
        dirtyThemeRef.current = false;
        applyTheme(p.theme);
      }

      if (dirtyCameraRef.current) {
        dirtyCameraRef.current = false;
        computeCameraTargets();
        camTransitionActive = true;
      }

      processTriggers();

      if (dirtyVisualsRef.current) {
        dirtyVisualsRef.current = false;
        syncBoardVisuals();
      }

      const isFlat2D = p.variant === 'playing' && !p.is3DMode;

      // Gentle alive showcase sway on Title Screen; exact 0° level alignment in play (especially 2D)
      if (p.variant === 'title') {
        boardGroup.rotation.y = Math.sin(elapsed * 0.28) * 0.14 - 0.18;
        boardGroup.rotation.x = Math.sin(elapsed * 0.22) * 0.025 + 0.04;
      } else if (isFlat2D) {
        boardGroup.rotation.set(0, 0, 0);
      } else {
        boardGroup.rotation.y = THREE.MathUtils.damp(boardGroup.rotation.y, 0, 12, dt);
        boardGroup.rotation.x = THREE.MathUtils.damp(boardGroup.rotation.x, 0, 12, dt);
      }

      // Clean uncluttered look in 2D flat mode (hide floating perimeter motes)
      motesMesh.visible = !isFlat2D;

      // Smooth damped camera preset transitions in 3D; immediate crisp lock in 2D flat mode
      if (camTransitionActive) {
        if (isFlat2D) {
          camera.position.copy(desiredCamPos);
          controls.target.copy(desiredTarget);
          camTransitionActive = false;
        } else {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredCamPos.x, 5.5, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredCamPos.y, 5.5, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredCamPos.z, 5.5, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, desiredTarget.x, 5.5, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, desiredTarget.y, 5.5, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, desiredTarget.z, 5.5, dt);
          if (
            camera.position.distanceToSquared(desiredCamPos) < 0.004 &&
            controls.target.distanceToSquared(desiredTarget) < 0.004
          ) {
            camera.position.copy(desiredCamPos);
            controls.target.copy(desiredTarget);
            camTransitionActive = false;
          }
        }
      }
      controls.update();

      // Update 81 3D tile spring kinematics
      const selVal = p.grid[p.selected.r]?.[p.selected.c] ?? 0;
      for (const tile of tiles) {
        const val = p.grid[tile.r]?.[tile.c] ?? 0;
        const isGiven = (p.puzzle[tile.r]?.[tile.c] ?? 0) !== 0;
        const isSelected = p.variant === 'playing' && tile.r === p.selected.r && tile.c === p.selected.c;
        const isHovered =
          p.variant === 'playing' &&
          hoveredCell !== null &&
          tile.r === hoveredCell.r &&
          tile.c === hoveredCell.c;
        const isSameDigit = p.variant === 'playing' && selVal > 0 && val === selVal && !isSelected;

        // Resting physical height profile (flat & uniform in 2D mode, tactile raised in 3D mode)
        let targetY: number;
        if (isFlat2D) {
          targetY = 0.14;
          if (isSelected) targetY += 0.025;
        } else {
          targetY = isGiven ? 0.14 : val > 0 ? 0.2 : 0.12;
          if (isSameDigit) targetY += 0.04;
          if (isHovered && !isSelected) targetY += 0.065;
          if (isSelected) targetY += 0.14;
        }

        // Cascading shimmer Mexican wave bounce
        if (tile.shimmerTimer > 0) {
          if (tile.shimmerDelay > 0) {
            tile.shimmerDelay -= dt;
          } else {
            tile.shimmerTimer = Math.max(0, tile.shimmerTimer - dt);
            const wave = Math.sin((1 - tile.shimmerTimer / 0.7) * Math.PI);
            targetY += Math.max(0, wave) * 0.42;
            tile.bodyMat.emissive.set(p.theme === 'cyberpunk' ? '#00e5ff' : '#facc15');
            tile.bodyMat.emissiveIntensity = Math.max(0, wave) * 0.55;
          }
        } else if (tile.bodyMat.emissiveIntensity > 0.005) {
          tile.bodyMat.emissiveIntensity = THREE.MathUtils.damp(
            tile.bodyMat.emissiveIntensity,
            0,
            8,
            dt,
          );
        }

        // Spring physics on Y
        const kY = 180;
        const dY = 16;
        const accY = (targetY - tile.y) * kY - tile.vy * dY;
        tile.vy += accY * dt;
        tile.y += tile.vy * dt;

        // Scale spring for crisp placement pop
        const targetScale = 1;
        const accS = (targetScale - tile.scale) * 240 - tile.vScale * 18;
        tile.vScale += accS * dt;
        tile.scale += tile.vScale * dt;

        // Conflict shake jitter
        let shakeX = 0;
        if (tile.conflictTimer > 0) {
          tile.conflictTimer = Math.max(0, tile.conflictTimer - dt);
          shakeX = Math.sin(elapsed * 52) * 0.06 * Math.min(1, tile.conflictTimer);
        }

        tile.group.position.set(tile.baseX + shakeX, tile.y, tile.baseZ);
        tile.group.scale.set(tile.scale, 1, tile.scale);
      }

      // Floating rotating Smart Hint crystal beacon
      if (hintGroup.visible) {
        hintGroup.position.y = 0.88 + Math.sin(elapsed * 3.8) * 0.1;
        hintCrystal.rotation.y = elapsed * 2.2;
        hintRing.rotation.z = -elapsed * 1.6;
      }

      // Pulse conflict laser beams smoothly
      if (beamGroup.children.length > 0) {
        beamMat.opacity = 0.65 + Math.sin(elapsed * 16) * 0.3;
      }

      // Update ambient studio motes
      for (let i = 0; i < MOTE_COUNT; i++) {
        const s = moteSeeds[i];
        const ang = s.angle + elapsed * s.speed;
        const mx = Math.cos(ang) * s.radius;
        const mz = Math.sin(ang) * s.radius;
        const my = s.baseY + Math.sin(elapsed * 0.8 + s.bobPhase) * 0.4;
        _dummy.position.set(mx, my, mz);
        _dummy.rotation.set(elapsed * 0.4 + i, elapsed * 0.3 + i * 0.5, 0);
        _dummy.scale.setScalar(s.scale);
        _dummy.updateMatrix();
        motesMesh.setMatrixAt(i, _dummy.matrix);
      }
      motesMesh.instanceMatrix.needsUpdate = true;

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    // First immediate frame scheduling
    motesMesh.frustumCulled = false;
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();

      // Full GPU resource disposal
      floorGeo.dispose();
      floorMat.dispose();
      contactGeo.dispose();
      contactMat.dispose();
      shadowTex.dispose();
      plinthGeo.dispose();
      plinthMat.dispose();
      frameGeo.dispose();
      frameMat.dispose();
      frameTex.dispose();
      floorTex.dispose();
      bedGeo.dispose();
      bedMat.dispose();
      railGeoH.dispose();
      railGeoV.dispose();
      trimMat.dispose();
      studGeo.dispose();
      studMat.dispose();
      divHGeo.dispose();
      divVGeo.dispose();
      dividerMat.dispose();
      collarGeo.dispose();
      collarMat.dispose();
      tileBodyGeo.dispose();
      tileFaceGeo.dispose();
      microBumpTex.dispose();
      hintGeo.dispose();
      hintRingGeo.dispose();
      hintMat.dispose();
      beamGeo.dispose();
      beamMat.dispose();
      moteGeo.dispose();
      moteMat.dispose();
      envTarget.dispose();

      for (const tile of tiles) {
        tile.bodyMat.dispose();
        tile.faceMat.dispose();
        tile.texture.dispose();
      }

      renderer.dispose();
      if (renderer.domElement.parentNode === mountEl) {
        mountEl.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 w-full h-full z-0 select-none"
      style={{ touchAction: 'none' }}
    />
  );
}
