import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {
  CALIPER_OPTIONS,
  PAINT_OPTIONS,
  WHEEL_OPTIONS,
  type CaliperId,
  type CarVariantConfig,
  type PaintId,
  type WheelId,
} from '../data/cars';

export interface RealM4PartRef {
  mesh: THREE.Mesh;
  origMaterial: THREE.Material;
  basePos: THREE.Vector3;
  explodeVec: THREE.Vector3;
  role:
    | 'body'
    | 'aero'
    | 'glass'
    | 'headlight_lens'
    | 'wheels'
    | 'wheel_barrel'
    | 'caliper'
    | 'lights_front'
    | 'lights_rear'
    | 'grille'
    | 'engine'
    | 'interior'
    | 'tyre'
    | 'chrome'
    | 'trim';
  partId: string;
}

export interface RealM4Instance {
  root: THREE.Group;
  modelGroup: THREE.Group;
  parts: RealM4PartRef[];
  paintMaterials: THREE.MeshPhysicalMaterial[];
  wheelMaterials: THREE.MeshStandardMaterial[];
  caliperMaterials: THREE.MeshPhysicalMaterial[];
  frontLightMaterials: THREE.MeshStandardMaterial[];
  rearLightMaterials: THREE.MeshStandardMaterial[];
  applyPaint: (paintId: PaintId) => void;
  applyWheel: (wheelId: WheelId) => void;
  applyCaliper: (caliperId: CaliperId) => void;
  applyDrlColor: (hex: string) => void;
  setLightsIntensity: (front: number, rear: number) => void;
  dispose: () => void;
}

let cachedTemplatePromise: Promise<THREE.Group> | null = null;

/**
 * Exact material role mapping verified directly against bmw_m4.glb's 18 materials.
 * - Mesheszx1Mtl (78k verts) & Meshesbody151Mtl (30k verts) = MAIN BODY PAINT
 * - Meshesheadlight51Mtl (alpha BLEND 0.49) = SMOKED HEADLIGHT COVER LENS
 * - Meshesled111Mtl (textured) = INNER LASERLIGHT DRLs & OPTICS
 */
function classifyMaterial(matName: string): RealM4PartRef['role'] {
  const n = (matName || '').toLowerCase();
  if (n.includes('zx1') || n.includes('body151')) return 'body';
  if (n.includes('livery')) return 'aero';
  if (n.includes('headlight51')) return 'headlight_lens';
  if (n.includes('led111')) return 'lights_front';
  if (n.includes('redlight1')) return 'lights_rear';
  if (n.includes('windows1')) return 'glass';
  if (n.includes('caliper')) return 'caliper';
  if (n.includes('m8rim0011')) return 'wheel_barrel';
  if (n.includes('m8rim1')) return 'wheels';
  if (n.includes('black161')) return 'tyre';
  if (n.includes('piggrill')) return 'grille';
  if (n.includes('engine')) return 'engine';
  if (n.includes('dash')) return 'interior';
  if (n.includes('chrome51')) return 'chrome';
  return 'trim';
}

function roleToPartId(role: RealM4PartRef['role']): string {
  switch (role) {
    case 'body':
    case 'aero':
      return 'body_shell';
    case 'glass':
      return 'roof';
    case 'wheels':
    case 'wheel_barrel':
    case 'tyre':
    case 'caliper':
      return 'wheels_brakes';
    case 'headlight_lens':
    case 'lights_front':
    case 'lights_rear':
      return 'lights_electronics';
    case 'grille':
      return 'front_bumper';
    case 'engine':
      return 'engine_s58';
    case 'interior':
      return 'interior_cockpit';
    default:
      return 'chassis_subframe';
  }
}

