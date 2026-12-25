import * as THREE from 'three';
import {
  CALIPER_OPTIONS,
  M4_DIMENSIONS,
  PAINT_OPTIONS,
  PARTS_CATALOG,
  WHEEL_OPTIONS,
  type CaliperId,
  type CarVariantConfig,
  type PaintId,
  type WheelId,
} from '../../data/cars';
import {
  createM4MaterialLibrary,
  type M4MaterialLibrary,
} from '../materials/materialLibrary';
import { createWheelAssembly, type WheelAssemblyResult } from './shared/WheelBrake';
import { createS58Engine, type S58EngineRig } from './shared/S58Engine';
import { createInteriorAssembly, type InteriorAssembly } from './shared/Interior';
import { disposeObject3D } from '../webglUtils';

export interface BuiltM4Car {
  root: THREE.Group;
  config: CarVariantConfig;
  mats: M4MaterialLibrary;
  wheels: WheelAssemblyResult[];
  engine: S58EngineRig;
  interior: InteriorAssembly;
  partsMap: Map<string, THREE.Group>;
  bodyShellMeshes: THREE.Mesh[];
  lightControl: {
    setHeadlightsIntensity: (val: number) => void;
    setTaillightsIntensity: (val: number) => void;
  };
  applyPaint: (paintId: PaintId) => void;
  applyWheel: (wheelId: WheelId) => void;
  applyCaliper: (caliperId: CaliperId) => void;
  dispose: () => void;
}

/**
 * Generates a smooth cross-section lofted BufferGeometry from an ordered array of stations.
 * Each station returns a closed ring of [x, y, z] points in counter-clockwise order.
 */
