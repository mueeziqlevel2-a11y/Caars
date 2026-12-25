import * as THREE from 'three';
import type { M4MaterialLibrary } from '../../materials/materialLibrary';
import {
  createCurvedDisplayTexture,
  type CurvedDisplayUpdater,
} from '../../materials/proceduralTextures';

export interface InteriorAssembly {
  group: THREE.Group;
  steeringWheelPivot: THREE.Group;
  displayUpdater: CurvedDisplayUpdater;
  updateAmbient: (timeSec: number) => void;
}

function createBucketSeat(mats: M4MaterialLibrary, isCsl: boolean): THREE.Group {
  const seat = new THREE.Group();

  // Carbon-fibre rear shell
  const shellBack = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.72, 0.07),
    mats.carbon
  );
  shellBack.position.set(0, 0.56, -0.14);
  shellBack.rotation.x = -0.22;
  seat.add(shellBack);

  // Merino leather cushion base
  const cushion = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.09, 0.48),
    mats.leather
  );
  cushion.position.set(0, 0.24, 0.08);
  seat.add(cushion);

  // Lateral seat bolsters
  [-0.21, 0.21].forEach((bx) => {
    const baseBolster = new THREE.Mesh(
      new THREE.BoxGeometry(0.085, 0.14, 0.46),
      mats.leather
    );
    baseBolster.position.set(bx, 0.29, 0.08);
    seat.add(baseBolster);

    const sideBolster = new THREE.Mesh(
      new THREE.BoxGeometry(0.095, 0.58, 0.15),
      mats.leather
    );
    sideBolster.position.set(bx, 0.54, -0.09);
    sideBolster.rotation.x = -0.22;
    seat.add(sideBolster);
  });

  // Backrest foam pad
  const backrest = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.58, 0.08),
    isCsl ? mats.alcantara : mats.leather
  );
  backrest.position.set(0, 0.55, -0.09);
  backrest.rotation.x = -0.22;
  seat.add(backrest);

  // Iconic M Carbon thigh centre hump
  const hump = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.095, 0.17), mats.carbon);
  hump.position.set(0, 0.28, 0.24);
  seat.add(hump);

  // Integrated headrest with illuminated M4 badge
  const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.20, 0.10), mats.leather);
  headrest.position.set(0, 0.90, -0.20);
  headrest.rotation.x = -0.14;
  seat.add(headrest);

  const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.024), mats.ambientRed);
  badge.position.set(0, 0.87, -0.146);
  badge.rotation.x = -0.14;
  seat.add(badge);

  return seat;
}