function loadRawTemplate(): Promise<THREE.Group> {
  if (cachedTemplatePromise) return cachedTemplatePromise;

  cachedTemplatePromise = new Promise((resolve, reject) => {
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    loader.load(
      '/models/bmw_m4.glb',
      (gltf) => {
        const scene = gltf.scene;

        const box = new THREE.Box3().setFromObject(scene);
        const size = new THREE.Vector3();
        box.getSize(size);

        const maxHoriz = Math.max(size.x, size.z, 0.001);
        const scale = 4.794 / maxHoriz;
        scene.scale.setScalar(scale);

        if (size.x > size.z) {
          scene.rotation.y = Math.PI / 2;
        }

        scene.updateMatrixWorld(true);
        const scaledBox = new THREE.Box3().setFromObject(scene);
        const center = new THREE.Vector3();
        scaledBox.getCenter(center);

        scene.position.set(-center.x, -scaledBox.min.y, -center.z);
        scene.updateMatrixWorld(true);

        const wrapper = new THREE.Group();
        wrapper.name = 'bmw_m4_real_template';
        wrapper.add(scene);
        resolve(wrapper);
      },
      undefined,
      (err) => {
        cachedTemplatePromise = null;
        reject(err);
      }
    );
  });

  return cachedTemplatePromise;
}

export async function preloadRealM4Model(): Promise<void> {
  await loadRawTemplate();
}

