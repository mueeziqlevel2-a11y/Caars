import * as THREE from 'three';
import type { PaintOption } from '../../data/cars';
import {
  createBrushedAluminiumNormal,
  createCarbonFiberTextures,
  createLeatherTextures,
  createMetallicFlakeNormalMap,
  createTitaniumHeatTexture,
} from './proceduralTextures';
import { detectSoftwareGl } from '../webglUtils';

export interface M4MaterialLibrary {
  paint: THREE.MeshPhysicalMaterial;
  carbon: THREE.MeshPhysicalMaterial;
  glossBlack: THREE.MeshPhysicalMaterial;
  mattePlastic: THREE.MeshStandardMaterial;
  glass: THREE.MeshPhysicalMaterial;
  glassDark: THREE.MeshPhysicalMaterial;
  aluminium: THREE.MeshPhysicalMaterial;
  chrome: THREE.MeshStandardMaterial;
  titaniumExhaust: THREE.MeshPhysicalMaterial;
  rubber: THREE.MeshStandardMaterial;
  leather: THREE.MeshPhysicalMaterial;
  alcantara: THREE.MeshStandardMaterial;
  redAccent: THREE.MeshStandardMaterial;
  softTopFabric: THREE.MeshStandardMaterial;
  drlEmissive: THREE.MeshStandardMaterial;
  taillightEmissive: THREE.MeshStandardMaterial;
  ambientBlue: THREE.MeshStandardMaterial;
  ambientRed: THREE.MeshStandardMaterial;
  interiorGlow: THREE.MeshStandardMaterial;
  engineBlock: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createM4MaterialLibrary(
  paintOpt: PaintOption,
  drlColorHex: string
): M4MaterialLibrary {
  const isSoftwareGl = detectSoftwareGl();

  const flakeNormal = createMetallicFlakeNormalMap();
  const carbonTex = createCarbonFiberTextures();
  const leatherTex = createLeatherTextures();
  const brushedNorm = createBrushedAluminiumNormal();
  const titaniumMap = createTitaniumHeatTexture();

  const paint = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(paintOpt.hex),
    metalness: paintOpt.metalness,
    roughness: paintOpt.roughness,
    clearcoat: paintOpt.clearcoat,
    clearcoatRoughness: paintOpt.clearcoatRoughness,
    normalMap: flakeNormal,
    normalScale: new THREE.Vector2(paintOpt.frozen ? 0.04 : 0.12, paintOpt.frozen ? 0.04 : 0.12),
    envMapIntensity: paintOpt.frozen ? 0.85 : 1.35,
  });

  const carbon = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: carbonTex.map,
    normalMap: carbonTex.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap: carbonTex.roughnessMap,
    roughness: 0.25,
    metalness: 0.28,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });

  const glossBlack = new THREE.MeshPhysicalMaterial({
    color: 0x0b0c10,
    metalness: 0.35,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });

  const mattePlastic = new THREE.MeshStandardMaterial({
    color: 0x16181d,
    metalness: 0.08,
    roughness: 0.78,
  });

  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x101824,
    metalness: 0.05,
    roughness: 0.06,
    transmission: isSoftwareGl ? 0 : 0.78,
    transparent: true,
    opacity: isSoftwareGl ? 0.42 : 0.88,
    ior: 1.5,
    thickness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    depthWrite: false,
  });

  const glassDark = new THREE.MeshPhysicalMaterial({
    color: 0x070b12,
    metalness: 0.12,
    roughness: 0.04,
    transparent: true,
    opacity: 0.72,
    clearcoat: 1.0,
    depthWrite: false,
  });

  const aluminium = new THREE.MeshPhysicalMaterial({
    color: 0xc2c8d0,
    metalness: 0.92,
    roughness: 0.22,
    normalMap: brushedNorm,
    normalScale: new THREE.Vector2(0.18, 0.18),
    anisotropy: 0.75,
  });

  const chrome = new THREE.MeshStandardMaterial({
    color: 0xe6eaf0,
    metalness: 0.98,
    roughness: 0.06,
  });

  const titaniumExhaust = new THREE.MeshPhysicalMaterial({
    map: titaniumMap,
    metalness: 0.95,
    roughness: 0.22,
    clearcoat: 0.4,
    envMapIntensity: 1.3,
  });

  const rubber = new THREE.MeshStandardMaterial({
    color: 0x141518,
    metalness: 0.02,
    roughness: 0.86,
  });

  const leather = new THREE.MeshPhysicalMaterial({
    color: 0x17181c,
    metalness: 0.05,
    roughness: 0.62,
    normalMap: leatherTex.normalMap,
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughnessMap: leatherTex.roughnessMap,
    sheen: 0.25,
    sheenRoughness: 0.6,
  });

  const alcantara = new THREE.MeshPhysicalMaterial({
    color: 0x1a1c21,
    metalness: 0.02,
    roughness: 0.92,
    sheen: 0.5,
    sheenColor: new THREE.Color(0x3a3f47),
    sheenRoughness: 0.78,
  });

  const redAccent = new THREE.MeshStandardMaterial({
    color: 0xe22718,
    metalness: 0.35,
    roughness: 0.26,
    emissive: 0x2e0402,
    emissiveIntensity: 0.35,
  });

  const softTopFabric = new THREE.MeshStandardMaterial({
    color: 0x14161a,
    metalness: 0.04,
    roughness: 0.94,
    normalMap: leatherTex.normalMap,
    normalScale: new THREE.Vector2(0.2, 0.2),
  });

  const drlColor = new THREE.Color(drlColorHex);
  const drlEmissive = new THREE.MeshStandardMaterial({
    color: drlColor,
    emissive: drlColor,
    emissiveIntensity: 2.2,
    roughness: 0.1,
    metalness: 0.1,
  });

  const taillightEmissive = new THREE.MeshStandardMaterial({
    color: 0xff1e1e,
    emissive: 0xff1414,
    emissiveIntensity: 2.4,
    roughness: 0.12,
    metalness: 0.05,
  });

  const ambientBlue = new THREE.MeshStandardMaterial({
    color: 0x1c69d4,
    emissive: 0x1c69d4,
    emissiveIntensity: 2.0,
    roughness: 0.2,
  });

  const ambientRed = new THREE.MeshStandardMaterial({
    color: 0xe22718,
    emissive: 0xe22718,
    emissiveIntensity: 2.0,
    roughness: 0.2,
  });

  const interiorGlow = new THREE.MeshStandardMaterial({
    color: 0xe22718,
    emissive: 0xe22718,
    emissiveIntensity: 1.8,
  });

  const engineBlock = new THREE.MeshStandardMaterial({
    color: 0x525760,
    metalness: 0.85,
    roughness: 0.36,
    normalMap: brushedNorm,
    normalScale: new THREE.Vector2(0.25, 0.25),
  });

  const allMaterials = [
    paint, carbon, glossBlack, mattePlastic, glass, glassDark, aluminium,
    chrome, titaniumExhaust, rubber, leather, alcantara, redAccent,
    softTopFabric, drlEmissive, taillightEmissive, ambientBlue, ambientRed,
    interiorGlow, engineBlock,
  ];
  const allTextures = [
    flakeNormal,
    carbonTex.map,
    carbonTex.normalMap,
    carbonTex.roughnessMap,
    leatherTex.normalMap,
    leatherTex.roughnessMap,
    brushedNorm,
    titaniumMap,
  ];

  return {
    paint,
    carbon,
    glossBlack,
    mattePlastic,
    glass,
    glassDark,
    aluminium,
    chrome,
    titaniumExhaust,
    rubber,
    leather,
    alcantara,
    redAccent,
    softTopFabric,
    drlEmissive,
    taillightEmissive,
    ambientBlue,
    ambientRed,
    interiorGlow,
    engineBlock,
    dispose: () => {
      allMaterials.forEach((m) => m.dispose());
      allTextures.forEach((t) => t.dispose());
    },
  };
}
