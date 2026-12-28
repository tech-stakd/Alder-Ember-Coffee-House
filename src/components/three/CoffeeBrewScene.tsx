import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

interface CoffeeBrewSceneProps {
  /** Scroll or showcase progress in [0, 1] */
  progress: number;
  /** Ambient hero mode gently loops subtle pour & steam animation */
  ambient?: boolean;
  className?: string;
}

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createStonewareTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#F5EFE6');
  grad.addColorStop(0.6, '#ECE3D5');
  grad.addColorStop(1, '#DFD2BF');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle kiln-fired ceramic speckles
  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = Math.random() * 1.4 + 0.3;
    const alpha = Math.random() * 0.22 + 0.04;
    ctx.fillStyle = i % 3 === 0 ? `rgba(74, 53, 37, ${alpha})` : `rgba(128, 98, 72, ${alpha})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle hand-thrown horizontal wheel rings
  ctx.strokeStyle = 'rgba(130, 105, 82, 0.06)';
  ctx.lineWidth = 1.5;
  for (let y = 16; y < 512; y += 22) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createWalnutTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#3B281B';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 120; i++) {
    const y = (i / 120) * 512;
    const shade = 38 + Math.sin(i * 0.4) * 14 + Math.random() * 10;
    ctx.strokeStyle = `rgba(${Math.round(shade + 24)}, ${Math.round(shade + 6)}, ${Math.round(shade - 8)}, 0.45)`;
    ctx.lineWidth = 3 + Math.random() * 6;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 32) {
      ctx.lineTo(x, y + Math.sin(x * 0.015 + i * 0.3) * 4);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 122);
  grad.addColorStop(0, 'rgba(18, 11, 6, 0.72)');
  grad.addColorStop(0.5, 'rgba(18, 11, 6, 0.34)');
  grad.addColorStop(1, 'rgba(18, 11, 6, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

function createSteamTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  const grad = ctx.createRadialGradient(128, 134, 8, 128, 128, 112);
  grad.addColorStop(0, 'rgba(255, 248, 238, 0.42)');
  grad.addColorStop(0.45, 'rgba(248, 239, 226, 0.18)');
  grad.addColorStop(1, 'rgba(248, 239, 226, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawCoffeeSurface(
  ctx: CanvasRenderingContext2D,
  latteArtAmount: number,
  pourRipple: number
) {
  const size = 512;
  const cx = size / 2;
  const cy = size / 2;

  // Base rich espresso crema gradient
  const baseGrad = ctx.createRadialGradient(cx, cy, 18, cx, cy, size * 0.5);
  const cremaLight = latteArtAmount * 0.85;
  baseGrad.addColorStop(0, cremaLight > 0.3 ? '#8F5930' : '#4C2B17');
  baseGrad.addColorStop(0.58, cremaLight > 0.3 ? '#774521' : '#331B0E');
  baseGrad.addColorStop(0.9, '#492713');
  baseGrad.addColorStop(1, '#261309');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  // Subtle crema tiger-striping speckles
  ctx.fillStyle = 'rgba(210, 152, 92, 0.14)';
  for (let i = 0; i < 42; i++) {
    const angle = i * 0.55;
    const dist = 48 + ((i * 37) % 155);
    ctx.beginPath();
    ctx.ellipse(
      cx + Math.cos(angle) * dist,
      cy + Math.sin(angle) * dist,
      8 + (i % 6),
      3,
      angle,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  // Concentric ripple rings while actively pouring
  if (pourRipple > 0.01) {
    ctx.save();
    for (let r = 1; r <= 4; r++) {
      const radius = ((pourRipple * 180 + r * 44) % 190) + 12;
      const alpha = Math.max(0, 1 - radius / 205) * 0.32 * pourRipple;
      ctx.strokeStyle = `rgba(222, 176, 126, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Barista-style Rosetta & Tulip Latte Art blooming smoothly
  if (latteArtAmount > 0.02) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalAlpha = Math.min(1, latteArtAmount * 1.15);

    const scale = 0.55 + latteArtAmount * 0.45;
    ctx.scale(scale, scale);

    // Warm outer crema ring contrast
    ctx.strokeStyle = 'rgba(246, 236, 220, 0.28)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(0, 0, 168, 0, Math.PI * 2);
    ctx.stroke();

    // Rosetta fern leaves (symmetric petals along stem)
    const leafPairs = 5;
    for (let i = 0; i < leafPairs; i++) {
      const t = i / (leafPairs - 1);
      const yPos = 66 - t * 124;
      const spread = 88 - t * 34;
      const thickness = 24 - t * 6;

      for (const side of [-1, 1]) {
        ctx.fillStyle = '#F7EFE2';
        ctx.beginPath();
        ctx.moveTo(0, yPos + 10);
        ctx.bezierCurveTo(
          side * spread * 0.55,
          yPos + thickness * 0.7,
          side * spread,
          yPos - thickness * 0.2,
          side * spread * 0.92,
          yPos - thickness * 0.75
        );
        ctx.bezierCurveTo(
          side * spread * 0.55,
          yPos - thickness * 0.6,
          side * spread * 0.2,
          yPos - 4,
          0,
          yPos - 8
        );
        ctx.closePath();
        ctx.fill();
      }
    }

    // Crown heart at top of rosetta
    ctx.fillStyle = '#FBF6EE';
    ctx.beginPath();
    ctx.moveTo(0, -106);
    ctx.bezierCurveTo(-48, -144, -92, -88, 0, -44);
    ctx.bezierCurveTo(92, -88, 48, -144, 0, -106);
    ctx.closePath();
    ctx.fill();

    // Fine draw-through stem
    ctx.strokeStyle = '#6A3A1C';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -112);
    ctx.lineTo(0, 108);
    ctx.stroke();

    ctx.restore();
  }
}

