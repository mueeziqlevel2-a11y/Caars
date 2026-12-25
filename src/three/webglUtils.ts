import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

let cachedSoftwareGl: boolean | null = null;

export function detectSoftwareGl(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  if (typeof document === 'undefined') return false;

  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    cachedSoftwareGl = true;
  }
  return cachedSoftwareGl;
}

export function createStudioRenderer(
  width: number,
  height: number,
  options?: { preserveDrawingBuffer?: boolean; alpha?: boolean }
): THREE.WebGLRenderer {
  const isSoftwareGl = detectSoftwareGl();
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl && !isMobile,
    powerPreference: isMobile ? 'default' : 'high-performance',
    preserveDrawingBuffer: options?.preserveDrawingBuffer ?? false,
    alpha: options?.alpha ?? false,
  });
  renderer.setSize(width, height);
  const maxDpr = isMobile ? 1.25 : 1.5;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, maxDpr));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.shadowMap.enabled = !isSoftwareGl && !isMobile;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.localClippingEnabled = true;
  return renderer;
}

export function createStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  return envTex;
}

export interface StudioLightRig {
  group: THREE.Group;
  keyLight: THREE.DirectionalLight;
  fillLight: THREE.HemisphereLight;
  rimLight: THREE.DirectionalLight;
  accentLight: THREE.PointLight;
}

export function createStudioLightRig(isSoftwareGl: boolean): StudioLightRig {
  const group = new THREE.Group();
  group.name = 'studio_light_rig';

  const fillLight = new THREE.HemisphereLight(0xd8e8ff, 0x1a1e26, 0.95);
  group.add(fillLight);

  // Clean shadow-casting key light (1024 map for fast 60fps shadow updates)
  const keyLight = new THREE.DirectionalLight(0xfff6ea, 2.5);
  keyLight.position.set(6, 9, 7);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 24;
  keyLight.shadow.camera.left = -5;
  keyLight.shadow.camera.right = 5;
  keyLight.shadow.camera.top = 5;
  keyLight.shadow.camera.bottom = -5;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.025;
  group.add(keyLight);

  // Cool crisp rim backlight to sculpt G82 wide arches
  const rimLight = new THREE.DirectionalLight(0x9bc4ff, 1.85);
  rimLight.position.set(-7, 5.5, -7);
  group.add(rimLight);

  // Front fill specular highlight for kidney grille & headlights
  const frontFill = new THREE.DirectionalLight(0xeef4ff, 0.9);
  frontFill.position.set(-3, 2.2, 8);
  group.add(frontFill);

  // Subtle dynamic M accent light
  const accentLight = new THREE.PointLight(0x1c69d4, 5, 16, 1.4);
  accentLight.position.set(-4.2, 2.0, 4.0);
  group.add(accentLight);

  // Sleek overhead LED strip bars (zero per-fragment RectAreaLight cost!)
  const stripMat = new THREE.MeshBasicMaterial({ color: 0xf4f8ff });
  const stripGeom = new THREE.PlaneGeometry(6.8, 0.12);
  const strip1 = new THREE.Mesh(stripGeom, stripMat);
  strip1.position.set(0, 4.2, 1.1);
  strip1.rotation.x = Math.PI / 2;
  group.add(strip1);

  const strip2 = new THREE.Mesh(stripGeom, stripMat);
  strip2.position.set(0, 4.2, -1.1);
  strip2.rotation.x = Math.PI / 2;
  group.add(strip2);

  return { group, keyLight, fillLight, rimLight, accentLight };
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.48
  );
  grad.addColorStop(0, 'rgba(0,0,0,0.9)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.52)');
  grad.addColorStop(0.85, 'rgba(0,0,0,0.14)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createContactShadowPlane(width = 2.75, length = 5.45): THREE.Mesh {
  const geom = new THREE.PlaneGeometry(width, length);
  const mat = new THREE.MeshBasicMaterial({
    map: createContactShadowTexture(),
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.008;
  mesh.renderOrder = 1;
  mesh.name = 'contact_shadow';
  return mesh;
}

/**
 * Ultra-fast glossy dark studio concrete floor (zero heavy Reflector full-scene offscreen pass!)
 */
export function createReflectiveStudioFloor(radius = 20): THREE.Group {
  const group = new THREE.Group();
  group.name = 'reflective_studio_floor';

  const baseGeom = new THREE.CircleGeometry(radius, 64);
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x090a0d,
    roughness: 0.62,
    metalness: 0.16,
  });
  const base = new THREE.Mesh(baseGeom, baseMat);
  base.rotation.x = -Math.PI / 2;
  base.position.y = 0;
  base.receiveShadow = true;
  group.add(base);

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.06,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  [2.9, 4.4, 7.0].forEach((r) => {
    const ring = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.015, 72), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.004;
    group.add(ring);
  });

  return group;
}

export function disposeObject3D(root: THREE.Object3D): void {
  const textures = new Set<THREE.Texture>();
  const materials = new Set<THREE.Material>();
  const geometries = new Set<THREE.BufferGeometry>();

  root.traverse((obj) => {
    if ((obj as THREE.Mesh).geometry) {
      geometries.add((obj as THREE.Mesh).geometry);
    }
    const mat = (obj as THREE.Mesh).material;
    if (Array.isArray(mat)) {
      mat.forEach((m) => m && materials.add(m));
    } else if (mat) {
      materials.add(mat);
    }
  });

  materials.forEach((m) => {
    Object.values(m).forEach((val) => {
      if (val && typeof val === 'object' && (val as THREE.Texture).isTexture) {
        textures.add(val as THREE.Texture);
      }
    });
    m.dispose();
  });
  geometries.forEach((g) => g.dispose());
  textures.forEach((t) => t.dispose());
}

export function afterSoftwareDraw(
  renderer: THREE.WebGLRenderer,
  cb: () => void,
  setTimer: (id: number) => void
): void {
  const gl = renderer.getContext() as WebGL2RenderingContext;
  if (gl && typeof gl.fenceSync === 'function') {
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        setTimer(window.setTimeout(poll, 5));
      } else {
        if (sync) gl.deleteSync(sync);
        setTimer(window.setTimeout(cb, 80));
      }
    };
    setTimer(window.setTimeout(poll, 5));
  } else {
    setTimer(window.setTimeout(cb, 90));
  }
}
