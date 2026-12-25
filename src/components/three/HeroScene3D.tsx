import { useEffect, useRef, type MutableRefObject } from 'react';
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
  const inViewRef = useRef(inView);
  inViewRef.current = inView;
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x090a0d);
    scene.fog = new THREE.FogExp2(0x090a0d, 0.045);

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 60);
    camera.position.set(4.5, 1.48, 4.9);

    const renderer = createStudioRenderer(width, height);
    container.appendChild(renderer.domElement);

    const envTex = createStudioEnvironment(renderer);
    scene.environment = envTex;

    const rig = createStudioLightRig(isSoftwareGl);
    scene.add(rig.group);

    const floor = createReflectiveStudioFloor(20);
    scene.add(floor);

    const contactShadow = createContactShadowPlane(2.75, 5.55);
    scene.add(contactShadow);

    let realCar: RealM4Instance | null = null;
    let disposed = false;

    createRealM4Instance(CAR_VARIANTS[0], !isSoftwareGl)
      .then((inst) => {
        if (disposed) {
          inst.dispose();
          return;
        }
        realCar = inst;
        inst.root.rotation.y = -0.35;
        scene.add(inst.root);
        renderer.render(scene, camera);
        onReadyRef.current?.();
      })
      .catch(() => {
        onReadyRef.current?.();
      });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let frameId = 0;
    let lastTime = performance.now();
    const targetLook = new THREE.Vector3(0, 0.62, 0);
    let smoothScroll = 0;
    let smoothMouseX = 0;
    let smoothMouseY = 0;

    const renderFrame = () => {
      if (disposed) return;

      // Completely skip GPU draw when scrolled off-screen (eliminates lag!)
      if (!inViewRef.current) {
        frameId = window.setTimeout(renderFrame, 180);
        return;
      }

      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const timeSec = now * 0.001;

      smoothScroll = THREE.MathUtils.damp(smoothScroll, scrollProgressRef.current, 4.5, dt);
      smoothMouseX = THREE.MathUtils.damp(smoothMouseX, mouseRef.current.normX, 3.2, dt);
      smoothMouseY = THREE.MathUtils.damp(smoothMouseY, mouseRef.current.normY, 3.2, dt);

      if (realCar) {
        const baseAngle = -0.38 + (reducedMotion ? 0 : timeSec * 0.08);
        realCar.root.rotation.y = baseAngle + smoothScroll * 1.45;
        contactShadow.rotation.z = realCar.root.rotation.y;
        realCar.setLightsIntensity(1.9 + smoothScroll * 2.1, 1.8 + smoothScroll * 2.2);
      }

      const radius = 6.65 - smoothScroll * 1.35;
      const orbitAngle = 0.68 + smoothScroll * 1.55 + smoothMouseX * 0.14;
      const camY = 1.58 - smoothScroll * 0.22 + smoothMouseY * 0.16;

      camera.position.set(
        Math.sin(orbitAngle) * radius,
        Math.max(0.85, camY),
        Math.cos(orbitAngle) * radius
      );
      targetLook.set(0, 0.88, 0);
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
      envTex.dispose();
      realCar?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [mouseRef, reducedMotion, scrollProgressRef]);

  return <div ref={mountRef} className="w-full h-full" />;
}