export function createInteriorAssembly(
  mats: M4MaterialLibrary,
  isCsl: boolean,
  isConvertible: boolean
): InteriorAssembly {
  const group = new THREE.Group();
  group.name = 'interior_cockpit';

  // Dashboard main swept cowl
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.28, 0.44), mats.leather);
  dash.position.set(0, 0.78, 0.76);
  group.add(dash);

  const dashCarbonTrim = new THREE.Mesh(
    new THREE.BoxGeometry(1.44, 0.042, 0.06),
    mats.carbon
  );
  dashCarbonTrim.position.set(0, 0.77, 0.54);
  group.add(dashCarbonTrim);

  // Panoramic BMW Curved Display (live CanvasTexture!)
  const displayUpdater = createCurvedDisplayTexture();
  const displayMat = new THREE.MeshBasicMaterial({
    map: displayUpdater.texture,
  });
  const displayPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 0.165),
    displayMat
  );
  displayPanel.position.set(0.16, 0.94, 0.56);
  displayPanel.rotation.y = Math.PI; // Faces driver looking toward +Z!
  group.add(displayPanel);

  // Gloss bezel frame behind display
  const bezel = new THREE.Mesh(
    new THREE.BoxGeometry(0.78, 0.185, 0.022),
    mats.glossBlack
  );
  bezel.position.set(0.16, 0.94, 0.575);
  group.add(bezel);

  // Driver-side Steering Wheel (left-hand drive: +X is left when car faces +Z)
  const steeringWheelPivot = new THREE.Group();
  steeringWheelPivot.name = 'steering_wheel';
  steeringWheelPivot.position.set(0.36, 0.80, 0.42);
  steeringWheelPivot.rotation.x = -0.32;

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.155, 0.021, 12, 32),
    mats.leather
  );
  steeringWheelPivot.add(rim);

  // Red 12 o'clock center stripe
  const stripe = new THREE.Mesh(
    new THREE.TorusGeometry(0.155, 0.022, 8, 8, 0.14),
    mats.redAccent
  );
  stripe.rotation.z = Math.PI / 2 - 0.07;
  steeringWheelPivot.add(stripe);

  // Hub & 3 spokes
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.045, 20), mats.leather);
  hub.rotation.x = Math.PI / 2;
  steeringWheelPivot.add(hub);

  const spokeAngles = [Math.PI / 2 + 0.3, Math.PI / 2 - 0.3, -Math.PI / 2];
  spokeAngles.forEach((a) => {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.11, 0.018), mats.carbon);
    sp.position.set(Math.cos(a) * 0.075, Math.sin(a) * 0.075, 0);
    sp.rotation.z = a - Math.PI / 2;
    steeringWheelPivot.add(sp);
  });

  // Iconic bright red M1 / M2 buttons
  [-0.082, 0.082].forEach((bx) => {
    const btn = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.036, 0.018), mats.redAccent);
    btn.position.set(bx, 0.055, -0.015);
    steeringWheelPivot.add(btn);
  });

  // Carbon shift paddles
  [-0.105, 0.105].forEach((px) => {
    const paddle = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.11, 0.008), mats.carbon);
    paddle.position.set(px, 0.025, 0.04);
    steeringWheelPivot.add(paddle);
  });

  group.add(steeringWheelPivot);

  // Carbon-fibre centre console + M Steptronic shifter + red Start/Stop button
  const consoleBase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 1.18), mats.leather);
  consoleBase.position.set(0, 0.44, 0.02);
  group.add(consoleBase);

  const consoleTop = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.022, 0.62), mats.carbon);
  consoleTop.position.set(0, 0.568, 0.16);
  group.add(consoleTop);

  const shifter = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.11, 0.055), mats.leather);
  shifter.position.set(0.02, 0.62, 0.18);
  shifter.rotation.x = -0.18;
  group.add(shifter);

  const startBtn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 0.014, 16),
    mats.redAccent
  );
  startBtn.position.set(-0.055, 0.58, 0.28);
  group.add(startBtn);

  // Front M Carbon bucket seats
  const driverSeat = createBucketSeat(mats, isCsl);
  driverSeat.position.set(0.38, 0.26, -0.10);
  group.add(driverSeat);

  const passengerSeat = createBucketSeat(mats, isCsl);
  passengerSeat.position.set(-0.38, 0.26, -0.10);
  group.add(passengerSeat);

  // Rear cabin: CSL gets rear-seat delete bulkhead & titanium/red half roll-cage; others get rear bench
  if (isCsl) {
    const deleteDeck = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.14, 0.72), mats.alcantara);
    deleteDeck.position.set(0, 0.42, -0.78);
    group.add(deleteDeck);

    // Lightweight half roll-cage X-brace
    const cageMat = mats.redAccent;
    const hoopCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.56, 0.42, -0.72),
      new THREE.Vector3(-0.54, 1.08, -0.70),
      new THREE.Vector3(0.0, 1.15, -0.70),
      new THREE.Vector3(0.54, 1.08, -0.70),
      new THREE.Vector3(0.56, 0.42, -0.72),
    ]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(hoopCurve, 28, 0.024, 10, false), cageMat));

    const diag1 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.52, 1.02, -0.70),
      new THREE.Vector3(0.52, 0.48, -0.72),
    ]);
    const diag2 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.52, 1.02, -0.70),
      new THREE.Vector3(-0.52, 0.48, -0.72),
    ]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(diag1, 8, 0.018, 8, false), cageMat));
    group.add(new THREE.Mesh(new THREE.TubeGeometry(diag2, 8, 0.018, 8, false), cageMat));
  } else {
    const rearBench = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.18, 0.48), mats.leather);
    rearBench.position.set(0, 0.36, -0.78);
    group.add(rearBench);
    const rearBack = new THREE.Mesh(
      new THREE.BoxGeometry(1.32, isConvertible ? 0.48 : 0.56, 0.14),
      mats.leather
    );
    rearBack.position.set(0, 0.64, -1.0);
    rearBack.rotation.x = -0.22;
    group.add(rearBack);
  }

  // Ambient M Tricolor door LED strips
  const ledStrips: THREE.MeshStandardMaterial[] = [];
  [-0.78, 0.78].forEach((dx) => {
    const blueStripMat = mats.ambientBlue.clone();
    const redStripMat = mats.ambientRed.clone();
    ledStrips.push(blueStripMat, redStripMat);

    const bStrip = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.014, 0.74), blueStripMat);
    bStrip.position.set(dx, 0.73, 0.06);
    group.add(bStrip);

    const rStrip = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.014, 0.36), redStripMat);
    rStrip.position.set(dx, 0.712, 0.24);
    group.add(rStrip);
  });

  // Pedals
  const brakePedal = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.015), mats.aluminium);
  brakePedal.position.set(0.32, 0.34, 0.88);
  brakePedal.rotation.x = -0.4;
  group.add(brakePedal);

  const throttlePedal = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.12, 0.015), mats.aluminium);
  throttlePedal.position.set(0.22, 0.32, 0.88);
  throttlePedal.rotation.x = -0.4;
  group.add(throttlePedal);

  const updateAmbient = (timeSec: number) => {
    const pulse = 1.6 + Math.sin(timeSec * 2.1) * 0.5;
    ledStrips.forEach((m) => {
      m.emissiveIntensity = pulse;
    });
  };

  return { group, steeringWheelPivot, displayUpdater, updateAmbient };
}
