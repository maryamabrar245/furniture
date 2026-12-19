import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import type { ModelType, ProductColorOption } from '../types/index.ts';

interface Product3DViewerProps {
  modelType: ModelType;
  productName: string;
  colors: ProductColorOption[];
  selectedColor: ProductColorOption;
  onSelectColor?: (color: ProductColorOption) => void;
  heightClass?: string;
}

type CameraPreset = 'studio' | 'front' | 'side' | 'top';

const PRESET_COORDS: Record<CameraPreset, [number, number, number]> = {
  studio: [2.4, 1.55, 2.7],
  front: [0, 1.15, 3.3],
  side: [3.2, 1.1, 0.2],
  top: [0.01, 3.6, 0.85],
};

function buildFurnitureGroup(
  modelType: ModelType,
  primaryHex: string,
): { group: THREE.Group; primaryMaterials: THREE.MeshPhysicalMaterial[] } {
  const group = new THREE.Group();
  const primaryMaterials: THREE.MeshPhysicalMaterial[] = [];

  const mainColor = new THREE.Color(primaryHex || '#DDD3C2');
  const primaryMat = new THREE.MeshPhysicalMaterial({
    color: mainColor,
    roughness: modelType === 'dining_table' || modelType === 'coffee_table' || modelType === 'nightstand' ? 0.58 : 0.84,
    metalness: 0.04,
    sheen: modelType === 'sofa' || modelType === 'lounge_chair' || modelType === 'platform_bed' ? 0.65 : 0,
    sheenRoughness: 0.7,
    sheenColor: new THREE.Color('#FAF6F0'),
    clearcoat: modelType === 'vessel' ? 0.35 : 0,
  });
  primaryMaterials.push(primaryMat);

  const walnutMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#5A3E2B'),
    roughness: 0.48,
    metalness: 0.05,
  });

  const oakMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#7C5F43'),
    roughness: 0.58,
    metalness: 0.03,
  });

  const bronzeMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#8D6A43'),
    roughness: 0.24,
    metalness: 0.92,
    anisotropy: 0.7,
  });

  const alabasterMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#F5E9D3'),
    emissive: new THREE.Color('#F2B863'),
    emissiveIntensity: 0.48,
    roughness: 0.32,
    metalness: 0.0,
    clearcoat: 0.4,
  });

  const linenMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#E6DFD3'),
    roughness: 0.92,
    metalness: 0.0,
  });

  const darkAccentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#302D2A'),
    roughness: 0.88,
    metalness: 0.02,
  });

  if (modelType === 'sofa') {
    // 1. Recessed oak plinth
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.09, 0.84), oakMat);
    plinth.position.set(0, 0.045, 0);
    group.add(plinth);

    // 2. Lower upholstered chassis
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.22, 0.94), primaryMat);
    base.position.set(0, 0.2, 0);
    group.add(base);

    // 3-5. Three plush seat cushions
    for (let i = -1; i <= 1; i++) {
      const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.14, 0.82), primaryMat);
      cushion.position.set(i * 0.74, 0.37, 0.04);
      group.add(cushion);
    }

    // 6. Sculpted wrap backrest
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.48, 0.22), primaryMat);
    back.position.set(0, 0.52, -0.36);
    group.add(back);

    // 7-8. Left & Right curved armrests
    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.42, 0.92), primaryMat);
      arm.position.set(side * 1.05, 0.49, 0);
      group.add(arm);
    }

    // 9-10. Accent linen pillows
    const pillow1 = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.32, 0.1), linenMat);
    pillow1.position.set(-0.75, 0.56, -0.18);
    pillow1.rotation.z = 0.08;
    pillow1.rotation.x = -0.16;
    group.add(pillow1);

    const pillow2 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 0.1), darkAccentMat);
    pillow2.position.set(0.76, 0.55, -0.18);
    pillow2.rotation.z = -0.07;
    pillow2.rotation.x = -0.18;
    group.add(pillow2);
  } else if (modelType === 'lounge_chair') {
    // 1-4. Four tapered walnut legs
    const legGeo = new THREE.CylinderGeometry(0.024, 0.017, 0.38, 16);
    const legCoords: [number, number, number, number][] = [
      [-0.34, 0.19, 0.32, -0.08],
      [0.34, 0.19, 0.32, -0.08],
      [-0.34, 0.18, -0.32, 0.16],
      [0.34, 0.18, -0.32, 0.16],
    ];
    legCoords.forEach(([x, y, z, tilt]) => {
      const leg = new THREE.Mesh(legGeo, walnutMat);
      leg.position.set(x, y, z);
      leg.rotation.x = tilt;
      group.add(leg);
    });

    // 5-6. Sculpted side arm rails
    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 0.72), walnutMat);
      arm.position.set(side * 0.35, 0.52, 0.0);
      arm.rotation.x = 0.09;
      group.add(arm);

      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.24, 14), walnutMat);
      post.position.set(side * 0.35, 0.42, 0.32);
      group.add(post);

      // Brass joinery pin
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.07, 12), bronzeMat);
      pin.rotation.z = Math.PI / 2;
      pin.position.set(side * 0.35, 0.52, -0.32);
      group.add(pin);
    }

    // 7. Under-seat timber frame
    const seatFrame = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.64), walnutMat);
    seatFrame.position.set(0, 0.32, 0.02);
    seatFrame.rotation.x = -0.08;
    group.add(seatFrame);

    // 8. Contoured sling seat cushion
    const seatCushion = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.1, 0.62), primaryMat);
    seatCushion.position.set(0, 0.39, 0.04);
    seatCushion.rotation.x = -0.1;
    group.add(seatCushion);

    // 9. Reclined backrest cushion
    const backCushion = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.52, 0.1), primaryMat);
    backCushion.position.set(0, 0.64, -0.25);
    backCushion.rotation.x = -0.28;
    group.add(backCushion);
  } else if (modelType === 'dining_table') {
    // 1. Thick travertine / oak tabletop
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.075, 1.05), primaryMat);
    top.position.set(0, 0.74, 0);
    group.add(top);

    // 2. Recessed aged-bronze reveal plate
    const reveal = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.025, 0.88), bronzeMat);
    reveal.position.set(0, 0.695, 0);
    group.add(reveal);

    // 3-4. Twin fluted pedestals + bronze collar rings
    for (const side of [-1, 1]) {
      const pedCore = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.67, 28), primaryMat);
      pedCore.position.set(side * 0.68, 0.34, 0);
      group.add(pedCore);

      const footRing = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.24, 0.03, 32), bronzeMat);
      footRing.position.set(side * 0.68, 0.015, 0);
      group.add(footRing);

      // Fluting ribs around each pedestal
      for (let r = 0; r < 12; r++) {
        const angle = (r / 12) * Math.PI * 2;
        const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.64, 10), primaryMat);
        rib.position.set(
          side * 0.68 + Math.cos(angle) * 0.215,
          0.34,
          Math.sin(angle) * 0.215,
        );
        group.add(rib);
      }
    }
  } else if (modelType === 'coffee_table') {
    // 1. Circular travertine slab
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.065, 48), primaryMat);
    top.position.set(0, 0.38, 0);
    group.add(top);

    // 2. Recessed bronze shadow collar
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.022, 40), bronzeMat);
    collar.position.set(0, 0.34, 0);
    group.add(collar);

    // 3. Central fluted stone drum
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.32, 32), primaryMat);
    drum.position.set(0, 0.17, 0);
    group.add(drum);

    // 4. Bronze base plinth ring
    const baseRing = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.025, 32), bronzeMat);
    baseRing.position.set(0, 0.0125, 0);
    group.add(baseRing);

    // 5. Fluting ribs
    for (let r = 0; r < 14; r++) {
      const angle = (r / 14) * Math.PI * 2;
      const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.31, 8), primaryMat);
      rib.position.set(Math.cos(angle) * 0.315, 0.17, Math.sin(angle) * 0.315);
      group.add(rib);
    }
  } else if (modelType === 'floor_lamp') {
    // 1. Weighted bronze base
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.045, 32), bronzeMat);
    base.position.set(0, 0.0225, 0);
    group.add(base);

    // 2-4. Sculpted tripod struts
    for (let i = 0; i < 3; i++) {
      const angle = (i / 3) * Math.PI * 2;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(angle) * 0.19, 0.04, Math.sin(angle) * 0.19),
        new THREE.Vector3(Math.cos(angle) * 0.09, 0.55, Math.sin(angle) * 0.09),
        new THREE.Vector3(Math.cos(angle) * 0.045, 1.32, Math.sin(angle) * 0.045),
      ]);
      const strut = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.018, 10, false), bronzeMat);
      group.add(strut);
    }

    // 5. Stem neck & brass collar
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 24), bronzeMat);
    collar.position.set(0, 1.34, 0);
    group.add(collar);

    // 6. Carved alabaster dome shade
    const shadePts = [
      new THREE.Vector2(0.01, 0.36),
      new THREE.Vector2(0.14, 0.33),
      new THREE.Vector2(0.25, 0.21),
      new THREE.Vector2(0.31, 0.02),
      new THREE.Vector2(0.29, 0.0),
      new THREE.Vector2(0.23, 0.19),
      new THREE.Vector2(0.12, 0.3),
      new THREE.Vector2(0.01, 0.32),
    ];
    const shadeGeo = new THREE.LatheGeometry(shadePts, 40);
    const shade = new THREE.Mesh(shadeGeo, alabasterMat);
    shade.position.set(0, 1.36, 0);
    group.add(shade);

    // 7. Warm inner bulb glow sphere
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.065, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xffe4ad }),
    );
    bulb.position.set(0, 1.48, 0);
    group.add(bulb);
  } else if (modelType === 'table_lamp') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.04, 32), bronzeMat);
    base.position.set(0, 0.02, 0);
    group.add(base);

    for (let i = 0; i < 3; i++) {
      const angle = (i / 3) * Math.PI * 2;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(angle) * 0.12, 0.04, Math.sin(angle) * 0.12),
        new THREE.Vector3(Math.cos(angle) * 0.05, 0.42, Math.sin(angle) * 0.05),
      ]);
      const strut = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.016, 10, false), bronzeMat);
      group.add(strut);
    }

    const shade = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.52),
      alabasterMat,
    );
    shade.material.side = THREE.DoubleSide;
    shade.position.set(0, 0.44, 0);
    group.add(shade);
  } else if (modelType === 'platform_bed') {
    // 1. Timber platform base
    const platform = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.24, 2.22), primaryMat);
    platform.position.set(0, 0.16, 0);
    group.add(platform);

    // 2. Recessed plinth
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.06, 2.04), darkAccentMat);
    plinth.position.set(0, 0.03, 0);
    group.add(plinth);

    // 3. Timber headboard
    const headboard = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.72, 0.09), primaryMat);
    headboard.position.set(0, 0.54, -1.06);
    headboard.rotation.x = -0.05;
    group.add(headboard);

    // 4. Linen mattress
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.22, 2.0), linenMat);
    mattress.position.set(0, 0.38, 0.04);
    group.add(mattress);

    // 5. Charcoal linen throw blanket
    const throwBlanket = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.04, 0.75), darkAccentMat);
    throwBlanket.position.set(0, 0.495, 0.58);
    group.add(throwBlanket);

    // 6-7. Pillows
    for (const side of [-0.46, 0.46]) {
      const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.14, 0.46), linenMat);
      pillow.position.set(side, 0.54, -0.74);
      pillow.rotation.x = 0.22;
      group.add(pillow);
    }
  } else if (modelType === 'nightstand') {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.52), bronzeMat);
    plinth.position.set(0, 0.025, 0);
    group.add(plinth);

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.58, 0.58), primaryMat);
    body.position.set(0, 0.34, 0);
    group.add(body);

    const drawerFace = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.16, 0.03), walnutMat);
    drawerFace.position.set(0, 0.48, 0.295);
    group.add(drawerFace);

    const pull = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.015, 0.025), bronzeMat);
    pull.position.set(0, 0.48, 0.32);
    group.add(pull);
  } else {
    // 'vessel': Lathe sculpted stoneware vessel + bronze plinth
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.05, 32), bronzeMat);
    foot.position.set(0, 0.025, 0);
    group.add(foot);

    const pts = [
      new THREE.Vector2(0.01, 0.05),
      new THREE.Vector2(0.18, 0.05),
      new THREE.Vector2(0.32, 0.28),
      new THREE.Vector2(0.34, 0.56),
      new THREE.Vector2(0.22, 0.82),
      new THREE.Vector2(0.16, 0.96),
      new THREE.Vector2(0.2, 1.04),
      new THREE.Vector2(0.17, 1.04),
      new THREE.Vector2(0.13, 0.92),
      new THREE.Vector2(0.01, 0.88),
    ];
    const vaseGeo = new THREE.LatheGeometry(pts, 44);
    const vase = new THREE.Mesh(vaseGeo, primaryMat);
    group.add(vase);
  }

  // Center & enable shadows on all children
  const box = new THREE.Box3().setFromObject(group);
  const center = new THREE.Vector3();
  box.getCenter(center);
  group.position.x -= center.x;
  group.position.z -= center.z;
  group.position.y -= box.min.y;

  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  return { group, primaryMaterials };
}

