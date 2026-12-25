import { useEffect, useImperativeHandle, useRef, useState, forwardRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  CAR_VARIANTS,
  HOTSPOTS,
  PARTS_CATALOG,
  type AnatomyMode,
  type CarVariantConfig,
} from '../../data/cars';
import { createRealM4Instance, type RealM4Instance } from '../../three/realM4Loader';
import { createS58Engine, type S58EngineRig } from '../../three/cars/shared/S58Engine';
import { createM4MaterialLibrary } from '../../three/materials/materialLibrary';
import { PAINT_OPTIONS } from '../../data/cars';
import { createXRayMaterial } from '../../three/materials/XRayMaterial';
import {
  afterSoftwareDraw,
  createContactShadowPlane,
  createStudioEnvironment,
  createStudioLightRig,
  createStudioRenderer,
  detectSoftwareGl,
} from '../../three/webglUtils';
import { useInViewport, useIsMobile } from '../../hooks/useInViewport';

export interface ProjectedHotspot {
  id: string;
  label: string;
  subtitle: string;
  description: string;
  x: number;
  y: number;
  visible: boolean;
}

export interface ProjectedPartLabel {
  id: string;
  name: string;
  category: string;
  x: number;
  y: number;
  visible: boolean;
}

export interface AnatomyViewerHandle {
  captureScreenshot: () => void;
  focusPart: (partId: string) => void;
  resetCamera: () => void;
}

interface AnatomyViewer3DProps {
  carConfig: CarVariantConfig;
  mode: AnatomyMode;
  explodeAmount: number;
  rpm: number;
  engineCutaway: boolean;
  cutawayAxis: 'z' | 'y';
  cutawayPos: number;
  photoMode: boolean;
  isolatedPartId: string | null;
  hoveredPartId: string | null;
  onSelectPart: (partId: string | null) => void;
  onHoverPart: (partId: string | null) => void;
  onHotspotsUpdate: (items: ProjectedHotspot[]) => void;
  onPartLabelsUpdate: (items: ProjectedPartLabel[]) => void;
}

