import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { CAR_VARIANTS } from '../../data/cars';
import { createRealM4Instance, type RealM4Instance } from '../../three/realM4Loader';
import {
  afterSoftwareDraw,
  createContactShadowPlane,
  createReflectiveStudioFloor,
  createStudioEnvironment,
  createStudioLightRig,
  createStudioRenderer,
  detectSoftwareGl,
} from '../../three/webglUtils';
import { useInViewport } from '../../hooks/useInViewport';

interface CarSelector3DProps {
  activeIndex: number;
  onSelectIndex: (idx: number) => void;
  onDragStateChange?: (dragging: boolean) => void;
}

/**
 * Ultra-smooth 60fps real BMW M4 turntable carousel.
 * Uses 1 shared real GLB model with instant live paint/wheel/caliper/DRL morphing
 * and pointer drag + flick inertia + snap so switching variants has zero lag.
 */
export function CarSelector3D({
  activeIndex,
  onSelectIndex,
  onDragStateChange,
}: CarSelector3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const inView = useInViewport(mountRef, '150px');
  const inViewRef = useRef(inView);
  inViewRef.current = inView;

  const activeIdxRef = useRef(activeIndex);
  activeIdxRef.current = activeIndex;
  const onSelectRef = useRef(onSelectIndex);
  onSelectRef.current = onSelectIndex;
  const onDragRef = useRef(onDragStateChange);
  onDragRef.current = onDragStateChange;
  const realCarRef = useRef<RealM4Instance | null>(null);

  // Instantly swap paint / wheel / caliper / DRL when switching between the 5 M4 variants
  useEffect(() => {
    const car = realCarRef.current;
    const v = CAR_VARIANTS[activeIndex];
    if (!car || !v) return;
    car.applyPaint(v.defaultPaint);
    car.applyWheel(v.defaultWheel);
    car.applyCaliper(v.defaultCaliper);
    car.applyDrlColor(v.drlColor);
  }, [activeIndex]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || 500;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0c10);
    scene.fog = new THREE.FogExp2(0x0b0c10, 0.048);

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 60);
    camera.position.set(0, 1.55, 6.2);
    camera.lookAt(0, 0.58, 0);

    const renderer = createStudioRenderer(width, height);
    container.appendChild(renderer.domElement);

    const envTex = createStudioEnvironment(renderer);
    scene.environment = envTex;

    const rig = createStudioLightRig(isSoftwareGl);
    scene.add(rig.group);

    const floor = createReflectiveStudioFloor(18);
    scene.add(floor);

    // Sleek raised circular turntable plinth
    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(3.05, 3.22, 0.08, 64),
      new THREE.MeshStandardMaterial({ color: 0x13161d, metalness: 0.65, roughness: 0.28 })
    );
    plinth.position.y = -0.04;
    plinth.receiveShadow = true;
    scene.add(plinth);

    const rimLine = new THREE.Mesh(
      new THREE.TorusGeometry(3.05, 0.014, 8, 72),
      new THREE.MeshBasicMaterial({ color: 0x1c69d4 })
    );
    rimLine.rotation.x = Math.PI / 2;
    rimLine.position.y = 0.008;
    scene.add(rimLine);

    const contactShadow = createContactShadowPlane(2.7, 5.4);
    scene.add(contactShadow);

    let disposed = false;
    createRealM4Instance(CAR_VARIANTS[activeIdxRef.current], !isSoftwareGl).then((inst) => {
      if (disposed) {
        inst.dispose();
        return;
      }
      realCarRef.current = inst;
      inst.root.rotation.y = 0.55;
      scene.add(inst.root);
    });

    // Pointer Drag controls (spin car freely + flick swipe to switch model)
    let dragging = false;
    let startX = 0;
    let lastX = 0;
    let targetRot = 0.55;
    let currentRot = 0.55;
    let spinVel = 0;

    const el = renderer.domElement;
    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      startX = e.clientX;
      lastX = e.clientX;
      spinVel = 0;
      el.setPointerCapture(e.pointerId);
      onDragRef.current?.(true);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      targetRot += dx * 0.009;
      spinVel = dx * 0.009;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      try {
        el.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      onDragRef.current?.(false);

      // Strong horizontal swipe also steps carousel variant
      const totalDx = e.clientX - startX;
      if (Math.abs(totalDx) > 190) {
        const dir = totalDx < 0 ? 1 : -1;
        const n = CAR_VARIANTS.length;
        onSelectRef.current((activeIdxRef.current + dir + n) % n);
      }
    };

    el.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || 500;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let frameId = 0;
    let lastTime = performance.now();
    const bgColor = new THREE.Color(0x0b0c10);
    const targetBg = new THREE.Color();

    const tick = () => {
      if (disposed) return;

      if (!inViewRef.current) {
        frameId = window.setTimeout(tick, 180);
        return;
      }

      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (!dragging) {
        if (Math.abs(spinVel) > 0.0004) {
          targetRot += spinVel;
          spinVel *= 0.92;
        } else {
          targetRot += dt * 0.22; // gentle showroom turntable glide
        }
      }

      currentRot = THREE.MathUtils.damp(currentRot, targetRot, 9.0, dt);

      const activeVariant = CAR_VARIANTS[activeIdxRef.current];
      targetBg.set(activeVariant.tintHex).lerp(new THREE.Color(0x08090c), 0.72);
      bgColor.lerp(targetBg, Math.min(1, dt * 5));
      scene.background = bgColor;
      if (scene.fog) scene.fog.color.copy(bgColor);
      rig.accentLight.color.set(activeVariant.drlColor === '#FFD629' ? 0xffc83b : 0x1c69d4);

      if (realCarRef.current) {
        realCarRef.current.root.rotation.y = currentRot;
        contactShadow.rotation.z = currentRot;
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterSoftwareDraw(renderer, tick, (id) => {
          frameId = id;
        });
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      el.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      envTex.dispose();
      realCarRef.current?.dispose();
      realCarRef.current = null;
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={mountRef} className="w-full h-full touch-pan-y select-none cursor-grab active:cursor-grabbing" />;
}
