import { useEffect, useRef, useState } from 'react';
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
import { useInViewport, useIsMobile } from '../../hooks/useInViewport';

interface CarSelector3DProps {
  activeIndex: number;
  onSelectIndex: (idx: number) => void;
  onDragStateChange?: (dragging: boolean) => void;
}

export function CarSelector3D({
  activeIndex,
  onSelectIndex,
  onDragStateChange,
}: CarSelector3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const inView = useInViewport(mountRef, '150px');
  const isMobile = useIsMobile();
  const inViewRef = useRef(inView);
  inViewRef.current = inView;

  const activeIdxRef = useRef(activeIndex);
  activeIdxRef.current = activeIndex;
  const onSelectRef = useRef(onSelectIndex);
  onSelectRef.current = onSelectIndex;
  const onDragRef = useRef(onDragStateChange);
  onDragRef.current = onDragStateChange;
  const realCarRef = useRef<RealM4Instance | null>(null);

  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'fallback'>('loading');

  // Unmount on mobile when off-screen so phones keep max 1 active WebGL context
  const shouldMountGl = !isMobile || inView;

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
    if (!shouldMountGl) return;
    const container = mountRef.current;
    if (!container) return;

    setLoadState('loading');
    let renderer: THREE.WebGLRenderer;
    try {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || 420;
      renderer = createStudioRenderer(w, h);
    } catch {
      setLoadState('fallback');
      return;
    }

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || 420;
    const aspect = width / Math.max(1, height);
    const portrait = aspect < 0.9;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0c10);
    scene.fog = new THREE.FogExp2(0x0b0c10, 0.045);

    const camera = new THREE.PerspectiveCamera(portrait ? 48 : 34, aspect, 0.1, 60);
    camera.position.set(0, portrait ? 1.85 : 1.55, portrait ? 7.4 : 6.2);
    camera.lookAt(0, 0.56, 0);

    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setLoadState('fallback');
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const envTex = createStudioEnvironment(renderer);
    scene.environment = envTex;

    const rig = createStudioLightRig(isSoftwareGl || isMobile);
    scene.add(rig.group);

    const floor = createReflectiveStudioFloor(18);
    scene.add(floor);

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
    createRealM4Instance(CAR_VARIANTS[activeIdxRef.current], !isSoftwareGl && !isMobile)
      .then((inst) => {
        if (disposed) {
          inst.dispose();
          return;
        }
        const curV = CAR_VARIANTS[activeIdxRef.current];
        inst.applyPaint(curV.defaultPaint);
        inst.applyWheel(curV.defaultWheel);
        inst.applyCaliper(curV.defaultCaliper);
        inst.applyDrlColor(curV.drlColor);
        realCarRef.current = inst;
        inst.root.rotation.y = 0.55;
        scene.add(inst.root);
        setLoadState('ready');
      })
      .catch(() => {
        if (!disposed) setLoadState('fallback');
      });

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
      targetRot += dx * 0.011;
      spinVel = dx * 0.011;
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

      const totalDx = e.clientX - startX;
      if (Math.abs(totalDx) > 130) {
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
      const h = container.clientHeight || 420;
      const a = w / Math.max(1, h);
      camera.aspect = a;
      camera.fov = a < 0.9 ? 48 : 34;
      camera.position.z = a < 0.9 ? 7.4 : 6.2;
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
        frameId = window.setTimeout(tick, 200);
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
          targetRot += dt * 0.24;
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
      el.removeEventListener('webglcontextlost', onContextLost);
      envTex.dispose();
      realCarRef.current?.dispose();
      realCarRef.current = null;
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [isMobile, shouldMountGl]);

  return (
    <div ref={mountRef} className="relative w-full h-full touch-pan-y select-none cursor-grab active:cursor-grabbing">
      {loadState !== 'ready' && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#0B0C10]">
          <img
            src="/assets/aistudio/image_d619de04.png"
            alt={CAR_VARIANTS[activeIndex].name}
            className="w-full h-full object-contain opacity-65"
          />
        </div>
      )}
    </div>
  );
}