export const AnatomyViewer3D = forwardRef<AnatomyViewerHandle, AnatomyViewer3DProps>(
  function AnatomyViewer3D(
    {
      carConfig,
      mode,
      explodeAmount,
      rpm,
      engineCutaway,
      cutawayAxis,
      cutawayPos,
      photoMode,
      isolatedPartId,
      hoveredPartId,
      onSelectPart,
      onHoverPart,
      onHotspotsUpdate,
      onPartLabelsUpdate,
    },
    ref
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const inView = useInViewport(mountRef, '150px');
    const isMobile = useIsMobile();
    const inViewRef = useRef(inView);
    inViewRef.current = inView;

    const [loadState, setLoadState] = useState<'loading' | 'ready' | 'fallback'>('loading');
    const shouldMountGl = !isMobile || inView;

    const carConfigRef = useRef(carConfig);
    carConfigRef.current = carConfig;

    const stateRef = useRef({
      mode,
      explodeAmount,
      rpm,
      engineCutaway,
      cutawayAxis,
      cutawayPos,
      photoMode,
      isolatedPartId,
      hoveredPartId,
    });
    stateRef.current = {
      mode,
      explodeAmount,
      rpm,
      engineCutaway,
      cutawayAxis,
      cutawayPos,
      photoMode,
      isolatedPartId,
      hoveredPartId,
    };

    const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
    const sceneRef = useRef<THREE.Scene | null>(null);
    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
    const controlsRef = useRef<OrbitControls | null>(null);
    const camGoalRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null);
    const realCarRef = useRef<RealM4Instance | null>(null);

    const onSelectPartRef = useRef(onSelectPart);
    onSelectPartRef.current = onSelectPart;
    const onHoverPartRef = useRef(onHoverPart);
    onHoverPartRef.current = onHoverPart;
    const onHotspotsRef = useRef(onHotspotsUpdate);
    onHotspotsRef.current = onHotspotsUpdate;
    const onPartLabelsRef = useRef(onPartLabelsUpdate);
    onPartLabelsRef.current = onPartLabelsUpdate;

    // Live swap paint/wheels/calipers/DRLs on the real GLB when carConfig changes
    useEffect(() => {
      const car = realCarRef.current;
      if (!car) return;
      car.applyPaint(carConfig.defaultPaint);
      car.applyWheel(carConfig.defaultWheel);
      car.applyCaliper(carConfig.defaultCaliper);
      car.applyDrlColor(carConfig.drlColor);
    }, [carConfig]);

    useImperativeHandle(ref, () => ({
      captureScreenshot: () => {
        const renderer = rendererRef.current;
        const scene = sceneRef.current;
        const camera = cameraRef.current;
        if (!renderer || !scene || !camera) return;
        renderer.render(scene, camera);
        const url = renderer.domElement.toDataURL('image/png');
        const link = document.createElement('a');
        link.href = url;
        link.download = `bmw-${carConfig.id}-${mode}.png`;
        link.click();
      },
      focusPart: (partId: string) => {
        const spec = PARTS_CATALOG.find((p) => p.id === partId);
        if (!spec) return;
        const target = new THREE.Vector3(0, 0.62, 0);
        const offset = new THREE.Vector3(...spec.focusOffset).multiplyScalar(0.85);
        camGoalRef.current = { pos: target.clone().add(offset), target };
      },
      resetCamera: () => {
        const container = mountRef.current;
        const portrait = container ? container.clientWidth / Math.max(1, container.clientHeight) < 0.85 : isMobile;
        const scale = portrait ? 1.32 : 1;
        camGoalRef.current = {
          pos: new THREE.Vector3(4.5 * scale, 1.65 * (portrait ? 1.15 : 1), 4.4 * scale),
          target: new THREE.Vector3(0, 0.6, 0),
        };
      },
    }));

    useEffect(() => {
      const container = mountRef.current;
      const portrait = container ? container.clientWidth / Math.max(1, container.clientHeight) < 0.85 : isMobile;
      const scale = portrait ? 1.3 : 1;
      if (mode === 'exterior') {
        camGoalRef.current = { pos: new THREE.Vector3(4.5 * scale, 1.55 * (portrait ? 1.12 : 1), 4.6 * scale), target: new THREE.Vector3(0, 0.6, 0) };
      } else if (mode === 'xray') {
        camGoalRef.current = { pos: new THREE.Vector3(4.8 * scale, 1.85 * (portrait ? 1.12 : 1), 3.8 * scale), target: new THREE.Vector3(0, 0.6, 0) };
      } else if (mode === 'exploded') {
        camGoalRef.current = { pos: new THREE.Vector3(5.6 * scale, 2.35 * (portrait ? 1.1 : 1), 5.2 * scale), target: new THREE.Vector3(0, 0.72, 0) };
      } else if (mode === 'engine') {
        camGoalRef.current = { pos: new THREE.Vector3(1.55 * scale, 1.38 * scale, 2.15 * scale), target: new THREE.Vector3(0, 0.56, 1.3) };
      } else if (mode === 'interior') {
        camGoalRef.current = { pos: new THREE.Vector3(0.36, 0.96, -0.05), target: new THREE.Vector3(0.24, 0.85, 1.1) };
      } else if (mode === 'cutaway') {
        camGoalRef.current = { pos: new THREE.Vector3(4.8 * scale, 1.75 * (portrait ? 1.12 : 1), 2.3 * scale), target: new THREE.Vector3(0, 0.58, 0) };
      }
    }, [mode, isMobile]);

    useEffect(() => {
      if (!shouldMountGl) return;
      const container = mountRef.current;
      if (!container) return;

      setLoadState('loading');
      const isSoftwareGl = detectSoftwareGl();
      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;
      const aspect = width / Math.max(1, height);
      const portrait = aspect < 0.85;

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = createStudioRenderer(width, height, { preserveDrawingBuffer: !isMobile });
      } catch {
        setLoadState('fallback');
        return;
      }
      rendererRef.current = renderer;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x070b12);
      sceneRef.current = scene;

      const camera = new THREE.PerspectiveCamera(portrait ? 52 : 36, aspect, 0.08, 70);
      const scale = portrait ? 1.3 : 1;
      camera.position.set(4.5 * scale, 1.6 * (portrait ? 1.12 : 1), 4.6 * scale);
      cameraRef.current = camera;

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

      const gridHelper = new THREE.GridHelper(18, 36, 0x1c69d4, 0x16243a);
      gridHelper.position.y = 0.002;
      scene.add(gridHelper);

      const floor = new THREE.Mesh(
        new THREE.CircleGeometry(14, 48),
        new THREE.MeshStandardMaterial({ color: 0x070b12, roughness: 0.36, metalness: 0.4 })
      );
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = !isSoftwareGl && !isMobile;
      scene.add(floor);

      const contactShadow = createContactShadowPlane(2.7, 5.4);
      scene.add(contactShadow);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.07;
      controls.minDistance = 0.35;
      controls.maxDistance = 14;
      controls.maxPolarAngle = Math.PI * 0.49;
      controls.target.set(0, 0.6, 0);
      controls.addEventListener('start', () => {
        camGoalRef.current = null;
      });
      controlsRef.current = controls;

      // Dedicated standalone animated S58 engine shown in ENGINE mode
      const engMats = createM4MaterialLibrary(PAINT_OPTIONS[0], '#FFFFFF');
      const engineRig: S58EngineRig = createS58Engine(engMats, true, true);
      const engineContainer = new THREE.Group();
      engineContainer.add(engineRig.group);
      engineContainer.add(engineRig.gearboxGroup);
      engineContainer.visible = false;
      scene.add(engineContainer);

      const xrayMat = createXRayMaterial('#2888FF');
      const xraySolidRed = new THREE.MeshStandardMaterial({ color: 0xe22718, emissive: 0xe22718, emissiveIntensity: 0.38, metalness: 0.5, roughness: 0.3 });
      const xraySolidGold = new THREE.MeshStandardMaterial({ color: 0xf2c94c, emissive: 0xf2c94c, emissiveIntensity: 0.35, metalness: 0.5, roughness: 0.3 });
      const xraySolidBlue = new THREE.MeshStandardMaterial({ color: 0x1c69d4, emissive: 0x1c69d4, emissiveIntensity: 0.35, metalness: 0.5, roughness: 0.3 });
      const xraySolidPurple = new THREE.MeshStandardMaterial({ color: 0x9b51e0, emissive: 0x9b51e0, emissiveIntensity: 0.35, metalness: 0.5, roughness: 0.3 });
      const dimGhostMat = new THREE.MeshStandardMaterial({ color: 0x222834, transparent: true, opacity: 0.14, depthWrite: false });
      const globalClipPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 2.5);

      let disposed = false;
      createRealM4Instance(CAR_VARIANTS[0], !isSoftwareGl && !isMobile)
        .then((inst) => {
          if (disposed) {
            inst.dispose();
            return;
          }
          const cfg = carConfigRef.current;
          inst.applyPaint(cfg.defaultPaint);
          inst.applyWheel(cfg.defaultWheel);
          inst.applyCaliper(cfg.defaultCaliper);
          inst.applyDrlColor(cfg.drlColor);
          realCarRef.current = inst;
          scene.add(inst.root);
          setLoadState('ready');
        })
        .catch(() => {
          if (!disposed) setLoadState('fallback');
        });

      // Click/Hover raycasting on real GLB meshes in Exploded mode
      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      const onClick = (e: PointerEvent) => {
        if (stateRef.current.mode !== 'exploded' || !realCarRef.current) return;
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(realCarRef.current.root.children, true);
        if (hits.length > 0) {
          const id = hits[0].object.userData?.partId as string | undefined;
          if (id) onSelectPartRef.current(stateRef.current.isolatedPartId === id ? null : id);
        }
      };
      renderer.domElement.addEventListener('click', onClick);

      const onResize = () => {
        if (!container) return;
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        const a = w / Math.max(1, h);
        camera.aspect = a;
        camera.fov = a < 0.85 ? 52 : 36;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener('resize', onResize);

      let frameId = 0;
      let lastTime = performance.now();
      let lastAppliedMode: AnatomyMode | null = null;
      let lastIsolated: string | null = null;
      let curExplode = 0;
      let lastProjection = 0;
      const tmpVec = new THREE.Vector3();

      const applyMode = (curMode: AnatomyMode, isolated: string | null) => {
        const car = realCarRef.current;
        const showEngineHero = curMode === 'engine';
        engineContainer.visible = showEngineHero;
        engineRig.particleSystem.visible = showEngineHero;
        if (car) car.root.visible = !showEngineHero;
        contactShadow.visible = !showEngineHero;

        if (!car) return;
        car.parts.forEach((part) => {
          if (curMode === 'xray') {
            if (part.role === 'body' || part.role === 'glass' || part.role === 'trim') {
              part.mesh.material = xrayMat;
            } else if (part.role === 'engine') {
              part.mesh.material = xraySolidRed;
            } else if (part.role === 'caliper' || part.role === 'wheels') {
              part.mesh.material = xraySolidGold;
            } else if (part.role === 'interior') {
              part.mesh.material = xraySolidPurple;
            } else {
              part.mesh.material = xraySolidBlue;
            }
          } else if (curMode === 'exploded' && isolated) {
            part.mesh.material = part.partId === isolated ? part.origMaterial : dimGhostMat;
          } else {
            part.mesh.material = part.origMaterial;
          }
        });
      };

      const tick = () => {
        if (disposed) return;

        if (!inViewRef.current) {
          frameId = window.setTimeout(tick, 180);
          return;
        }

        const now = performance.now();
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;
        const timeSec = now * 0.001;
        const st = stateRef.current;

        if (realCarRef.current && (st.mode !== lastAppliedMode || st.isolatedPartId !== lastIsolated)) {
          applyMode(st.mode, st.isolatedPartId);
          lastAppliedMode = st.mode;
          lastIsolated = st.isolatedPartId;
        }

        renderer.toneMappingExposure = st.photoMode ? 1.32 : 1.15;
        rig.keyLight.intensity = st.photoMode ? 3.0 : 2.4;
        gridHelper.visible = !st.photoMode;
        scene.background = new THREE.Color(st.photoMode ? 0x050507 : 0x070b12);

        xrayMat.uniforms.uTime.value = timeSec;

        const targetExplode = st.mode === 'exploded' ? st.explodeAmount : 0;
        curExplode = THREE.MathUtils.damp(curExplode, targetExplode, 5.5, dt);

        if (realCarRef.current) {
          realCarRef.current.parts.forEach((p) => {
            p.mesh.position.set(
              p.basePos.x + p.explodeVec.x * curExplode,
              p.basePos.y + p.explodeVec.y * curExplode,
              p.basePos.z + p.explodeVec.z * curExplode
            );
          });
        }

        if (st.mode === 'engine') {
          engineRig.update(timeSec, st.rpm);
          engineRig.setCutaway(st.engineCutaway);
        }

        if (st.mode === 'cutaway') {
          if (st.cutawayAxis === 'z') globalClipPlane.set(new THREE.Vector3(0, 0, -1), st.cutawayPos);
          else globalClipPlane.set(new THREE.Vector3(0, -1, 0), st.cutawayPos);
          renderer.clippingPlanes = [globalClipPlane];
        } else {
          renderer.clippingPlanes = [];
        }

        if (camGoalRef.current) {
          camera.position.lerp(camGoalRef.current.pos, Math.min(1, dt * 4.5));
          controls.target.lerp(camGoalRef.current.target, Math.min(1, dt * 4.5));
          if (camera.position.distanceTo(camGoalRef.current.pos) < 0.03) {
            camGoalRef.current = null;
          }
        }
        controls.update();
        renderer.render(scene, camera);

        if (now - lastProjection > 65) {
          lastProjection = now;
          const w = renderer.domElement.clientWidth;
          const h = renderer.domElement.clientHeight;
          if (st.mode === 'exterior' || st.mode === 'interior') {
            const active = HOTSPOTS.filter((hs) => hs.mode === st.mode);
            onHotspotsRef.current(
              active.map((hs) => {
                tmpVec.set(...hs.position).project(camera);
                return {
                  id: hs.id,
                  label: hs.label,
                  subtitle: hs.subtitle,
                  description: hs.description,
                  x: (tmpVec.x * 0.5 + 0.5) * w,
                  y: (-tmpVec.y * 0.5 + 0.5) * h,
                  visible: tmpVec.z > -1 && tmpVec.z < 1 && Math.abs(tmpVec.x) <= 0.98 && Math.abs(tmpVec.y) <= 0.98,
                };
              })
            );
          } else {
            onHotspotsRef.current([]);
          }
          onPartLabelsRef.current([]);
        }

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
        renderer.domElement.removeEventListener('click', onClick);
        renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
        controls.dispose();
        envTex.dispose();
        engMats.dispose();
        xrayMat.dispose();
        xraySolidRed.dispose();
        xraySolidGold.dispose();
        xraySolidBlue.dispose();
        xraySolidPurple.dispose();
        dimGhostMat.dispose();
        realCarRef.current?.dispose();
        realCarRef.current = null;
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    }, [isMobile, shouldMountGl]);

    return (
      <div ref={mountRef} className="relative w-full h-full">
        {loadState !== 'ready' && mode !== 'engine' && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-[#070B12]">
            <img
              src="/assets/aistudio/image_d619de04.png"
              alt="BMW M4 Competition anatomy preview"
              className="w-full h-full object-contain opacity-45"
            />
            {loadState === 'loading' && (
              <div className="absolute bottom-36 md:bottom-40 px-3 py-1 bg-black/80 border border-white/15 font-mono-tech text-[10px] tracking-[0.16em] uppercase text-white/80">
                Loading 3D Anatomy...
              </div>
            )}
          </div>
        )}
      </div>
    );
  }
);