export function CoffeeBrewScene({
  progress,
  ambient = false,
  className = '',
}: CoffeeBrewSceneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const targetProgressRef = useRef(progress);
  const ambientRef = useRef(ambient);
  const pointerRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    targetProgressRef.current = THREE.MathUtils.clamp(progress, 0, 1);
  }, [progress]);

  useEffect(() => {
    ambientRef.current = ambient;
  }, [ambient]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 60);
    camera.position.set(0, 2.55, 5.9);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.replaceChildren();
    container.appendChild(renderer.domElement);

    // Mandatory studio environment map for realistic stoneware glaze & coffee speculars
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    // 3-Point Warm Editorial Cafe Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xfff5e8, 0x3b2618, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffe7c7, 2.35);
    keyLight.position.set(4.5, 6.8, 4.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -4;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xe6a868, 1.35);
    rimLight.position.set(-4.5, 3.8, -4.0);
    scene.add(rimLight);

    const fillLight = new THREE.PointLight(0xffdcb6, 0.9, 14, 1.8);
    fillLight.position.set(-3.2, 1.8, 3.4);
    scene.add(fillLight);

    // Master Cup Assembly Group (pivoted at bottom-center y = 0)
    const assemblyGroup = new THREE.Group();
    scene.add(assemblyGroup);

    // 1. Dark Walnut Tasting Coaster / Tabletop Plinth
    const walnutTex = createWalnutTexture();
    walnutTex.anisotropy = maxAnisotropy;
    const plinthGeo = new THREE.CylinderGeometry(2.35, 2.48, 0.16, 64);
    const plinthMat = new THREE.MeshStandardMaterial({
      map: walnutTex,
      roughness: 0.62,
      metalness: 0.04,
    });
    const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
    plinthMesh.position.y = -0.08;
    plinthMesh.receiveShadow = true;
    assemblyGroup.add(plinthMesh);

    // Soft radial contact shadow beneath saucer
    const contactShadowTex = createContactShadowTexture();
    const contactShadowGeo = new THREE.PlaneGeometry(3.4, 3.4);
    const contactShadowMat = new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    });
    const contactShadow = new THREE.Mesh(contactShadowGeo, contactShadowMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.006;
    assemblyGroup.add(contactShadow);

    // Stoneware Ceramic Material
    const stonewareTex = createStonewareTexture();
    stonewareTex.anisotropy = maxAnisotropy;
    const ceramicMat = new THREE.MeshPhysicalMaterial({
      map: stonewareTex,
      color: 0xf7f1e7,
      roughness: 0.34,
      metalness: 0.02,
      clearcoat: 0.45,
      clearcoatRoughness: 0.22,
    });

    const unglazedFootMat = new THREE.MeshStandardMaterial({
      color: 0xcbb89e,
      roughness: 0.88,
      metalness: 0.0,
    });

    // 2. Handmade Ceramic Saucer (LatheGeometry)
    const saucerPoints = [
      new THREE.Vector2(0.0, 0.02),
      new THREE.Vector2(0.74, 0.02),
      new THREE.Vector2(0.84, 0.05),
      new THREE.Vector2(1.42, 0.14),
      new THREE.Vector2(1.66, 0.24),
      new THREE.Vector2(1.69, 0.27),
      new THREE.Vector2(1.64, 0.29),
      new THREE.Vector2(1.38, 0.19),
      new THREE.Vector2(0.86, 0.1),
      new THREE.Vector2(0.72, 0.07),
      new THREE.Vector2(0.0, 0.07),
    ];
    const saucerGeo = new THREE.LatheGeometry(saucerPoints, 64);
    const saucerMesh = new THREE.Mesh(saucerGeo, ceramicMat);
    saucerMesh.castShadow = true;
    saucerMesh.receiveShadow = true;
    assemblyGroup.add(saucerMesh);

    // 3. Sculpted Ceramic Coffee Cup (LatheGeometry with inner & outer walls)
    const cupGroup = new THREE.Group();
    cupGroup.position.y = 0.07;
    assemblyGroup.add(cupGroup);

    const cupPoints = [
      // Outer bottom foot
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.56, 0.0),
      new THREE.Vector2(0.62, 0.06),
      // Graceful curved tulip belly
      new THREE.Vector2(0.76, 0.28),
      new THREE.Vector2(0.92, 0.64),
      new THREE.Vector2(1.04, 1.06),
      new THREE.Vector2(1.11, 1.44),
      // Rounded ceramic rim
      new THREE.Vector2(1.11, 1.52),
      new THREE.Vector2(1.07, 1.56),
      new THREE.Vector2(1.01, 1.53),
      // Inner cavity profile
      new THREE.Vector2(0.98, 1.4),
      new THREE.Vector2(0.92, 1.04),
      new THREE.Vector2(0.8, 0.64),
      new THREE.Vector2(0.64, 0.3),
      new THREE.Vector2(0.46, 0.13),
      new THREE.Vector2(0.0, 0.11),
    ];
    const cupGeo = new THREE.LatheGeometry(cupPoints, 72);
    const cupMesh = new THREE.Mesh(cupGeo, ceramicMat);
    cupMesh.castShadow = true;
    cupMesh.receiveShadow = true;
    cupGroup.add(cupMesh);

    // Raw clay foot ring detail
    const footRingGeo = new THREE.TorusGeometry(0.56, 0.03, 12, 48);
    const footRingMesh = new THREE.Mesh(footRingGeo, unglazedFootMat);
    footRingMesh.rotation.x = Math.PI / 2;
    footRingMesh.position.y = 0.02;
    cupGroup.add(footRingMesh);

    // 4. Ergonomic Ear Handle (TubeGeometry)
    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.03, 1.26, 0),
      new THREE.Vector3(1.42, 1.28, 0),
      new THREE.Vector3(1.56, 0.94, 0),
      new THREE.Vector3(1.36, 0.58, 0),
      new THREE.Vector3(0.88, 0.5, 0),
    ]);
    const handleGeo = new THREE.TubeGeometry(handleCurve, 40, 0.088, 18, false);
    const handleMesh = new THREE.Mesh(handleGeo, ceramicMat);
    handleMesh.castShadow = true;
    handleMesh.receiveShadow = true;
    cupGroup.add(handleMesh);

    // 5. Brushed Brass Espresso Spoon resting on saucer
    const brassMat = new THREE.MeshPhysicalMaterial({
      color: 0xd4a864,
      metalness: 0.92,
      roughness: 0.22,
      clearcoat: 0.25,
    });
    const spoonGroup = new THREE.Group();
    const spoonStemGeo = new THREE.CylinderGeometry(0.022, 0.032, 1.28, 16);
    spoonStemGeo.rotateZ(Math.PI / 2);
    const spoonStem = new THREE.Mesh(spoonStemGeo, brassMat);
    spoonStem.position.set(0.32, 0.0, 0);
    spoonStem.castShadow = true;
    spoonGroup.add(spoonStem);

    const spoonBowlGeo = new THREE.SphereGeometry(0.16, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55);
    spoonBowlGeo.scale(1.45, 0.42, 0.88);
    const spoonBowl = new THREE.Mesh(spoonBowlGeo, brassMat);
    spoonBowl.position.set(-0.4, 0.02, 0);
    spoonBowl.rotation.z = Math.PI;
    spoonBowl.castShadow = true;
    spoonGroup.add(spoonBowl);

    spoonGroup.position.set(0.18, 0.21, 1.18);
    spoonGroup.rotation.y = -0.24;
    spoonGroup.rotation.x = 0.08;
    assemblyGroup.add(spoonGroup);

    // 6. Dynamic Coffee Liquid & Procedural Latte Art Surface
    const coffeeCanvas = document.createElement('canvas');
    coffeeCanvas.width = 512;
    coffeeCanvas.height = 512;
    const coffeeCtx = coffeeCanvas.getContext('2d')!;
    drawCoffeeSurface(coffeeCtx, 0, 0);

    const coffeeTex = new THREE.CanvasTexture(coffeeCanvas);
    coffeeTex.colorSpace = THREE.SRGBColorSpace;
    coffeeTex.anisotropy = maxAnisotropy;

    const coffeeSurfaceGeo = new THREE.CircleGeometry(1, 64);
    coffeeSurfaceGeo.rotateX(-Math.PI / 2);
    const coffeeSurfaceMat = new THREE.MeshPhysicalMaterial({
      map: coffeeTex,
      roughness: 0.16,
      metalness: 0.02,
      clearcoat: 0.78,
      clearcoatRoughness: 0.14,
    });
    const coffeeSurfaceMesh = new THREE.Mesh(coffeeSurfaceGeo, coffeeSurfaceMat);
    coffeeSurfaceMesh.position.y = 0.18;
    coffeeSurfaceMesh.visible = false;
    cupGroup.add(coffeeSurfaceMesh);

    // 7. Animated Pouring Coffee Stream
    const pourGeo = new THREE.CylinderGeometry(0.052, 0.086, 3.6, 24, 24, false);
    const pourMat = new THREE.MeshPhysicalMaterial({
      color: 0x3b1d0d,
      roughness: 0.08,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.96,
    });
    const pourStreamMesh = new THREE.Mesh(pourGeo, pourMat);
    pourStreamMesh.position.set(0, 2.5, 0);
    pourStreamMesh.visible = false;
    cupGroup.add(pourStreamMesh);

    // Golden-crema splash ring where pour meets surface
    const splashGeo = new THREE.TorusGeometry(0.14, 0.026, 12, 32);
    splashGeo.rotateX(Math.PI / 2);
    const splashMat = new THREE.MeshStandardMaterial({
      color: 0xb0723e,
      roughness: 0.25,
      transparent: true,
      opacity: 0.85,
    });
    const splashRing = new THREE.Mesh(splashGeo, splashMat);
    splashRing.visible = false;
    cupGroup.add(splashRing);

    // 8. Rising Natural Steam Wisps
    const steamTex = createSteamTexture();
    const steamGroup = new THREE.Group();
    cupGroup.add(steamGroup);

    const steamParticles: Array<{
      sprite: THREE.Sprite;
      phase: number;
      speed: number;
      driftX: number;
      driftZ: number;
      baseScale: number;
    }> = [];

    for (let i = 0; i < 12; i++) {
      const mat = new THREE.SpriteMaterial({
        map: steamTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      steamGroup.add(sprite);
      steamParticles.push({
        sprite,
        phase: (i / 12) * Math.PI * 2,
        speed: 0.26 + (i % 4) * 0.06,
        driftX: (Math.sin(i * 2.1) * 0.28),
        driftZ: (Math.cos(i * 1.7) * 0.22),
        baseScale: 0.85 + (i % 3) * 0.35,
      });
    }

    // 9. Subtle Floating Roasted Coffee Beans (InstancedMesh)
    const beanGeo = new THREE.SphereGeometry(0.13, 18, 14);
    beanGeo.scale(1.28, 0.72, 0.86);
    const beanMat = new THREE.MeshStandardMaterial({
      color: 0x4b2a17,
      roughness: 0.48,
      metalness: 0.05,
    });
    const BEAN_COUNT = 22;
    const beanMesh = new THREE.InstancedMesh(beanGeo, beanMat, BEAN_COUNT);
    beanMesh.frustumCulled = false;

    const beanSpecs = Array.from({ length: BEAN_COUNT }, (_, i) => {
      const angle = (i / BEAN_COUNT) * Math.PI * 2;
      const radius = 2.4 + (i % 4) * 0.48;
      const y = 0.55 + (i % 5) * 0.52;
      const scale = 0.75 + (i % 4) * 0.14;
      const tint = new THREE.Color().setHSL(0.065, 0.52, 0.14 + (i % 5) * 0.025);
      beanMesh.setColorAt(i, tint);
      return {
        angle,
        radius,
        y,
        scale,
        rotSpeed: 0.25 + (i % 3) * 0.14,
        bobPhase: i * 0.9,
      };
    });
    if (beanMesh.instanceColor) beanMesh.instanceColor.needsUpdate = true;
    scene.add(beanMesh);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Reusable pre-allocated objects (zero GC in render loop)
    const _dummy = new THREE.Object3D();
    const _lookTarget = new THREE.Vector3(0, 0.95, 0);
    const clock = new THREE.Clock();

    let smoothProgress = ambientRef.current ? 0.85 : targetProgressRef.current;
    let lastDrawnLatte = -1;
    let lastDrawnRipple = -1;
    let frameId = 0;
    let disposed = false;

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerRef.current.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointerRef.current.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    const resizeObserver = new ResizeObserver(() => {
      if (disposed || !container) return;
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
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

    // Helper mapping inner cup radius to liquid height y (matches LatheGeometry inner curve)
    function innerCupRadiusAt(y: number): number {
      const t = THREE.MathUtils.clamp((y - 0.14) / 1.24, 0, 1);
      return THREE.MathUtils.lerp(0.52, 0.96, Math.pow(t, 0.72));
    }

    function tick() {
      if (disposed) return;

      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      // Determine active target progress
      let effectiveTarget = targetProgressRef.current;
      if (ambientRef.current) {
        // Gentle cyclical hero ritual: pours smoothly, blooms rosetta, holds & steams
        const cycle = (elapsed * 0.085) % 1;
        effectiveTarget = cycle < 0.65 ? THREE.MathUtils.smoothstep(cycle, 0, 0.65) * 0.92 : 0.92;
      }

      smoothProgress = THREE.MathUtils.damp(smoothProgress, effectiveTarget, 5.5, delta);

      // Stage curves:
      // 0.00 - 0.16: Empty cup enters
      // 0.14 - 0.62: Coffee pouring stream active
      // 0.16 - 0.64: Coffee liquid fills smoothly
      // 0.36 - 1.00: Natural steam rises
      // 0.56 - 0.88: Latte art rosetta appears on microfoam
      // 0.82 - 1.00: Final presentation angle eases toward featured menu
      const fillLevel = THREE.MathUtils.smoothstep(smoothProgress, 0.15, 0.64);
      const pourEnvelope =
        THREE.MathUtils.smoothstep(smoothProgress, 0.12, 0.2) *
        (1 - THREE.MathUtils.smoothstep(smoothProgress, 0.56, 0.66));
      const steamIntensity = THREE.MathUtils.smoothstep(smoothProgress, 0.34, 0.72);
      const latteArt = THREE.MathUtils.smoothstep(smoothProgress, 0.58, 0.88);
      const finalePose = THREE.MathUtils.smoothstep(smoothProgress, 0.84, 1.0);

      // Update coffee liquid level inside cup
      if (fillLevel > 0.01) {
        coffeeSurfaceMesh.visible = true;
        const surfaceY = THREE.MathUtils.lerp(0.18, 1.37, fillLevel);
        const radius = innerCupRadiusAt(surfaceY);
        coffeeSurfaceMesh.position.y = surfaceY;
        coffeeSurfaceMesh.scale.set(radius, 1, radius);
        coffeeSurfaceMesh.rotation.y = elapsed * 0.08 + smoothProgress * 0.4;

        // Redraw procedural coffee canvas only when needed for crisp performance
        const quantizedRipple = pourEnvelope > 0.03 ? (elapsed * 1.4) % 1 : 0;
        if (
          Math.abs(latteArt - lastDrawnLatte) > 0.012 ||
          (pourEnvelope > 0.03 && Math.abs(quantizedRipple - lastDrawnRipple) > 0.04)
        ) {
          drawCoffeeSurface(coffeeCtx, latteArt, pourEnvelope > 0.03 ? quantizedRipple + 0.25 : 0);
          coffeeTex.needsUpdate = true;
          lastDrawnLatte = latteArt;
          lastDrawnRipple = quantizedRipple;
        }
      } else {
        coffeeSurfaceMesh.visible = false;
      }

      // Update coffee pouring stream & splash ring
      if (pourEnvelope > 0.02) {
        pourStreamMesh.visible = true;
        const surfaceY = THREE.MathUtils.lerp(0.18, 1.37, fillLevel);
        const topY = 4.2;
        const streamLen = Math.max(0.2, topY - surfaceY);
        const wobble = 1 + Math.sin(elapsed * 16) * 0.06;
        pourStreamMesh.scale.set(pourEnvelope * wobble, streamLen / 3.6, pourEnvelope * wobble);
        pourStreamMesh.position.y = surfaceY + streamLen / 2;

        splashRing.visible = true;
        splashRing.position.y = surfaceY + 0.015;
        const ringScale = 0.85 + Math.sin(elapsed * 14) * 0.22;
        splashRing.scale.set(ringScale * pourEnvelope, 1, ringScale * pourEnvelope);
        splashMat.opacity = 0.72 * pourEnvelope;
      } else {
        pourStreamMesh.visible = false;
        splashRing.visible = false;
      }

      // Update rising steam wisps
      for (let i = 0; i < steamParticles.length; i++) {
        const p = steamParticles[i];
        const cycle = (elapsed * p.speed + p.phase) % 1;
        const y = 1.48 + cycle * 1.85;
        const curlX = Math.sin(elapsed * 0.9 + p.phase) * 0.22 + p.driftX * cycle;
        const curlZ = Math.cos(elapsed * 0.7 + p.phase) * 0.16 + p.driftZ * cycle;
        p.sprite.position.set(curlX, y, curlZ);
        const s = p.baseScale * (0.45 + cycle * 1.25);
        p.sprite.scale.set(s, s * 1.15, 1);
        const fadeIn = THREE.MathUtils.smoothstep(cycle, 0, 0.22);
        const fadeOut = 1 - THREE.MathUtils.smoothstep(cycle, 0.45, 1);
        (p.sprite.material as THREE.SpriteMaterial).opacity =
          fadeIn * fadeOut * steamIntensity * 0.44;
      }

      // Update floating roasted coffee beans
      for (let i = 0; i < BEAN_COUNT; i++) {
        const spec = beanSpecs[i];
        const orbit = spec.angle + elapsed * 0.08 + smoothProgress * 0.65;
        const bx = Math.cos(orbit) * spec.radius;
        const bz = Math.sin(orbit) * spec.radius - 0.8;
        const by = spec.y + Math.sin(elapsed * 0.85 + spec.bobPhase) * 0.18;
        _dummy.position.set(bx, by, bz);
        _dummy.rotation.set(
          elapsed * spec.rotSpeed + spec.bobPhase,
          elapsed * spec.rotSpeed * 0.7,
          spec.angle
        );
        _dummy.scale.setScalar(spec.scale);
        _dummy.updateMatrix();
        beanMesh.setMatrixAt(i, _dummy.matrix);
      }
      beanMesh.instanceMatrix.needsUpdate = true;

      // Smoothly choreograph cup rotation & camera orbit across ritual stages
      const targetCupRotY =
        -0.35 + smoothProgress * 0.85 + pointerRef.current.x * 0.14;
      assemblyGroup.rotation.y = THREE.MathUtils.damp(
        assemblyGroup.rotation.y,
        targetCupRotY,
        4.5,
        delta
      );

      // Camera lifts smoothly during latte-art reveal so viewer sees the rosetta clearly
      const camElev =
        2.15 +
        THREE.MathUtils.smoothstep(smoothProgress, 0.48, 0.88) * 2.15 -
        finalePose * 0.45 +
        pointerRef.current.y * -0.18;
      const camDist =
        5.85 -
        THREE.MathUtils.smoothstep(smoothProgress, 0.15, 0.65) * 0.65 +
        finalePose * 0.55;
      const camX = pointerRef.current.x * 0.35 + Math.sin(smoothProgress * Math.PI) * 0.35;

      camera.position.x = THREE.MathUtils.damp(camera.position.x, camX, 4.0, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, camElev, 4.0, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, camDist, 4.0, delta);
      _lookTarget.set(0, THREE.MathUtils.lerp(0.9, 1.05, latteArt), 0);
      camera.lookAt(_lookTarget);

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('pointermove', handlePointerMove);
      resizeObserver.disconnect();

      plinthGeo.dispose();
      plinthMat.dispose();
      walnutTex.dispose();
      contactShadowGeo.dispose();
      contactShadowMat.dispose();
      contactShadowTex.dispose();
      saucerGeo.dispose();
      cupGeo.dispose();
      footRingGeo.dispose();
      handleGeo.dispose();
      ceramicMat.dispose();
      unglazedFootMat.dispose();
      stonewareTex.dispose();
      spoonStemGeo.dispose();
      spoonBowlGeo.dispose();
      brassMat.dispose();
      coffeeSurfaceGeo.dispose();
      coffeeSurfaceMat.dispose();
      coffeeTex.dispose();
      pourGeo.dispose();
      pourMat.dispose();
      splashGeo.dispose();
      splashMat.dispose();
      steamTex.dispose();
      steamParticles.forEach((p) => (p.sprite.material as THREE.Material).dispose());
      beanGeo.dispose();
      beanMat.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-label="Interactive 3D handcrafted ceramic coffee cup brewing animation"
      className={`relative w-full h-full select-none ${className}`}
    />
  );
}
