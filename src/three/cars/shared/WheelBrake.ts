import * as THREE from 'three';
import type { CaliperOption, WheelOption } from '../../../data/cars';
import { createTyreSidewallTexture } from '../../materials/proceduralTextures';

export interface WheelAssemblyResult {
  group: THREE.Group;
  wheelSpinGroup: THREE.Group;
  spokeMaterial: THREE.MeshStandardMaterial;
  caliperMaterial: THREE.MeshPhysicalMaterial;
  discMaterial: THREE.MeshStandardMaterial;
  setWheelOption: (opt: WheelOption) => void;
  setCaliperOption: (opt: CaliperOption) => void;
}

export function createWheelAssembly(options: {
  radius: number;
  width: number;
  wheelOpt: WheelOption;
  caliperOpt: CaliperOption;
  tyreLabel: string;
  isLeft: boolean;
  isFront: boolean;
}): WheelAssemblyResult {
  const { radius, width, wheelOpt, caliperOpt, tyreLabel, isLeft, isFront } = options;
  const group = new THREE.Group();
  group.name = isFront
    ? isLeft ? 'wheel_fl' : 'wheel_fr'
    : isLeft ? 'wheel_rl' : 'wheel_rr';

  const sideSign = isLeft ? 1 : -1;
  const rimRadius = radius * 0.72;
  const innerRim = rimRadius * 0.88;

  const spokeMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color(wheelOpt.spokeColor),
    metalness: 0.9,
    roughness: 0.22,
  });

  const barrelMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(wheelOpt.accentColor),
    metalness: 0.85,
    roughness: 0.3,
  });

  const tyreTex = createTyreSidewallTexture(tyreLabel);
  const tyreMat = new THREE.MeshStandardMaterial({
    color: 0x15171a,
    roughness: 0.88,
    metalness: 0.04,
  });
  const sidewallMat = new THREE.MeshStandardMaterial({
    map: tyreTex,
    roughness: 0.82,
    metalness: 0.05,
  });

  const discMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color(caliperOpt.discColor),
    metalness: 0.92,
    roughness: 0.34,
  });

  const caliperMaterial = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(caliperOpt.hex),
    metalness: 0.45,
    roughness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });

  const wheelSpinGroup = new THREE.Group();
  group.add(wheelSpinGroup);

  // 1. Tyre cross-section via LatheGeometry (aligned around X axis)
  const hw = width / 2;
  const tyreProfile: THREE.Vector2[] = [
    new THREE.Vector2(rimRadius - 0.004, -hw * 0.92),
    new THREE.Vector2(rimRadius + 0.02, -hw),
    new THREE.Vector2(radius - 0.014, -hw * 0.98),
    new THREE.Vector2(radius, -hw * 0.84),
    new THREE.Vector2(radius + 0.003, 0),
    new THREE.Vector2(radius, hw * 0.84),
    new THREE.Vector2(radius - 0.014, hw * 0.98),
    new THREE.Vector2(rimRadius + 0.02, hw),
    new THREE.Vector2(rimRadius - 0.004, hw * 0.92),
  ];
  const tyreGeom = new THREE.LatheGeometry(tyreProfile, 40);
  tyreGeom.rotateZ(Math.PI / 2);
  const tyreMesh = new THREE.Mesh(tyreGeom, tyreMat);
  tyreMesh.castShadow = true;
  tyreMesh.receiveShadow = true;
  wheelSpinGroup.add(tyreMesh);

  // Raised sidewall lettering ring on outer face
  const sidewallRing = new THREE.Mesh(
    new THREE.RingGeometry(rimRadius + 0.004, radius - 0.016, 40),
    sidewallMat
  );
  sidewallRing.rotation.y = sideSign > 0 ? Math.PI / 2 : -Math.PI / 2;
  sidewallRing.position.x = sideSign * (hw + 0.001);
  wheelSpinGroup.add(sidewallRing);

  // 2. Forged rim barrel via LatheGeometry
  const barrelProfile: THREE.Vector2[] = [
    new THREE.Vector2(innerRim, -hw * 0.88),
    new THREE.Vector2(rimRadius, -hw * 0.88),
    new THREE.Vector2(rimRadius + 0.006, -hw * 0.82),
    new THREE.Vector2(innerRim + 0.018, -hw * 0.72),
    new THREE.Vector2(innerRim + 0.018, hw * 0.72),
    new THREE.Vector2(rimRadius + 0.006, hw * 0.82),
    new THREE.Vector2(rimRadius, hw * 0.88),
    new THREE.Vector2(innerRim, hw * 0.88),
  ];
  const barrelGeom = new THREE.LatheGeometry(barrelProfile, 36);
  barrelGeom.rotateZ(Math.PI / 2);
  const barrelMesh = new THREE.Mesh(barrelGeom, barrelMat);
  barrelMesh.castShadow = true;
  wheelSpinGroup.add(barrelMesh);

  // Machined outer lip highlight ring
  const lipRing = new THREE.Mesh(
    new THREE.TorusGeometry(rimRadius - 0.002, 0.008, 10, 40),
    spokeMaterial
  );
  lipRing.rotation.y = Math.PI / 2;
  lipRing.position.x = sideSign * (hw * 0.78);
  wheelSpinGroup.add(lipRing);

  // 3. Forged Y-spoke face (5 split Y-spokes = 10 arms, concave toward center)
  const spokeGroup = new THREE.Group();
  spokeGroup.position.x = sideSign * (hw * 0.62);
  const spokeCount = 5;
  for (let i = 0; i < spokeCount; i++) {
    const baseAngle = (i / spokeCount) * Math.PI * 2;
    [-0.14, 0.14].forEach((offsetAngle) => {
      const spokeLen = rimRadius - 0.068;
      const shape = new THREE.Shape();
      shape.moveTo(-0.011, 0);
      shape.lineTo(0.011, 0);
      shape.lineTo(0.007, spokeLen);
      shape.lineTo(-0.007, spokeLen);
      shape.closePath();

      const extrude = new THREE.ExtrudeGeometry(shape, {
        depth: 0.016,
        bevelEnabled: true,
        bevelThickness: 0.003,
        bevelSize: 0.002,
        bevelSegments: 2,
      });
      extrude.rotateY(Math.PI / 2);

      const arm = new THREE.Mesh(extrude, spokeMaterial);
      arm.position.y = 0;
      const pivot = new THREE.Group();
      pivot.rotation.x = baseAngle + offsetAngle;
      arm.position.set(-sideSign * 0.008, 0.045, 0);
      arm.rotation.z = sideSign * -0.14; // subtle motorsport concavity
      pivot.add(arm);
      spokeGroup.add(pivot);
    });

    // Cross-brace sub-spoke for authentic 826M/827M look
    const braceGeom = new THREE.BoxGeometry(0.012, rimRadius * 0.38, 0.012);
    const brace = new THREE.Mesh(braceGeom, spokeMaterial);
    const bPivot = new THREE.Group();
    bPivot.rotation.x = baseAngle + Math.PI / spokeCount;
    brace.position.set(-sideSign * 0.008, rimRadius * 0.62, 0);
    brace.rotation.z = sideSign * -0.09;
    bPivot.add(brace);
    spokeGroup.add(bPivot);
  }
  wheelSpinGroup.add(spokeGroup);

  // Center hub & BMW Roundel badge cap
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.064, 0.068, 0.04, 24),
    barrelMat
  );
  hub.rotation.z = Math.PI / 2;
  hub.position.x = sideSign * (hw * 0.56);
  wheelSpinGroup.add(hub);

  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.028, 0.012, 24),
    new THREE.MeshStandardMaterial({ color: 0x1c69d4, metalness: 0.6, roughness: 0.25 })
  );
  cap.rotation.z = Math.PI / 2;
  cap.position.x = sideSign * (hw * 0.61);
  wheelSpinGroup.add(cap);

  // 5 Lug bolts via InstancedMesh
  const boltGeom = new THREE.CylinderGeometry(0.007, 0.007, 0.022, 6);
  boltGeom.rotateZ(Math.PI / 2);
  const boltMesh = new THREE.InstancedMesh(
    boltGeom,
    new THREE.MeshStandardMaterial({ color: 0xc8cfd8, metalness: 0.95, roughness: 0.18 }),
    5
  );
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    dummy.position.set(
      sideSign * (hw * 0.59),
      Math.cos(a) * 0.044,
      Math.sin(a) * 0.044
    );
    dummy.updateMatrix();
    boltMesh.setMatrixAt(i, dummy.matrix);
  }
  boltMesh.computeBoundingSphere();
  wheelSpinGroup.add(boltMesh);

  // 4. Cross-drilled brake disc (rotor)
  const discRadius = isFront ? rimRadius * 0.8 : rimRadius * 0.72;
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(discRadius, discRadius, 0.024, 36),
    discMaterial
  );
  disc.rotation.z = Math.PI / 2;
  disc.position.x = sideSign * (hw * 0.24);
  wheelSpinGroup.add(disc);

  // Instanced drilled cooling holes
  const holeCount = 36;
  const holeGeom = new THREE.CylinderGeometry(0.0045, 0.0045, 0.028, 6);
  holeGeom.rotateZ(Math.PI / 2);
  const holeMat = new THREE.MeshBasicMaterial({ color: 0x0c0d10 });
  const holes = new THREE.InstancedMesh(holeGeom, holeMat, holeCount);
  for (let i = 0; i < holeCount; i++) {
    const ring = i % 3;
    const angle = (Math.floor(i / 3) / 12) * Math.PI * 2 + ring * 0.14;
    const r = discRadius * (0.58 + ring * 0.15);
    dummy.position.set(sideSign * (hw * 0.24), Math.cos(angle) * r, Math.sin(angle) * r);
    dummy.updateMatrix();
    holes.setMatrixAt(i, dummy.matrix);
  }
  holes.computeBoundingSphere();
  wheelSpinGroup.add(holes);

  // 5. Stationary 6-piston M fixed brake caliper
  const caliperShape = new THREE.Shape();
  caliperShape.absarc(0, 0, discRadius + 0.022, -0.58, 0.58, false);
  caliperShape.absarc(0, 0, discRadius - 0.048, 0.58, -0.58, true);
  caliperShape.closePath();

  const caliperGeom = new THREE.ExtrudeGeometry(caliperShape, {
    depth: 0.068,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  caliperGeom.center();
  caliperGeom.rotateY(Math.PI / 2);
  const caliper = new THREE.Mesh(caliperGeom, caliperMaterial);
  // Front caliper sits rearward of axle; rear caliper sits forward
  caliper.position.set(
    sideSign * (hw * 0.25),
    0.04,
    isFront ? -discRadius * 0.68 : discRadius * 0.66
  );
  if (!isFront) {
    caliper.rotation.x = Math.PI;
  }
  group.add(caliper);

  return {
    group,
    wheelSpinGroup,
    spokeMaterial,
    caliperMaterial,
    discMaterial,
    setWheelOption: (opt: WheelOption) => {
      spokeMaterial.color.set(opt.spokeColor);
      barrelMat.color.set(opt.accentColor);
    },
    setCaliperOption: (opt: CaliperOption) => {
      caliperMaterial.color.set(opt.hex);
      discMaterial.color.set(opt.discColor);
    },
  };
}