export const Product3DViewer: React.FC<Product3DViewerProps> = ({
  modelType,
  productName,
  colors,
  selectedColor,
  onSelectColor,
  heightClass = 'h-[440px] lg:h-[520px]',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [preset, setPreset] = useState<CameraPreset>('studio');
  const [wireframe, setWireframe] = useState(false);
  const [controlsCollapsed, setControlsCollapsed] = useState(false);

  const primaryMaterialsRef = useRef<THREE.MeshPhysicalMaterial[]>([]);
  const targetCameraPosRef = useRef<THREE.Vector3 | null>(null);
  const requestRenderRef = useRef<() => void>(() => {});

  // Update material color smoothly without rebuilding the WebGL scene
  useEffect(() => {
    const newCol = new THREE.Color(selectedColor?.hex || '#DDD3C2');
    primaryMaterialsRef.current.forEach((mat) => {
      mat.color.copy(newCol);
      mat.wireframe = wireframe;
      mat.needsUpdate = true;
    });
    requestRenderRef.current();
  }, [selectedColor, wireframe]);

  // Smooth camera preset transitions
  useEffect(() => {
    const coords = PRESET_COORDS[preset];
    targetCameraPosRef.current = new THREE.Vector3(coords[0], coords[1], coords[2]);
    requestRenderRef.current();
  }, [preset]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 480;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#EFEAE1');
    scene.fog = new THREE.Fog('#EFEAE1', 7, 16);

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 40);
    camera.position.set(2.4, 1.55, 2.7);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // Warm key light + cool Hemisphere fill + Rim light
    const hemi = new THREE.HemisphereLight(0xf6f3ee, 0xc9bfb0, 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff4e2, 2.1);
    keyLight.position.set(3.5, 5.2, 3.8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -2.8;
    keyLight.shadow.camera.right = 2.8;
    keyLight.shadow.camera.top = 2.8;
    keyLight.shadow.camera.bottom = -2.8;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xdfe7ef, 0.85);
    rimLight.position.set(-3.5, 3.0, -3.2);
    scene.add(rimLight);

    // Subtle limestone studio stage floor + radial contact shadow disc
    const floorGeo = new THREE.CircleGeometry(6.5, 64);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xeae3d7,
      roughness: 0.92,
      metalness: 0.0,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.005;
    floor.receiveShadow = true;
    scene.add(floor);

    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 256;
    shadowCanvas.height = 256;
    const sctx = shadowCanvas.getContext('2d');
    if (sctx) {
      const grad = sctx.createRadialGradient(128, 128, 18, 128, 128, 126);
      grad.addColorStop(0, 'rgba(24, 23, 21, 0.28)');
      grad.addColorStop(0.55, 'rgba(24, 23, 21, 0.11)');
      grad.addColorStop(1, 'rgba(24, 23, 21, 0)');
      sctx.fillStyle = grad;
      sctx.fillRect(0, 0, 256, 256);
    }
    const contactTex = new THREE.CanvasTexture(shadowCanvas);
    contactTex.colorSpace = THREE.SRGBColorSpace;
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 3.2),
      new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false }),
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.002;
    scene.add(contactShadow);

    // Build subject
    const { group, primaryMaterials } = buildFurnitureGroup(modelType, selectedColor?.hex || '#DDD3C2');
    primaryMaterialsRef.current = primaryMaterials;
    scene.add(group);

    // Frame camera target on vertical midpoint
    const box = new THREE.Box3().setFromObject(group);
    const boxSize = new THREE.Vector3();
    box.getSize(boxSize);
    const lookY = Math.max(0.35, boxSize.y * 0.45);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, lookY, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 1.4;
    controls.maxDistance = 6.5;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.update();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const delta = Math.min(clock.getDelta(), 0.05);

        let animating = false;
        if (targetCameraPosRef.current) {
          const target = targetCameraPosRef.current;
          if (isSoftwareGl) {
            camera.position.copy(target);
            targetCameraPosRef.current = null;
          } else {
            camera.position.x = THREE.MathUtils.damp(camera.position.x, target.x, 7, delta);
            camera.position.y = THREE.MathUtils.damp(camera.position.y, target.y, 7, delta);
            camera.position.z = THREE.MathUtils.damp(camera.position.z, target.z, 7, delta);
            if (camera.position.distanceTo(target) < 0.015) {
              camera.position.copy(target);
              targetCameraPosRef.current = null;
            } else {
              animating = true;
            }
          }
        }

        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || animating) {
            requestRender();
          }
        };
        if (isSoftwareGl) {
          afterDraw(done);
        } else {
          done();
        }
      });
    }

    requestRenderRef.current = requestRender;

    const handleControlStart = () => {
      targetCameraPosRef.current = null;
    };
    controls.addEventListener('start', handleControlStart);
    controls.addEventListener('change', requestRender);

    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 480;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', handleResize);

    // Initial render
    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', handleControlStart);
      controls.removeEventListener('change', requestRender);
      controls.dispose();
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
          else mesh.material.dispose();
        }
      });
      contactTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [modelType]);

  return (
    <div className={`relative w-full ${heightClass} bg-[#EFEAE1] border border-[#E5DFD5] overflow-hidden select-none`}>
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" aria-label={`Interactive 3D view of ${productName}`} />

      {/* Top-left subtle studio label */}
      <div className="pointer-events-none absolute top-4 left-4 bg-[#F7F4EF]/92 border border-[#E5DFD5] px-3 py-1.5 text-[11px] tracking-wider uppercase text-[#57534E]">
        3D Studio · Drag to Orbit · Scroll to Zoom
      </div>

      {/* Collapsible Bottom Control Dock (solid background, no backdrop-blur over WebGL) */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-[min(92%,640px)] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setControlsCollapsed((prev) => !prev)}
          className="mb-1.5 px-3 py-1 bg-[#F7F4EF] border border-[#E5DFD5] text-[11px] tracking-wider uppercase text-[#181715] flex items-center gap-1.5 hover:border-[#9A744B] transition-colors whitespace-nowrap"
        >
          {controlsCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          {controlsCollapsed ? 'Show Studio Controls' : 'Hide Controls'}
        </button>

        {!controlsCollapsed && (
          <div className="w-full bg-[#F7F4EF] border border-[#E5DFD5] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-sm">
            {/* Finish Swatches */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] uppercase tracking-wider text-[#57534E] whitespace-nowrap">Finish</span>
              <div className="flex items-center gap-1.5">
                {colors.map((c) => {
                  const active = c.name === selectedColor?.name;
                  return (
                    <button
                      key={c.name}
                      type="button"
                      title={c.name}
                      onClick={() => onSelectColor?.(c)}
                      className={`w-5 h-5 rounded-full border transition-transform ${
                        active ? 'border-[#181715] scale-110 ring-1 ring-[#9A744B] ring-offset-1' : 'border-[#D5CEC3] hover:scale-105'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  );
                })}
              </div>
            </div>

            {/* Camera Angle Presets */}
            <div className="flex items-center gap-1">
              {(['studio', 'front', 'side', 'top'] as CameraPreset[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPreset(p)}
                  className={`px-2.5 py-1 text-[11px] uppercase tracking-wider transition-colors whitespace-nowrap ${
                    preset === p
                      ? 'bg-[#181715] text-[#F7F4EF]'
                      : 'text-[#57534E] hover:text-[#181715] hover:bg-[#EFEAE1]'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>

            {/* Wireframe / Reset */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setWireframe((w) => !w)}
                className={`px-2.5 py-1 text-[11px] uppercase tracking-wider border transition-colors whitespace-nowrap ${
                  wireframe
                    ? 'border-[#9A744B] bg-[#9A744B] text-white'
                    : 'border-[#E5DFD5] text-[#57534E] hover:text-[#181715]'
                }`}
              >
                Mesh
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreset('studio');
                  targetCameraPosRef.current = new THREE.Vector3(...PRESET_COORDS.studio);
                  requestRenderRef.current();
                }}
                title="Reset Camera"
                className="p-1.5 border border-[#E5DFD5] text-[#57534E] hover:text-[#181715] transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
