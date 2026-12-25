import { useEffect, useRef, useState, type MutableRefObject } from 'react';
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
import type { MouseState } from '../../hooks/useMousePosition';

interface HeroScene3DProps {
  scrollProgressRef: MutableRefObject<number>;
  mouseRef: MutableRefObject<MouseState>;
  reducedMotion: boolean;
  onReady?: () => void;
}

export function HeroScene3D({
  scrollProgressRef,
  mouseRef,
  reducedMotion,
  onReady,
}: HeroScene3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const inView = useInViewport(mountRef, '120px');
  const isMobile = useIsMobile();
  const inViewRef = useRef(inView);
  inViewRef.current = inView;
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'fallback'>('loading');

  // On mobile, unmount WebGL when scrolled away so only 1 context ever exists in GPU RAM!
  const shouldMountGl = !isMobile || inView;

  useEffect(() => {
    if (!shouldMountGl) return;
    const container = mountRef.current;
    if (!container) return;

    setLoadState('loading');
    let renderer: THREE.WebGLRenderer;
    try {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      renderer = createStudioRenderer(w, h);
    } catch {
      setLoadState('fallback');
      onReadyRef.current?.();
      return;
    }

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const aspect = width / Math.max(1, height);
    const isPortrait = aspect < 0.85;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x090a0d);
    scene.fog = new THREE.FogExp2(0x090a0d, 0.042);

    const camera = new THREE.PerspectiveCamera(isPortrait ? 52 : 34, aspect, 0.1, 60);
    camera.position.set(isPortrait ? 5.4 : 4.5, isPortrait ? 2.0 : 1.55, isPortrait ? 6.4 : 4.9);

    container.appendChild(renderer.domElement);

    const envTex = createStudioEnvironment(renderer);
    scene.environment = envTex;

    const rig = createStudioLightRig(isSoftwareGl || isMobile);
    scene.add(rig.group);

    const floor = createReflectiveStudioFloor(20);
    scene.add(floor);

    const contactShadow = createContactShadowPlane(2.75, 5.55);
    scene.add(contactShadow);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setLoadState('fallback');
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    let realCar: RealM4Instance | null = null;
    let disposed = false;

    createRealM4Instance(CAR_VARIANTS[0], !isSoftwareGl && !isMobile)
      .then((inst) => {
        if (disposed) {
          inst.dispose();
          return;
        }
        realCar = inst;
        inst.root.rotation.y = isPortrait ? 0.52 : -0.35;
        scene.add(inst.root);
        renderer.render(scene, camera);
        setLoadState('ready');
        onReadyRef.current?.();
      })
      .catch(() => {
        if (!disposed) {
          setLoadState('fallback');
          onReadyRef.current?.();
        }
      });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const a = w / Math.max(1, h);
      camera.aspect = a;
      camera.fov = a < 0.85 ? 52 : 34;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let frameId = 0;
    let lastTime = performance.now();
    const targetLook = new THREE.Vector3(0, 0.72, 0);
    let smoothScroll = 0;
    let smoothMouseX = 0;
    let smoothMouseY = 0;

    const renderFrame = () => {
      if (disposed) return;

      if (!inViewRef.current) {
        frameId = window.setTimeout(renderFrame, 200);
        return;
      }

      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const timeSec = now * 0.001;

      const curAspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
      const portrait = curAspect < 0.85;

      smoothScroll = THREE.MathUtils.damp(smoothScroll, scrollProgressRef.current, 4.5, dt);
      smoothMouseX = THREE.MathUtils.damp(smoothMouseX, isMobile ? 0 : mouseRef.current.normX, 3.2, dt);
      smoothMouseY = THREE.MathUtils.damp(smoothMouseY, isMobile ? 0 : mouseRef.current.normY, 3.2, dt);

      if (realCar) {
        const baseAngle = (portrait ? 0.55 : -0.38) + (reducedMotion ? 0 : timeSec * (portrait ? 0.2 : 0.08));
        realCar.root.rotation.y = baseAngle + smoothScroll * 1.45;
        contactShadow.rotation.z = realCar.root.rotation.y;
        realCar.setLightsIntensity(1.9 + smoothScroll * 2.1, 1.8 + smoothScroll * 2.2);
      }

      const radius = (portrait ? 7.6 : 6.65) - smoothScroll * 1.2;
      const orbitAngle = (portrait ? 0.45 : 0.68) + smoothScroll * 1.55 + smoothMouseX * 0.14;
      const camY = (portrait ? 1.85 : 1.58) - smoothScroll * 0.2 + smoothMouseY * 0.16;

      camera.position.set(
        Math.sin(orbitAngle) * radius,
        Math.max(0.85, camY),
        Math.cos(orbitAngle) * radius
      );
      targetLook.set(0, portrait ? 0.78 : 0.88, 0);
      camera.lookAt(targetLook);

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterSoftwareDraw(renderer, renderFrame, (id) => {
          frameId = id;
        });
      } else {
        frameId = requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      envTex.dispose();
      realCar?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [isMobile, mouseRef, reducedMotion, scrollProgressRef, shouldMountGl]);

  return (
    <div ref={mountRef} className="relative w-full h-full">
      {/* Crisp photographic fallback shown while GLB streams on mobile or if WebGL context is unavailable */}
      {loadState !== 'ready' && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-[#090A0D]">
          <img
            src="/assets/aistudio/image_d619de04.png"
            alt="BMW M4 Competition Coupé"
            className="w-full h-full object-cover opacity-55"
          />
          {loadState === 'loading' && (
            <div className="absolute bottom-28 md:bottom-16 px-3.5 py-1.5 bg-black/80 border border-white/15 font-mono-tech text-[10px] tracking-[0.18em] uppercase text-white/80">
              Loading 3D M4 Model...
            </div>
          )}
        </div>
      )}
    </div>
  );
}