export async function createRealM4Instance(
  variant: CarVariantConfig,
  castShadow = true
): Promise<RealM4Instance> {
  const template = await loadRawTemplate();
  const root = new THREE.Group();
  root.name = `real_bmw_m4_${variant.id}`;

  const modelGroup = template.clone(true);
  root.add(modelGroup);

  const parts: RealM4PartRef[] = [];
  const paintMaterials: THREE.MeshPhysicalMaterial[] = [];
  const wheelMaterials: THREE.MeshStandardMaterial[] = [];
  const caliperMaterials: THREE.MeshPhysicalMaterial[] = [];
  const frontLightMaterials: THREE.MeshStandardMaterial[] = [];
  const rearLightMaterials: THREE.MeshStandardMaterial[] = [];
  const clonedMaterials = new Map<string, THREE.Material>();

  const defaultPaint = PAINT_OPTIONS.find((p) => p.id === variant.defaultPaint) ?? PAINT_OPTIONS[0];
  const defaultWheel = WHEEL_OPTIONS.find((w) => w.id === variant.defaultWheel) ?? WHEEL_OPTIONS[0];
  const defaultCaliper = CALIPER_OPTIONS.find((c) => c.id === variant.defaultCaliper) ?? CALIPER_OPTIONS[0];

  modelGroup.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    const mesh = obj as THREE.Mesh;
    mesh.castShadow = castShadow;
    mesh.receiveShadow = castShadow;

    const rawMat = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as THREE.MeshStandardMaterial;
    const matName = rawMat?.name || mesh.name || 'trim';
    const role = classifyMaterial(matName);

    let assigned = clonedMaterials.get(matName);
    if (!assigned) {
      if (role === 'body') {
        const phys = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(defaultPaint.hex),
          metalness: defaultPaint.metalness,
          roughness: defaultPaint.roughness,
          clearcoat: defaultPaint.clearcoat,
          clearcoatRoughness: defaultPaint.clearcoatRoughness,
          envMapIntensity: defaultPaint.frozen ? 0.85 : 1.15,
          side: THREE.DoubleSide,
        });
        phys.name = matName;
        paintMaterials.push(phys);
        assigned = phys;
      } else if (role === 'aero') {
        // Gloss black / dark carbon aero splitter, diffuser & side skirts
        const aero = new THREE.MeshPhysicalMaterial({
          color: 0x101216,
          metalness: 0.35,
          roughness: 0.22,
          clearcoat: 0.9,
          clearcoatRoughness: 0.12,
          side: THREE.DoubleSide,
        });
        aero.name = matName;
        assigned = aero;
      } else if (role === 'headlight_lens') {
        // Crystal-clear dark smoked polycarbonate lens so inner Laserlight DRLs shine sharply through!
        const lens = new THREE.MeshPhysicalMaterial({
          color: 0x0b1018,
          metalness: 0.15,
          roughness: 0.04,
          clearcoat: 1.0,
          clearcoatRoughness: 0.02,
          transparent: true,
          opacity: 0.26,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        lens.name = matName;
        mesh.renderOrder = 4;
        assigned = lens;
      } else if (role === 'glass') {
        const glass = new THREE.MeshPhysicalMaterial({
          color: 0x06090e,
          metalness: 0.12,
          roughness: 0.05,
          clearcoat: 1.0,
          clearcoatRoughness: 0.04,
          transparent: true,
          opacity: 0.62,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        glass.name = matName;
        mesh.renderOrder = 3;
        assigned = glass;
      } else if (role === 'lights_front') {
        // Preserve the real GLB Laserlight DRL texture with crisp self-illumination!
        const cloned = rawMat.clone();
        cloned.emissive = new THREE.Color(variant.drlColor);
        if (cloned.map) {
          cloned.emissiveMap = cloned.map;
        }
        cloned.emissiveIntensity = 1.65;
        cloned.roughness = 0.15;
        cloned.metalness = 0.1;
        cloned.transparent = false;
        cloned.opacity = 1.0;
        cloned.depthWrite = true;
        frontLightMaterials.push(cloned);
        assigned = cloned;
      } else if (role === 'lights_rear') {
        const tail = new THREE.MeshStandardMaterial({
          color: 0x990b0b,
          emissive: new THREE.Color(0xff1414),
          emissiveIntensity: 1.75,
          roughness: 0.18,
          metalness: 0.15,
          side: THREE.DoubleSide,
        });
        tail.name = matName;
        rearLightMaterials.push(tail);
        assigned = tail;
      } else if (role === 'caliper') {
        const cal = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(defaultCaliper.hex),
          metalness: 0.45,
          roughness: 0.22,
          clearcoat: 0.9,
          clearcoatRoughness: 0.1,
          side: THREE.DoubleSide,
        });
        cal.name = matName;
        caliperMaterials.push(cal);
        assigned = cal;
      } else if (role === 'wheels') {
        const rim = new THREE.MeshStandardMaterial({
          color: new THREE.Color(defaultWheel.spokeColor),
          metalness: 0.85,
          roughness: 0.26,
          side: THREE.DoubleSide,
        });
        rim.name = matName;
        wheelMaterials.push(rim);
        assigned = rim;
      } else if (role === 'wheel_barrel') {
        const barrel = new THREE.MeshStandardMaterial({
          color: 0x1a1c21,
          metalness: 0.65,
          roughness: 0.36,
          side: THREE.DoubleSide,
        });
        barrel.name = matName;
        assigned = barrel;
      } else if (role === 'tyre') {
        // Rich satin matte black rubber tyres (never washed out grey!)
        const tyre = new THREE.MeshStandardMaterial({
          color: 0x121316,
          metalness: 0.04,
          roughness: 0.78,
          side: THREE.DoubleSide,
        });
        tyre.name = matName;
        assigned = tyre;
      } else if (role === 'grille') {
        // Keep real kidney grille texture with dark metallic satin depth
        const g = rawMat.clone();
        g.color = new THREE.Color(0x1f2228);
        g.metalness = 0.45;
        g.roughness = 0.32;
        g.side = THREE.DoubleSide;
        assigned = g;
      } else if (role === 'chrome') {
        const ch = new THREE.MeshStandardMaterial({
          color: 0xbcc3cc,
          metalness: 0.9,
          roughness: 0.18,
          side: THREE.DoubleSide,
        });
        ch.name = matName;
        assigned = ch;
      } else if (role === 'engine' || role === 'interior') {
        const cloned = rawMat.clone();
        cloned.metalness = 0.15;
        cloned.roughness = 0.58;
        cloned.side = THREE.DoubleSide;
        assigned = cloned;
      } else if (matName.toLowerCase().includes('white41')) {
        // Dark satin metallic badge/frame instead of blinding white
        const frame = new THREE.MeshStandardMaterial({
          color: 0x262930,
          metalness: 0.4,
          roughness: 0.38,
          side: THREE.DoubleSide,
        });
        frame.name = matName;
        assigned = frame;
      } else if (matName.toLowerCase().includes('pillars')) {
        // Piano gloss black Shadowline window pillars & trim
        const p = new THREE.MeshPhysicalMaterial({
          color: 0x090a0d,
          metalness: 0.35,
          roughness: 0.14,
          clearcoat: 0.9,
          side: THREE.DoubleSide,
        });
        p.name = matName;
        assigned = p;
      } else {
        const cloned = rawMat.clone();
        cloned.side = THREE.DoubleSide;
        assigned = cloned;
      }
      clonedMaterials.set(matName, assigned);
    }

    mesh.material = assigned;
    if (role === 'headlight_lens') mesh.renderOrder = 4;
    if (role === 'glass') mesh.renderOrder = 3;

    const explodeVec = new THREE.Vector3();
    if (role === 'body') explodeVec.set(0, 0.52, 0);
    else if (role === 'aero') explodeVec.set(0, -0.18, 0.35);
    else if (role === 'glass') explodeVec.set(0, 1.0, 0);
    else if (role === 'grille') explodeVec.set(0, 0.05, 0.92);
    else if (role === 'lights_front' || role === 'headlight_lens') explodeVec.set(0, 0.12, 0.72);
    else if (role === 'lights_rear') explodeVec.set(0, 0.12, -0.78);
    else if (role === 'wheels' || role === 'wheel_barrel' || role === 'tyre') explodeVec.set(0, -0.35, 0);
    else if (role === 'caliper') explodeVec.set(0, -0.25, 0);
    else if (role === 'engine') explodeVec.set(0, 0.85, 0.45);
    else if (role === 'interior') explodeVec.set(0, 0.32, -0.12);
    else explodeVec.set(0, -0.12, 0);

    const partId = roleToPartId(role);
    mesh.userData.partId = partId;
    mesh.userData.origMaterial = assigned;

    parts.push({
      mesh,
      origMaterial: assigned,
      basePos: mesh.position.clone(),
      explodeVec,
      role,
      partId,
    });
  });

  const applyPaint = (paintId: PaintId) => {
    const opt = PAINT_OPTIONS.find((p) => p.id === paintId);
    if (!opt) return;
    paintMaterials.forEach((m) => {
      m.color.set(opt.hex);
      m.metalness = opt.metalness;
      m.roughness = opt.roughness;
      m.clearcoat = opt.clearcoat;
      m.clearcoatRoughness = opt.clearcoatRoughness;
      m.envMapIntensity = opt.frozen ? 0.85 : 1.15;
    });
  };

  const applyWheel = (wheelId: WheelId) => {
    const opt = WHEEL_OPTIONS.find((w) => w.id === wheelId);
    if (!opt) return;
    wheelMaterials.forEach((m) => {
      m.color.set(opt.spokeColor);
    });
  };

  const applyCaliper = (caliperId: CaliperId) => {
    const opt = CALIPER_OPTIONS.find((c) => c.id === caliperId);
    if (!opt) return;
    caliperMaterials.forEach((m) => {
      m.color.set(opt.hex);
    });
  };

  const applyDrlColor = (hex: string) => {
    frontLightMaterials.forEach((m) => {
      m.emissive.set(hex);
    });
  };

  const setLightsIntensity = (front: number, rear: number) => {
    frontLightMaterials.forEach((m) => {
      m.emissiveIntensity = front;
    });
    rearLightMaterials.forEach((m) => {
      m.emissiveIntensity = rear;
    });
  };

  return {
    root,
    modelGroup,
    parts,
    paintMaterials,
    wheelMaterials,
    caliperMaterials,
    frontLightMaterials,
    rearLightMaterials,
    applyPaint,
    applyWheel,
    applyCaliper,
    applyDrlColor,
    setLightsIntensity,
    dispose: () => {
      clonedMaterials.forEach((m) => m.dispose());
      clonedMaterials.clear();
    },
  };
}
