import * as THREE from 'three';
import { createValveCoverTexture } from '../../materials/proceduralTextures';
import type { M4MaterialLibrary } from '../../materials/materialLibrary';

export interface S58EngineRig {
  group: THREE.Group;
  gearboxGroup: THREE.Group;
  strutBraceGroup: THREE.Group;
  blockCutawayMaterials: THREE.Material[];
  particleSystem: THREE.Group;
  update: (timeSec: number, rpm: number) => void;
  setCutaway: (enabled: boolean) => void;
}

// Inline-6 firing order 1-5-3-6-2-4 phase angles (in radians)
const FIRING_PHASES = [
  0,
  (4 * Math.PI) / 3,
  (2 * Math.PI) / 3,
  (2 * Math.PI) / 3,
  (4 * Math.PI) / 3,
  0,
];

export function createS58Engine(
  mats: M4MaterialLibrary,
  hasXDrive: boolean,
  isCslOrCs: boolean
): S58EngineRig {
  const group = new THREE.Group();
  group.name = 'engine_s58';

  const blockCutawayMaterials: THREE.Material[] = [];

  const blockMat = new THREE.MeshStandardMaterial({
    color: 0x3b4049,
    metalness: 0.84,
    roughness: 0.36,
    side: THREE.DoubleSide,
  });
  blockCutawayMaterials.push(blockMat);

  const pistonMat = new THREE.MeshStandardMaterial({
    color: 0xd4dae3,
    metalness: 0.94,
    roughness: 0.16,
  });

  const crankMat = new THREE.MeshStandardMaterial({
    color: 0x626873,
    metalness: 0.95,
    roughness: 0.24,
  });

  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xc27b48,
    metalness: 0.92,
    roughness: 0.28,
  });

  const valveTex = createValveCoverTexture();
  const valveCoverMat = new THREE.MeshPhysicalMaterial({
    map: valveTex,
    metalness: 0.35,
    roughness: 0.32,
    clearcoat: 0.65,
  });
  blockCutawayMaterials.push(valveCoverMat);

  // Cylinder block housing (sits longitudinally along Z)
  const blockGeom = new THREE.BoxGeometry(0.32, 0.32, 0.72);
  const block = new THREE.Mesh(blockGeom, blockMat);
  block.position.set(0, 0.44, 1.32);
  block.castShadow = true;
  group.add(block);

  // Lower oil sump pan
  const sump = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.11, 0.68), mats.mattePlastic);
  sump.position.set(0, 0.24, 1.32);
  group.add(sump);

  // Cylinder head & valve cover with M POWER graphic
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.73), blockMat);
  head.position.set(0, 0.66, 1.32);
  group.add(head);

  const valveCover = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.055, 0.66),
    [
      mats.mattePlastic,
      mats.mattePlastic,
      valveCoverMat,
      mats.mattePlastic,
      mats.mattePlastic,
      mats.mattePlastic,
    ]
  );
  valveCover.position.set(0, 0.75, 1.32);
  group.add(valveCover);

  // Forged Crankshaft rotating group
  const crankshaftGroup = new THREE.Group();
  crankshaftGroup.position.set(0, 0.32, 1.32);
  const crankMain = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, 0.78, 16),
    crankMat
  );
  crankMain.rotation.x = Math.PI / 2;
  crankshaftGroup.add(crankMain);

  // 6 internal pistons + connecting rods + crank throws
  const pistons: THREE.Mesh[] = [];
  const conRods: THREE.Mesh[] = [];
  const crankRadius = 0.044;
  const rodLength = 0.14;
  const cylSpacing = 0.105;

  for (let i = 0; i < 6; i++) {
    const cz = (i - 2.5) * cylSpacing;
    const phase = FIRING_PHASES[i];

    // Crankpin counterweight
    const throwArm = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.09, 0.026), crankMat);
    throwArm.position.set(
      Math.sin(phase) * (crankRadius * 0.5),
      Math.cos(phase) * (crankRadius * 0.5),
      cz
    );
    throwArm.rotation.z = -phase;
    crankshaftGroup.add(throwArm);

    // Piston crown
    const piston = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.036, 0.042, 18),
      pistonMat
    );
    piston.position.set(0, 0.54, 1.32 + cz);
    group.add(piston);
    pistons.push(piston);

    // Connecting rod
    const rod = new THREE.Mesh(new THREE.BoxGeometry(0.015, rodLength, 0.018), crankMat);
    rod.position.set(0, 0.44, 1.32 + cz);
    group.add(rod);
    conRods.push(rod);
  }
  group.add(crankshaftGroup);

  // Dual overhead camshafts
  const camLeft = new THREE.Group();
  camLeft.position.set(0.075, 0.69, 1.32);
  const camRight = new THREE.Group();
  camRight.position.set(-0.075, 0.69, 1.32);

  [camLeft, camRight].forEach((cam) => {
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.011, 0.011, 0.68, 12),
      mats.aluminium
    );
    shaft.rotation.x = Math.PI / 2;
    cam.add(shaft);
    for (let i = 0; i < 6; i++) {
      const lobe = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.042, 0.014), crankMat);
      lobe.position.z = (i - 2.5) * cylSpacing;
      lobe.rotation.z = FIRING_PHASES[i] * 0.5;
      cam.add(lobe);
    }
    group.add(cam);
  });

  // Top-mounted water-to-air intercooler plenum + intake charge pipes
  const plenum = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.085, 0.52),
    mats.glossBlack
  );
  plenum.position.set(0.14, 0.78, 1.34);
  group.add(plenum);

  const chargePipeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.24, 0.54, 1.56),
    new THREE.Vector3(-0.26, 0.74, 1.72),
    new THREE.Vector3(0.04, 0.80, 1.66),
    new THREE.Vector3(0.14, 0.78, 1.56),
  ]);
  const chargePipe = new THREE.Mesh(
    new THREE.TubeGeometry(chargePipeCurve, 24, 0.028, 12, false),
    mats.aluminium
  );
  group.add(chargePipe);

  // Twin mono-scroll turbochargers on exhaust side (-X)
  const turboImpellers: THREE.Group[] = [];
  [1.18, 1.48].forEach((tz) => {
    const housing = new THREE.Mesh(
      new THREE.TorusGeometry(0.068, 0.032, 12, 24),
      crankMat
    );
    housing.position.set(-0.26, 0.48, tz);
    housing.rotation.y = Math.PI / 2;
    group.add(housing);

    const hotSide = new THREE.Mesh(
      new THREE.TorusGeometry(0.062, 0.026, 10, 20),
      copperMat
    );
    hotSide.position.set(-0.29, 0.48, tz - 0.045);
    hotSide.rotation.y = Math.PI / 2;
    group.add(hotSide);

    const impeller = new THREE.Group();
    impeller.position.set(-0.23, 0.48, tz);
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.02, 0.03, 10),
      mats.aluminium
    );
    hub.rotation.z = Math.PI / 2;
    impeller.add(hub);
    for (let b = 0; b < 6; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.048, 0.004), mats.chrome);
      blade.rotation.x = (b / 6) * Math.PI * 2;
      blade.rotation.y = 0.42;
      impeller.add(blade);
    }
    group.add(impeller);
    turboImpellers.push(impeller);
  });

  // Dual-branch exhaust headers (TubeGeometry)
  for (let i = 0; i < 6; i++) {
    const sz = 1.32 + (i - 2.5) * cylSpacing;
    const targetZ = i < 3 ? 1.18 : 1.48;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.15, 0.56, sz),
      new THREE.Vector3(-0.28, 0.58, sz),
      new THREE.Vector3(-0.30, 0.49, targetZ - 0.04),
    ]);
    const header = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 12, 0.018, 8, false),
      mats.titaniumExhaust
    );
    group.add(header);
  }

  // Radiators up front
  const radiator = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.42, 0.048),
    new THREE.MeshStandardMaterial({ color: 0x262a31, metalness: 0.78, roughness: 0.44 })
  );
  radiator.position.set(0, 0.42, 2.02);
  group.add(radiator);

  // Strut brace (CFRP precision curved brace for CS/CSL, aluminium for Comp)
  const strutBraceGroup = new THREE.Group();
  strutBraceGroup.name = 'strut_brace';
  const braceCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.62, 0.78, 1.45),
    new THREE.Vector3(-0.28, 0.86, 1.32),
    new THREE.Vector3(0.0, 0.87, 1.24),
    new THREE.Vector3(0.28, 0.86, 1.32),
    new THREE.Vector3(0.62, 0.78, 1.45),
  ]);
  const braceMesh = new THREE.Mesh(
    new THREE.TubeGeometry(braceCurve, 28, isCslOrCs ? 0.022 : 0.018, 10, false),
    isCslOrCs ? mats.carbon : mats.aluminium
  );
  strutBraceGroup.add(braceMesh);
  group.add(strutBraceGroup);

  // ZF 8-Speed M Steptronic Gearbox & Carbon Driveshaft
  const gearboxGroup = new THREE.Group();
  gearboxGroup.name = 'gearbox_zf';
  const bellHousing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.21, 0.34, 18),
    mats.engineBlock
  );
  bellHousing.rotation.x = Math.PI / 2;
  bellHousing.position.set(0, 0.34, 0.78);
  gearboxGroup.add(bellHousing);

  const gearboxBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.10, 0.14, 0.48, 16),
    mats.engineBlock
  );
  gearboxBody.rotation.x = Math.PI / 2;
  gearboxBody.position.set(0, 0.33, 0.42);
  gearboxGroup.add(gearboxBody);

  // Carbon-fibre driveshaft
  const driveshaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 1.56, 14),
    mats.carbon
  );
  driveshaft.rotation.x = Math.PI / 2;
  driveshaft.position.set(0, 0.31, -0.58);
  gearboxGroup.add(driveshaft);

  // Rear M Active Differential
  const rearDiff = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.22, 0.28),
    mats.engineBlock
  );
  rearDiff.position.set(0, 0.31, -1.42);
  gearboxGroup.add(rearDiff);

  // Optional M xDrive transfer case & front half-shaft
  if (hasXDrive) {
    const transferCase = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.16, 0.24),
      mats.aluminium
    );
    transferCase.position.set(-0.14, 0.31, 0.46);
    gearboxGroup.add(transferCase);

    const frontShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.96, 10),
      mats.aluminium
    );
    frontShaft.rotation.x = Math.PI / 2;
    frontShaft.position.set(-0.18, 0.29, 0.95);
    gearboxGroup.add(frontShaft);
  }

  // Animated Airflow Particle Streams (blue intake + orange exhaust)
  const particleSystem = new THREE.Group();
  particleSystem.name = 'airflow_particles';
  particleSystem.visible = false;

  const intakeCount = 42;
  const exhaustCount = 42;
  const intakePos = new Float32Array(intakeCount * 3);
  const exhaustPos = new Float32Array(exhaustCount * 3);
  const intakeGeom = new THREE.BufferGeometry();
  const exhaustGeom = new THREE.BufferGeometry();
  intakeGeom.setAttribute('position', new THREE.BufferAttribute(intakePos, 3));
  exhaustGeom.setAttribute('position', new THREE.BufferAttribute(exhaustPos, 3));

  const intakePts = new THREE.Points(
    intakeGeom,
    new THREE.PointsMaterial({ color: 0x38a5ff, size: 0.045, transparent: true, opacity: 0.9 })
  );
  const exhaustPts = new THREE.Points(
    exhaustGeom,
    new THREE.PointsMaterial({ color: 0xff6b2b, size: 0.048, transparent: true, opacity: 0.92 })
  );
  particleSystem.add(intakePts, exhaustPts);
  group.add(particleSystem);

  let crankAngle = 0;

  const update = (timeSec: number, rpm: number) => {
    const revPerSec = rpm / 60;
    crankAngle += revPerSec * 0.08;
    crankshaftGroup.rotation.z = crankAngle;
    camLeft.rotation.z = crankAngle * 0.5;
    camRight.rotation.z = crankAngle * 0.5;

    for (let i = 0; i < 6; i++) {
      const a = crankAngle + FIRING_PHASES[i];
      const pinX = Math.sin(a) * crankRadius;
      const pinY = Math.cos(a) * crankRadius;
      const pistonY = 0.52 + pinY;
      pistons[i].position.y = pistonY;
      conRods[i].position.y = (0.32 + pinY + pistonY) * 0.5;
      conRods[i].position.x = pinX * 0.5;
      conRods[i].rotation.z = Math.atan2(pinX, rodLength) * 0.8;
    }

    turboImpellers.forEach((imp) => {
      imp.rotation.x += 0.25 + (rpm / 7200) * 1.4;
    });

    if (particleSystem.visible) {
      const iAttr = intakeGeom.attributes.position as THREE.BufferAttribute;
      const eAttr = exhaustGeom.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < intakeCount; i++) {
        const t = ((timeSec * (0.4 + rpm / 9000) + i / intakeCount) % 1);
        iAttr.setXYZ(
          i,
          Math.sin(t * Math.PI) * 0.14 + (i % 3 - 1) * 0.03,
          0.42 + t * 0.36,
          2.02 - t * 0.85
        );
      }
      for (let i = 0; i < exhaustCount; i++) {
        const t = ((timeSec * (0.5 + rpm / 7500) + i / exhaustCount) % 1);
        eAttr.setXYZ(
          i,
          -0.28 + Math.sin(t * 4) * 0.02,
          0.48 - t * 0.18,
          1.4 - t * 2.2
        );
      }
      iAttr.needsUpdate = true;
      eAttr.needsUpdate = true;
    }
  };

  const cutawayPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0.04);
  const setCutaway = (enabled: boolean) => {
    blockCutawayMaterials.forEach((m) => {
      m.clippingPlanes = enabled ? [cutawayPlane] : [];
      m.needsUpdate = true;
    });
  };

  return {
    group,
    gearboxGroup,
    strutBraceGroup,
    blockCutawayMaterials,
    particleSystem,
    update,
    setCutaway,
  };
}