function buildLoftedGeometry(stations: Array<Array<[number, number, number]>>): THREE.BufferGeometry {
  const numStations = stations.length;
  const ringLen = stations[0].length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let s = 0; s < numStations; s++) {
    const v = s / (numStations - 1);
    for (let r = 0; r < ringLen; r++) {
      const [x, y, z] = stations[s][r];
      positions.push(x, y, z);
      uvs.push(r / ringLen, v);
    }
  }

  for (let s = 0; s < numStations - 1; s++) {
    for (let r = 0; r < ringLen; r++) {
      const nextR = (r + 1) % ringLen;
      const a = s * ringLen + r;
      const b = s * ringLen + nextR;
      const c = (s + 1) * ringLen + nextR;
      const d = (s + 1) * ringLen + r;
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  // End caps
  const rearCenterIdx = positions.length / 3;
  const rearZ = stations[0][0][2];
  positions.push(0, 0.56, rearZ);
  uvs.push(0.5, 0);
  for (let r = 0; r < ringLen; r++) {
    const nextR = (r + 1) % ringLen;
    indices.push(rearCenterIdx, r, nextR);
  }

  const frontCenterIdx = positions.length / 3;
  const frontZ = stations[numStations - 1][0][2];
  positions.push(0, 0.48, frontZ);
  uvs.push(0.5, 1);
  const lastBase = (numStations - 1) * ringLen;
  for (let r = 0; r < ringLen; r++) {
    const nextR = (r + 1) % ringLen;
    indices.push(frontCenterIdx, lastBase + nextR, lastBase + r);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Generates an authentic G82/G83 M4 wide-body lower hull profile ring at station Z.
 */
function makeBodyStation(
  z: number,
  halfWidthBottom: number,
  halfWidthMid: number,
  halfWidthTop: number,
  yBottom: number,
  yBelt: number,
  yCrown: number,
  wheelArchFlare = 0
): Array<[number, number, number]> {
  const hwB = halfWidthBottom + wheelArchFlare * 0.65;
  const hwM = halfWidthMid + wheelArchFlare;
  const hwT = halfWidthTop + wheelArchFlare * 0.3;
  // 16 points around cross-section (CCW looking from +Z toward -Z)
  return [
    [0, yBottom, z],
    [hwB * 0.62, yBottom, z],
    [hwB, yBottom + 0.04, z],
    [hwM, yBottom + (yBelt - yBottom) * 0.42, z],
    [hwM * 0.99, yBottom + (yBelt - yBottom) * 0.78, z],
    [hwT * 1.03, yBelt - 0.02, z],
    [hwT * 0.88, yBelt + 0.04, z],
    [hwT * 0.42, yCrown, z],
    [0, yCrown + 0.015, z],
    [-hwT * 0.42, yCrown, z],
    [-hwT * 0.88, yBelt + 0.04, z],
    [-hwT * 1.03, yBelt - 0.02, z],
    [-hwM * 0.99, yBottom + (yBelt - yBottom) * 0.78, z],
    [-hwM, yBottom + (yBelt - yBottom) * 0.42, z],
    [-hwB, yBottom + 0.04, z],
    [-hwB * 0.62, yBottom, z],
  ];
}

function registerPart(
  partsMap: Map<string, THREE.Group>,
  parent: THREE.Group,
  partId: string
): THREE.Group {
  const g = new THREE.Group();
  g.name = partId;
  const spec = PARTS_CATALOG.find((p) => p.id === partId);
  g.userData = {
    partId,
    category: spec?.category ?? 'Body',
    explodeVec: spec ? new THREE.Vector3(...spec.explodeVec) : new THREE.Vector3(),
    basePos: new THREE.Vector3(),
    xrayColor: spec?.xrayColor ?? '#2E89FF',
  };
  partsMap.set(partId, g);
  parent.add(g);
  return g;
}

export function buildM4Car(config: CarVariantConfig): BuiltM4Car {
  const root = new THREE.Group();
  root.name = `bmw_m4_${config.id}`;

  const paintOpt = PAINT_OPTIONS.find((p) => p.id === config.defaultPaint) ?? PAINT_OPTIONS[0];
  const wheelOpt = WHEEL_OPTIONS.find((w) => w.id === config.defaultWheel) ?? WHEEL_OPTIONS[0];
  const caliperOpt = CALIPER_OPTIONS.find((c) => c.id === config.defaultCaliper) ?? CALIPER_OPTIONS[0];

  const mats = createM4MaterialLibrary(paintOpt, config.drlColor);
  const partsMap = new Map<string, THREE.Group>();
  const bodyShellMeshes: THREE.Mesh[] = [];

  const trackPaintMesh = (m: THREE.Mesh) => {
    m.castShadow = true;
    m.receiveShadow = true;
    bodyShellMeshes.push(m);
    return m;
  };

  // ========================================================================
  // 1. BODY SHELL (sculpted lofted G82/G83 fuselage with wide M fenders)
  // ========================================================================
  const bodyGroup = registerPart(partsMap, root, 'body_shell');

  const zStations = [
    // rear end (-Z)
    makeBodyStation(-2.34, 0.72, 0.78, 0.72, 0.24, 0.86, 0.90, 0),
    makeBodyStation(-2.12, 0.82, 0.88, 0.80, 0.22, 0.90, 0.94, 0.02),
    makeBodyStation(-1.78, 0.87, 0.92, 0.83, 0.19, 0.92, 0.96, 0.05),
    makeBodyStation(-1.42, 0.88, 0.945, 0.84, 0.18, 0.925, 0.95, 0.085), // rear wheel haunch
    makeBodyStation(-1.02, 0.86, 0.91, 0.81, 0.18, 0.90, 0.92, 0.03),
    makeBodyStation(-0.45, 0.84, 0.885, 0.79, 0.17, 0.88, 0.88, 0), // door waist
    makeBodyStation(0.25, 0.84, 0.885, 0.79, 0.17, 0.87, 0.87, 0),
    makeBodyStation(0.88, 0.86, 0.91, 0.81, 0.17, 0.86, 0.87, 0.02),
    makeBodyStation(1.43, 0.88, 0.94, 0.83, 0.17, 0.84, 0.85, 0.075), // front wheel flare
    makeBodyStation(1.88, 0.84, 0.89, 0.78, 0.18, 0.77, 0.79, 0.02),
    makeBodyStation(2.22, 0.74, 0.79, 0.68, 0.19, 0.68, 0.71, 0),
    makeBodyStation(2.36, 0.62, 0.66, 0.56, 0.21, 0.59, 0.62, 0),
  ];
  const shellGeom = buildLoftedGeometry(zStations);
  const shellMesh = trackPaintMesh(new THREE.Mesh(shellGeom, mats.paint));
  bodyGroup.add(shellMesh);

  // Dark recessed wheel arch liners (4)
  const archLinerGeom = new THREE.CylinderGeometry(
    M4_DIMENSIONS.wheelRadiusRear + 0.045,
    M4_DIMENSIONS.wheelRadiusRear + 0.045,
    0.34,
    24,
    1,
    false,
    0,
    Math.PI
  );
  archLinerGeom.rotateZ(Math.PI / 2);
  archLinerGeom.rotateY(Math.PI / 2);

  [
    [0.77, 0.35, M4_DIMENSIONS.frontWheelZ],
    [-0.77, 0.35, M4_DIMENSIONS.frontWheelZ],
    [0.78, 0.36, M4_DIMENSIONS.rearWheelZ],
    [-0.78, 0.36, M4_DIMENSIONS.rearWheelZ],
  ].forEach(([ax, ay, az]) => {
    const liner = new THREE.Mesh(archLinerGeom, mats.mattePlastic);
    liner.position.set(ax, ay, az);
    bodyGroup.add(liner);
  });

  // Sculpted side skirts (gloss black / carbon blades)
  [-0.89, 0.89].forEach((sx) => {
    const skirt = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.045, 2.04),
      config.hasCarbonLip ? mats.carbon : mats.glossBlack
    );
    skirt.position.set(sx, 0.185, 0.0);
    bodyGroup.add(skirt);

    if (config.hasRedStripes) {
      const redSkirt = new THREE.Mesh(
        new THREE.BoxGeometry(0.015, 0.014, 1.98),
        mats.redAccent
      );
      redSkirt.position.set(sx + (sx > 0 ? 0.042 : -0.042), 0.185, 0);
      bodyGroup.add(redSkirt);
    }

    // Iconic M Side Gill vents on front fenders
    const gill = new THREE.Mesh(
      new THREE.BoxGeometry(0.025, 0.18, 0.22),
      mats.glossBlack
    );
    gill.position.set(sx + (sx > 0 ? 0.018 : -0.018), 0.62, 0.92);
    bodyGroup.add(gill);
  });

  // Cabin greenhouse / A, B, C pillars (or Convertible open-air frame!)
  const windshieldShape = new THREE.Shape();
  windshieldShape.moveTo(-0.72, 0);
  windshieldShape.lineTo(0.72, 0);
  windshieldShape.lineTo(0.58, 0.56);
  windshieldShape.lineTo(-0.58, 0.56);
  windshieldShape.closePath();

  const windshield = new THREE.Mesh(
    new THREE.PlaneGeometry(1.36, 0.68),
    mats.glass
  );
  windshield.position.set(0, 1.07, 0.72);
  windshield.rotation.x = -0.96;
  windshield.renderOrder = 3;
  bodyGroup.add(windshield);

  // A-Pillars
  [-0.68, 0.68].forEach((px) => {
    const pillar = new THREE.Mesh(
      new THREE.BoxGeometry(0.075, 0.62, 0.08),
      mats.paint
    );
    pillar.position.set(px * 0.96, 1.09, 0.68);
    pillar.rotation.x = -0.94;
    pillar.rotation.z = px > 0 ? 0.22 : -0.22;
    trackPaintMesh(pillar);
    bodyGroup.add(pillar);
  });

  // ========================================================================
  // 2. ROOF (Double-bubble CFRP roof OR Convertible panel-bow soft-top)
  // ========================================================================
  const roofGroup = registerPart(partsMap, root, 'roof');

  if (!config.isConvertible) {
    // Fastback greenhouse side arches + C-pillars
    [-0.64, 0.64].forEach((rx) => {
      const archCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(rx * 1.0, 1.32, 0.42),
        new THREE.Vector3(rx * 0.98, 1.385, -0.15),
        new THREE.Vector3(rx * 1.0, 1.30, -0.82),
        new THREE.Vector3(rx * 1.15, 0.95, -1.46),
      ]);
      const arch = new THREE.Mesh(
        new THREE.TubeGeometry(archCurve, 24, 0.048, 8, false),
        mats.paint
      );
      trackPaintMesh(arch);
      roofGroup.add(arch);
    });

    // Double-bubble exposed CFRP roof skin
    const roofStations: Array<Array<[number, number, number]>> = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      const z = -0.98 + t * 1.44;
      const archH = Math.sin(t * Math.PI) * 0.085 + 1.295;
      const hw = 0.635 - Math.abs(t - 0.5) * 0.05;
      // Double-bubble dip at center x=0
      roofStations.push([
        [0, archH - 0.025, z],
        [hw * 0.45, archH, z],
        [hw, archH - 0.045, z],
        [hw, archH - 0.068, z],
        [-hw, archH - 0.068, z],
        [-hw, archH - 0.045, z],
        [-hw * 0.45, archH, z],
      ]);
    }
    const roofMesh = new THREE.Mesh(buildLoftedGeometry(roofStations), mats.carbon);
    roofMesh.castShadow = true;
    roofMesh.receiveShadow = true;
    roofGroup.add(roofMesh);

    // Shark-fin roof antenna
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.10, 4), mats.glossBlack);
    fin.position.set(0, 1.375, -0.68);
    fin.scale.set(0.65, 1, 1.85);
    roofGroup.add(fin);

    // Sloped rear glass
    const rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 0.72), mats.glassDark);
    rearGlass.position.set(0, 1.11, -1.14);
    rearGlass.rotation.x = 1.06;
    rearGlass.rotation.y = Math.PI;
    rearGlass.renderOrder = 3;
    roofGroup.add(rearGlass);

    // Side quarter windows
    [-0.70, 0.70].forEach((qx) => {
      const qGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.34), mats.glassDark);
      qGlass.position.set(qx, 1.07, -0.78);
      qGlass.rotation.y = qx > 0 ? Math.PI / 2 : -Math.PI / 2;
      qGlass.rotation.x = qx > 0 ? -0.18 : 0.18;
      roofGroup.add(qGlass);
    });

    // Optional CSL red twin stripes across roof
    if (config.hasRedStripes) {
      [-0.36, 0.36].forEach((sx) => {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.015, 1.34), mats.redAccent);
        stripe.position.set(sx, 1.368, -0.26);
        roofGroup.add(stripe);
      });
    }
  } else {
    // Convertible open-air sculpted rear tonneau cover + dual safety roll hoops
    const tonneau = new THREE.Mesh(
      new THREE.BoxGeometry(1.38, 0.06, 0.56),
      mats.paint
    );
    tonneau.position.set(0, 0.94, -1.18);
    trackPaintMesh(tonneau);
    roofGroup.add(tonneau);

    [-0.38, 0.38].forEach((hx) => {
      const hoop = new THREE.Mesh(
        new THREE.TorusGeometry(0.14, 0.022, 10, 20, Math.PI),
        mats.glossBlack
      );
      hoop.position.set(hx, 0.96, -0.82);
      roofGroup.add(hoop);
    });
  }

  // ========================================================================
  // 3. POWERDOME HOOD
  // ========================================================================
  const hoodGroup = registerPart(partsMap, root, 'hood');
  const hoodMesh = trackPaintMesh(
    new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.045, 1.38), mats.paint)
  );
  hoodMesh.position.set(0, 0.805, 1.48);
  hoodMesh.rotation.x = 0.115;
  hoodGroup.add(hoodMesh);

  // Sculpted dual powerdomes
  [-0.24, 0.24].forEach((dx) => {
    const dome = trackPaintMesh(
      new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.036, 1.04), mats.paint)
    );
    dome.position.set(dx, 0.835, 1.45);
    dome.rotation.x = 0.115;
    hoodGroup.add(dome);
  });

  // Exposed carbon center recesses + red outline stripes for CSL / CS
  if (config.hasRedStripes || config.id === 'cs') {
    [-0.24, 0.24].forEach((dx) => {
      const carbonInset = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.015, 0.72),
        mats.carbon
      );
      carbonInset.position.set(dx, 0.858, 1.42);
      carbonInset.rotation.x = 0.115;
      hoodGroup.add(carbonInset);

      if (config.hasRedStripes) {
        const edgeRed = new THREE.Mesh(
          new THREE.BoxGeometry(0.018, 0.018, 0.74),
          mats.redAccent
        );
        edgeRed.position.set(dx + (dx > 0 ? 0.095 : -0.095), 0.858, 1.42);
        edgeRed.rotation.x = 0.115;
        hoodGroup.add(edgeRed);
      }
    });
  }

  // Front BMW Roundel on nose edge
  const frontRoundel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.046, 0.046, 0.012, 24),
    mats.chrome
  );
  frontRoundel.position.set(0, 0.725, 2.24);
  frontRoundel.rotation.x = 1.25;
  hoodGroup.add(frontRoundel);
  const frontRoundelBlue = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 0.015, 24),
    new THREE.MeshStandardMaterial({ color: 0x1c69d4, metalness: 0.5, roughness: 0.25 })
  );
  frontRoundelBlue.position.copy(frontRoundel.position);
  frontRoundelBlue.rotation.copy(frontRoundel.rotation);
  hoodGroup.add(frontRoundelBlue);

  // ========================================================================
  // 4. FRONT BUMPER & ICONIC FRAMELESS VERTICAL DOUBLE KIDNEY GRILLE
  // ========================================================================
  const frontBumperGroup = registerPart(partsMap, root, 'front_bumper');

  // Deep sculpted lower chin splitter
  const splitter = new THREE.Mesh(
    new THREE.BoxGeometry(
      config.frontSplitterStyle === 'csl' ? 1.82 : 1.74,
      0.035,
      config.frontSplitterStyle === 'csl' ? 0.34 : 0.22
    ),
    config.frontSplitterStyle !== 'standard' ? mats.carbon : mats.glossBlack
  );
  splitter.position.set(0, 0.165, 2.26);
  frontBumperGroup.add(splitter);

  if (config.hasRedStripes) {
    const splitterRed = new THREE.Mesh(
      new THREE.BoxGeometry(1.83, 0.012, 0.018),
      mats.redAccent
    );
    splitterRed.position.set(0, 0.165, 2.43);
    frontBumperGroup.add(splitterRed);
  }

  // Twin vertical frameless kidney grilles
  [-0.22, 0.22].forEach((gx) => {
    const kFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.37, 0.44, 0.09),
      mats.glossBlack
    );
    kFrame.position.set(gx, 0.43, 2.345);
    kFrame.rotation.x = 0.08;
    frontBumperGroup.add(kFrame);

    if (config.hasRedStripes || config.id === 'cs') {
      const accentOutline = new THREE.Mesh(
        new THREE.BoxGeometry(0.388, 0.458, 0.016),
        mats.redAccent
      );
      accentOutline.position.set(gx, 0.43, 2.382);
      accentOutline.rotation.x = 0.08;
      frontBumperGroup.add(accentOutline);
    }

    // Horizontal M slats (CSL gets sparse Y-structure motorsport grille)
    const slatCount = config.id === 'csl' || config.id === 'cs' ? 3 : 6;
    for (let s = 0; s < slatCount; s++) {
      const slat = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.018, 0.045),
        mats.mattePlastic
      );
      slat.position.set(gx, 0.27 + (s / (slatCount - 1)) * 0.30, 2.39);
      frontBumperGroup.add(slat);
    }
  });

  // Side sculpted air curtains
  [-0.64, 0.64].forEach((ax) => {
    const intake = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.28, 0.14),
      mats.glossBlack
    );
    intake.position.set(ax, 0.34, 2.24);
    intake.rotation.y = ax > 0 ? 0.32 : -0.32;
    frontBumperGroup.add(intake);
  });

  // ========================================================================
  // 5. REAR BUMPER, DIFFUSER & QUAD 100mm TITANIUM EXHAUST
  // ========================================================================
  const rearBumperGroup = registerPart(partsMap, root, 'rear_bumper');
  const diffuser = new THREE.Mesh(
    new THREE.BoxGeometry(1.56, 0.22, 0.16),
    mats.carbon
  );
  diffuser.position.set(0, 0.27, -2.31);
  rearBumperGroup.add(diffuser);

  // Vertical aero diffuser fins
  [-0.22, -0.07, 0.07, 0.22].forEach((fx) => {
    const fin = new THREE.Mesh(
      new THREE.BoxGeometry(0.018, 0.19, 0.22),
      mats.carbon
    );
    fin.position.set(fx, 0.24, -2.32);
    rearBumperGroup.add(fin);
  });

  // Quad 100mm heat-blued titanium exhaust tips
  const exhaustGroup = registerPart(partsMap, root, 'exhaust_quad');
  const pipeOffsets = [-0.52, -0.39, 0.39, 0.52];
  pipeOffsets.forEach((ex) => {
    const tip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 0.22, 24, 1, true),
      mats.titaniumExhaust
    );
    tip.rotation.x = Math.PI / 2;
    tip.position.set(ex, 0.275, -2.36);
    exhaustGroup.add(tip);

    const innerDark = new THREE.Mesh(
      new THREE.CircleGeometry(0.044, 16),
      new THREE.MeshBasicMaterial({ color: 0x050506 })
    );
    innerDark.position.set(ex, 0.275, -2.32);
    innerDark.rotation.y = Math.PI;
    exhaustGroup.add(innerDark);
  });

  // Rear valved muffler box + twin exhaust runs forward
  const muffler = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.14, 0.34),
    mats.aluminium
  );
  muffler.position.set(0, 0.28, -1.96);
  exhaustGroup.add(muffler);

  [-0.18, 0.18].forEach((px) => {
    const runCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(px, 0.26, -1.85),
      new THREE.Vector3(px, 0.22, -0.4),
      new THREE.Vector3(px * 1.1, 0.28, 1.1),
    ]);
    exhaustGroup.add(
      new THREE.Mesh(new THREE.TubeGeometry(runCurve, 20, 0.032, 10, false), mats.titaniumExhaust)
    );
  });

  // ========================================================================
  // 6. TRUNK LID & INTEGRATED CSL DUCKTAIL / CARBON LIP SPOILER
  // ========================================================================
  const trunkGroup = registerPart(partsMap, root, 'trunk');
  const trunkMesh = trackPaintMesh(
    new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.055, 0.56), mats.paint)
  );
  trunkMesh.position.set(0, 0.925, -1.98);
  trunkMesh.rotation.x = -0.05;
  trunkGroup.add(trunkMesh);

  if (config.hasDucktail) {
    // Signature sculpted sweeping M4 CSL Ducktail Spoiler
    const ducktail = trackPaintMesh(
      new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.14, 0.16), mats.paint)
    );
    ducktail.position.set(0, 0.995, -2.23);
    ducktail.rotation.x = 0.56;
    trunkGroup.add(ducktail);

    const duckEdge = new THREE.Mesh(
      new THREE.BoxGeometry(1.245, 0.022, 0.04),
      mats.carbon
    );
    duckEdge.position.set(0, 1.055, -2.275);
    trunkGroup.add(duckEdge);
  } else if (config.hasCarbonLip) {
    const lip = new THREE.Mesh(
      new THREE.BoxGeometry(1.22, 0.036, 0.095),
      mats.carbon
    );
    lip.position.set(0, 0.96, -2.21);
    lip.rotation.x = 0.3;
    trunkGroup.add(lip);
  }

  // Rear BMW Roundel badge
  const rearRoundel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.042, 0.015, 24),
    mats.chrome
  );
  rearRoundel.position.set(0, 0.85, -2.35);
  rearRoundel.rotation.x = Math.PI / 2;
  trunkGroup.add(rearRoundel);

  // ========================================================================
  // 7. DOORS (Left & Right) WITH M TWIN-STALK WING MIRRORS
  // ========================================================================
  const buildDoor = (isLeft: boolean) => {
    const side = isLeft ? 1 : -1;
    const doorGroup = registerPart(partsMap, root, isLeft ? 'door_left' : 'door_right');

    const panel = trackPaintMesh(
      new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.62, 1.18), mats.paint)
    );
    panel.position.set(side * 0.855, 0.56, -0.02);
    doorGroup.add(panel);

    // Flush door handle
    const handle = new THREE.Mesh(
      new THREE.BoxGeometry(0.025, 0.032, 0.16),
      mats.glossBlack
    );
    handle.position.set(side * 0.895, 0.76, -0.24);
    doorGroup.add(handle);

    // Frameless side door glass
    if (!config.isConvertible) {
      const sideGlass = new THREE.Mesh(
        new THREE.PlaneGeometry(0.96, 0.40),
        mats.glass
      );
      sideGlass.position.set(side * 0.74, 1.09, 0.04);
      sideGlass.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      sideGlass.rotation.x = side > 0 ? -0.24 : 0.24;
      doorGroup.add(sideGlass);
    }

    // M twin-stalk aerodynamic wing mirror cap (carbon)
    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 0.09), mats.glossBlack);
    stalk.position.set(side * 0.96, 0.88, 0.56);
    doorGroup.add(stalk);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.095, 0.12), mats.carbon);
    cap.position.set(side * 1.03, 0.91, 0.54);
    doorGroup.add(cap);

    // CSL red door stripe
    if (config.hasRedStripes) {
      const dStripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.014, 0.016, 1.14),
        mats.redAccent
      );
      dStripe.position.set(side * 0.898, 0.66, -0.02);
      doorGroup.add(dStripe);
    }
  };
  buildDoor(true);
  buildDoor(false);

  // ========================================================================
  // 8. LIGHTING: LASERLIGHT DRLs + 3D OLED TAILLIGHTS
  // ========================================================================
  const lightsGroup = registerPart(partsMap, root, 'lights_electronics');

  [-0.64, 0.64].forEach((lx) => {
    const s = lx > 0 ? 1 : -1;
    // Headlight smoked polycarbonate housing
    const hlHousing = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.12, 0.26),
      mats.glossBlack
    );
    hlHousing.position.set(lx, 0.63, 2.16);
    hlHousing.rotation.y = s * 0.28;
    lightsGroup.add(hlHousing);

    // Twin iconic L/hexagonal Laserlight DRL blades
    [-0.085, 0.085].forEach((offset) => {
      const drlBlade = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.028, 0.045),
        mats.drlEmissive
      );
      drlBlade.position.set(lx + offset, 0.615, 2.275 - Math.abs(offset) * 0.2);
      drlBlade.rotation.y = s * 0.28;
      lightsGroup.add(drlBlade);
    });

    // Taillight dark housing
    const tlHousing = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.125, 0.12),
      mats.glossBlack
    );
    tlHousing.position.set(lx * 0.96, 0.77, -2.29);
    tlHousing.rotation.y = s * -0.18;
    lightsGroup.add(tlHousing);

    // OLED stacked laser ribbon taillights (brighter intricate layers on LCI/CS/CSL)
    const layers = config.hasOledTaillights ? 3 : 1;
    for (let k = 0; k < layers; k++) {
      const ribbon = new THREE.Mesh(
        new THREE.BoxGeometry(0.36 - k * 0.04, 0.022, 0.04),
        mats.taillightEmissive
      );
      ribbon.position.set(
        lx * 0.96,
        0.74 + k * 0.03,
        -2.345 + (layers === 3 ? k * 0.008 : 0)
      );
      ribbon.rotation.y = s * -0.18;
      lightsGroup.add(ribbon);
    }
  });

  // ========================================================================
  // 9. CLAR CHASSIS, SUBFRAMES & COILOVER SUSPENSION
  // ========================================================================
  const chassisGroup = registerPart(partsMap, root, 'chassis_subframe');

  const floorPan = new THREE.Mesh(
    new THREE.BoxGeometry(1.48, 0.05, 3.25),
    mats.mattePlastic
  );
  floorPan.position.set(0, 0.16, 0.0);
  chassisGroup.add(floorPan);

  // Front & rear aluminium subframes
  const frontSub = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.08, 0.56), mats.aluminium);
  frontSub.position.set(0, 0.24, M4_DIMENSIONS.frontWheelZ);
  chassisGroup.add(frontSub);

  const rearSub = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.08, 0.58), mats.aluminium);
  rearSub.position.set(0, 0.25, M4_DIMENSIONS.rearWheelZ);
  chassisGroup.add(rearSub);

  // 4 Helical coilover springs + control arms
  const helixPoints: THREE.Vector3[] = [];
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * Math.PI * 10;
    helixPoints.push(new THREE.Vector3(Math.cos(a) * 0.045, i * 0.011, Math.sin(a) * 0.045));
  }
  const springGeom = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(helixPoints),
    24,
    0.009,
    6,
    false
  );
  const springMat = new THREE.MeshStandardMaterial({
    color: config.id === 'csl' || config.id === 'cs' ? 0xe22718 : 0x1c69d4,
    metalness: 0.6,
    roughness: 0.28,
  });

  [
    [0.64, 0.28, M4_DIMENSIONS.frontWheelZ],
    [-0.64, 0.28, M4_DIMENSIONS.frontWheelZ],
    [0.64, 0.29, M4_DIMENSIONS.rearWheelZ],
    [-0.64, 0.29, M4_DIMENSIONS.rearWheelZ],
  ].forEach(([sx, sy, sz]) => {
    const spring = new THREE.Mesh(springGeom, springMat);
    spring.position.set(sx, sy, sz);
    chassisGroup.add(spring);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.032, 0.048), mats.aluminium);
    arm.position.set(sx + (sx > 0 ? 0.08 : -0.08), sy + 0.04, sz);
    chassisGroup.add(arm);
  });

  // ========================================================================
  // 10. WHEELS & BRAKES (Staggered 19" Front / 20" Rear)
  // ========================================================================
  const wheelsGroup = registerPart(partsMap, root, 'wheels_brakes');
  const wheels: WheelAssemblyResult[] = [];

  const wheelPlacements = [
    { x: M4_DIMENSIONS.trackFront / 2, y: M4_DIMENSIONS.wheelRadiusFront, z: M4_DIMENSIONS.frontWheelZ, r: M4_DIMENSIONS.wheelRadiusFront, w: 0.275, isLeft: true, isFront: true },
    { x: -M4_DIMENSIONS.trackFront / 2, y: M4_DIMENSIONS.wheelRadiusFront, z: M4_DIMENSIONS.frontWheelZ, r: M4_DIMENSIONS.wheelRadiusFront, w: 0.275, isLeft: false, isFront: true },
    { x: M4_DIMENSIONS.trackRear / 2, y: M4_DIMENSIONS.wheelRadiusRear, z: M4_DIMENSIONS.rearWheelZ, r: M4_DIMENSIONS.wheelRadiusRear, w: 0.295, isLeft: true, isFront: false },
    { x: -M4_DIMENSIONS.trackRear / 2, y: M4_DIMENSIONS.wheelRadiusRear, z: M4_DIMENSIONS.rearWheelZ, r: M4_DIMENSIONS.wheelRadiusRear, w: 0.295, isLeft: false, isFront: false },
  ];

  wheelPlacements.forEach((wp) => {
    const built = createWheelAssembly({
      radius: wp.r,
      width: wp.w,
      wheelOpt,
      caliperOpt,
      tyreLabel: config.tyreLabel,
      isLeft: wp.isLeft,
      isFront: wp.isFront,
    });
    built.group.position.set(wp.x, wp.y, wp.z);
    wheelsGroup.add(built.group);
    wheels.push(built);
  });

  // ========================================================================
  // 11. S58 3.0L TWIN-TURBO INLINE-SIX POWERTRAIN
  // ========================================================================
  const engine = createS58Engine(
    mats,
    config.hasXDrive,
    config.id === 'csl' || config.id === 'cs'
  );
  const enginePart = registerPart(partsMap, root, 'engine_s58');
  enginePart.add(engine.group);

  const gearboxPart = registerPart(partsMap, root, 'gearbox_zf');
  gearboxPart.add(engine.gearboxGroup);

  // ========================================================================
  // 12. INTERIOR COCKPIT
  // ========================================================================
  const interior = createInteriorAssembly(
    mats,
    config.id === 'csl',
    config.isConvertible
  );
  const interiorPart = registerPart(partsMap, root, 'interior_cockpit');
  interiorPart.add(interior.group);

  // Snapshot original materials per mesh for safe X-Ray / Isolate restoration
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      m.userData.origMaterial = m.material;
    }
  });

  return {
    root,
    config,
    mats,
    wheels,
    engine,
    interior,
    partsMap,
    bodyShellMeshes,
    lightControl: {
      setHeadlightsIntensity: (val: number) => {
        mats.drlEmissive.emissiveIntensity = val;
      },
      setTaillightsIntensity: (val: number) => {
        mats.taillightEmissive.emissiveIntensity = val;
      },
    },
    applyPaint: (paintId: PaintId) => {
      const opt = PAINT_OPTIONS.find((p) => p.id === paintId);
      if (!opt) return;
      mats.paint.color.set(opt.hex);
      mats.paint.metalness = opt.metalness;
      mats.paint.roughness = opt.roughness;
      mats.paint.clearcoat = opt.clearcoat;
      mats.paint.clearcoatRoughness = opt.clearcoatRoughness;
      mats.paint.envMapIntensity = opt.frozen ? 0.85 : 1.35;
      mats.paint.normalScale.set(opt.frozen ? 0.04 : 0.12, opt.frozen ? 0.04 : 0.12);
    },
    applyWheel: (wheelId: WheelId) => {
      const opt = WHEEL_OPTIONS.find((w) => w.id === wheelId);
      if (!opt) return;
      wheels.forEach((w) => w.setWheelOption(opt));
    },
    applyCaliper: (caliperId: CaliperId) => {
      const opt = CALIPER_OPTIONS.find((c) => c.id === caliperId);
      if (!opt) return;
      wheels.forEach((w) => w.setCaliperOption(opt));
    },
    dispose: () => {
      mats.dispose();
      disposeObject3D(root);
    },
  };
}
