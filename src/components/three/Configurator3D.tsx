import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  PAINT_OPTIONS,
  type CaliperId,
  type CarVariantConfig,
  type PaintId,
  type WheelId,
} from '../../data/cars';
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

interface Configurator3DProps {
  baseVariant: CarVariantConfig;
  paintId: PaintId;
  wheelId: WheelId;
  caliperId: CaliperId;
  viewMode: 'exterior' | 'interior';
}

export function Configurator3D({
  baseVariant,
  paintId,
  wheelId,
  caliperId,
  viewMode,
}: Configurator3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const inView = useInViewport(mountRef, '150px');
  const inViewRef = useRef(inView);
  inViewRef.current = inView;

  const carRef = useRef<RealM4Instance | null>(null);
  const targetColorRef = useRef(new THREE.Color('#0B5A3F'));
  const camGoalRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null);

  useEffect(() => {
    const p = PAINT_OPTIONS.find((x) => x.id === paintId) ?? PAINT_OPTIONS[0];
    targetColorRef.current.set(p.hex);
    if (carRef.current) {
      carRef.current.paintMaterials.forEach((m) => {
        m.metalness = p.metalness;
        m.roughness = p.roughness;
        m.clearcoat = p.clearcoat;
        m.clearcoatRoughness = p.clearcoatRoughness;
        m.envMapIntensity = p.frozen ? 0.85 : 1.25;
      });
    }
  }, [paintId]);

  useEffect(() => {
    carRef.current?.applyWheel(wheelId);
  }, [wheelId]);

  useEffect(() => {
    carRef.current?.applyCaliper(caliperId);
  }, [caliperId]);

  useEffect(() => {
    if (viewMode === 'interior') {
      camGoalRef.current = {
        pos: new THREE.Vector3(0.36, 0.96, -0.05),
        target: new THREE.Vector3(0.24, 0.86, 1.1),
      };
    } else {
      camGoalRef.current = {
        pos: new THREE.Vector3(4.5, 1.5, 4.7),
        target: new THREE.Vector3(0, 0.62, 0),
      };
    }
  }, [viewMode]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || 960;
    const height = container.clientHeight || 540;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0c0d10);
    scene.fog = new THREE.FogExp2(0x0c0d10, 0.044);

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.08, 60);
    camera.position.set(4.5, 1.5, 4.7);

    const renderer = createStudioRenderer(width, height);
    container.appendChild(renderer.domElement);

    const envTex = createStudioEnvironment(renderer);
    scene.environment = envTex;

    const rig = createStudioLightRig(isSoftwareGl);
    scene.add(rig.group);

    const floor = createReflectiveStudioFloor(18);
    scene.add(floor);

    const contactShadow = createContactShadowPlane(2.7, 5.4);
    scene.add(contactShadow);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 0.4;
    controls.maxDistance = 10.5;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.target.set(0, 0.62, 0);
    controls.addEventListener('start', () => {
      camGoalRef.current = null;
    });

    let disposed = false;
    createRealM4Instance(baseVariant, !isSoftwareGl).then((inst) => {
      if (disposed) {
        inst.dispose();
        return;
      }
      inst.applyPaint(paintId);
      inst.applyWheel(wheelId);
      inst.applyCaliper(caliperId);
      carRef.current = inst;
      scene.add(inst.root);
    });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 960;
      const h = container.clientHeight || 540;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let frameId = 0;
    let lastTime = performance.now();

    const tick = () => {
      if (disposed) return;

      if (!inViewRef.current) {
        frameId = window.setTimeout(tick, 180);
        return;
      }

      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (carRef.current) {
        carRef.current.paintMaterials.forEach((m) => {
          m.color.lerp(targetColorRef.current, Math.min(1, dt * 6.5));
        });
      }

      if (camGoalRef.current) {
        camera.position.lerp(camGoalRef.current.pos, Math.min(1, dt * 4.5));
        controls.target.lerp(camGoalRef.current.target, Math.min(1, dt * 4.5));
        if (camera.position.distanceTo(camGoalRef.current.pos) < 0.04) {
          camGoalRef.current = null;
        }
      }
      controls.update();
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
      window.removeEventListener('resize', onResize);
      controls.dispose();
      envTex.dispose();
      carRef.current?.dispose();
      carRef.current = null;
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseVariant]);

  return <div ref={mountRef} className="w-full h-full" />;
}
