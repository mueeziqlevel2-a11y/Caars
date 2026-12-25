import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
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
import { useInViewport } from '../../hooks/useInViewport';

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
    const inViewRef = useRef(inView);
    inViewRef.current = inView;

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
        camGoalRef.current = {
          pos: new THREE.Vector3(4.5, 1.65, 4.4),
          target: new THREE.Vector3(0, 0.6, 0),
        };
      },
    }));

    useEffect(() => {
      if (mode === 'exterior') {
        camGoalRef.current = { pos: new THREE.Vector3(4.5, 1.55, 4.6), target: new THREE.Vector3(0, 0.6, 0) };
      } else if (mode === 'xray') {
        camGoalRef.current = { pos: new THREE.Vector3(4.8, 1.85, 3.8), target: new THREE.Vector3(0, 0.6, 0) };
      } else if (mode === 'exploded') {
        camGoalRef.current = { pos: new THREE.Vector3(5.6, 2.35, 5.2), target: new THREE.Vector3(0, 0.72, 0) };
      } else if (mode === 'engine') {
        camGoalRef.current = { pos: new THREE.Vector3(1.55, 1.38, 2.15), target: new THREE.Vector3(0, 0.56, 1.3) };
      } else if (mode === 'interior') {
        camGoalRef.current = { pos: new THREE.Vector3(0.36, 0.96, -0.05), target: new THREE.Vector3(0.24, 0.85, 1.1) };
      } else if (mode === 'cutaway') {
        camGoalRef.current = { pos: new THREE.Vector3(4.8, 1.75, 2.3), target: new THREE.Vector3(0, 0.58, 0) };
      }
    }, [mode]);

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const isSoftwareGl = detectSoftwareGl();
      const width = container.clientWidth || 1000;
      const height = container.clientHeight || 620;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x070b12);
      sceneRef.current = scene;

      const camera = new THREE.PerspectiveCamera(36, width / height, 0.08, 70);
      camera.position.set(4.5, 1.6, 4.6);
      cameraRef.current = camera;

      const renderer = createStudioRenderer(width, height, { preserveDrawingBuffer: true });
      rendererRef.current = renderer;
      container.appendChild(renderer.domElement);

      const envTex = createStudioEnvironment(renderer);
      scene.environment = envTex;

      const rig = createStudioLightRig(isSoftwareGl);
      scene.add(rig.group);

      const gridHelper = new THREE.GridHelper(18, 36, 0x1c69d4, 0x16243a);
      gridHelper.position.y = 0.002;
      scene.add(gridHelper);

      const floor = new THREE.Mesh(
        new THREE.CircleGeometry(14, 48),
        new THREE.MeshStandardMaterial({ color: 0x070b12, roughness: 0.36, metalness: 0.4 })
      );
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      scene.add(floor);

      const contactShadow = createContactShadowPlane(2.7, 5.4);
      scene.add(contactShadow);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.07;
      controls.minDistance = 0.35;
      controls.maxDistance = 12;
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
      createRealM4Instance(CAR_VARIANTS[0], !isSoftwareGl).then((inst) => {
        if (disposed) {
          inst.dispose();
          return;
        }
        inst.applyPaint(carConfig.defaultPaint);
        inst.applyWheel(carConfig.defaultWheel);
        inst.applyCaliper(carConfig.defaultCaliper);
        inst.applyDrlColor(carConfig.drlColor);
        realCarRef.current = inst;
        scene.add(inst.root);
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
        const w = container.clientWidth || 1000;
        const h = container.clientHeight || 620;
        camera.aspect = w / h;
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
    }, []);

    return <div ref={mountRef} className="w-full h-full" />;
  }
);
