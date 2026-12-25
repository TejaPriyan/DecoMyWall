'use client';

import * as React from 'react';
import * as THREE from 'three';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  RefreshIcon,
  SparkIcon,
} from '@/components/artwork';
import { isFloorGiftVariant } from '@/config/brand';
import { getWallAtmosphere } from '@/config/wall-atmospheres';
import type { LayoutKey, ThemeKey, TopperKey } from '@/types/yearwoven';
import { createSceneKit, type SceneKit } from './three/context';
import { buildFloorGiftBox, buildOrnamentCharm, buildTopper } from './three/ornaments';
import {
  buildDioramas,
  SCENE_CAMERA_FITS,
  THREE_FLOOR_SLOTS,
  THREE_HANG_SLOTS,
  type BuiltDioramas,
} from './three/scenes';
import {
  createNamePillSprite,
  createSharedTextures,
  type LabelSpriteEntry,
  type SharedTextureBundle,
} from './three/textures';
import type { SceneGiftItem } from './three/types';

export interface ThreeWallStageProps {
  layoutKey: LayoutKey;
  topperKey?: TopperKey | null;
  mood?: ThemeKey;
  seamless?: boolean;
  replayKey?: number;
  hideTopControls?: boolean;
  recipientName: string;
  gifts: SceneGiftItem[];
  /** Optional explicit grounded under-scene gift boxes (if omitted, floor variants in `gifts` are auto-placed on the floor). */
  floorGifts?: SceneGiftItem[];
  selectedId?: string | null;
  totalPages?: number;
  currentPage?: number;
  onPageChange?: (nextPage: number) => void;
  onSelectGift: (giftId: string) => void;
  onWebGLUnavailable?: () => void;
  enableWheelZoom?: boolean;
  className?: string;
  hintText?: string;
  emptyAction?: React.ReactNode;
  emptyEyebrow?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  hideEmptyOverlay?: boolean;
}

interface HungEntry {
  root: THREE.Group;
  baseY: number;
  baseScale: number;
  isFloor: boolean;
  index: number;
  giftId: string;
  labelEntry: LabelSpriteEntry;
  auraSprite: THREE.Sprite;
  isSelected: boolean;
}

interface EngineState {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  textures: SharedTextureBundle;
  hemiLight: THREE.HemisphereLight;
  rimLight: THREE.DirectionalLight;
  kit: SceneKit;
  dioramas: BuiltDioramas;
  hungRoot: THREE.Group;
  topperRoot: THREE.Group;
  hungEntries: HungEntry[];
  activeLayout: LayoutKey;
  yaw: number;
  pitch: number;
  zoom: number;
  targetYaw: number;
  targetPitch: number;
  targetZoom: number;
  dropStartTime: number;
  simTime: number;
  isMoving: boolean;
  orbitEnabled: boolean;
  isVisible: boolean;
  isTabVisible: boolean;
  hoveredId: string | null;
  activePointers: Map<number, { x: number; y: number }>;
  pinchDistance: number;
  needsStaticRender: boolean;
}

function easeOutBack(x: number): number {
  const c1 = 1.45;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

export function ThreeWallStage({
  layoutKey,
  topperKey = 'star',
  mood = 'midnight-lantern',
  seamless = false,
  replayKey = 0,
  hideTopControls = false,
  recipientName,
  gifts,
  floorGifts,
  selectedId,
  totalPages = 1,
  currentPage = 0,
  onPageChange,
  onSelectGift,
  onWebGLUnavailable,
  enableWheelZoom = true,
  className = 'w-full aspect-[3/4]',
  hintText = 'Drag to spin · Tap a gift',
  emptyAction,
  emptyEyebrow,
  emptyTitle,
  emptyDescription,
  hideEmptyOverlay = false,
}: ThreeWallStageProps) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const canvasHostRef = React.useRef<HTMLDivElement | null>(null);
  const engineRef = React.useRef<EngineState | null>(null);
  const onSelectGiftRef = React.useRef(onSelectGift);
  const onWebGLUnavailableRef = React.useRef(onWebGLUnavailable);

  onSelectGiftRef.current = onSelectGift;
  onWebGLUnavailableRef.current = onWebGLUnavailable;

  const [orbitInteractive, setOrbitInteractive] = React.useState(false);
  const [ready, setReady] = React.useState(false);
  const [webglError, setWebglError] = React.useState(false);

  const isMoving = true;
  const effectiveTopper: TopperKey = topperKey ?? 'star';

  // Helper to clear hung ornaments & free per-gift sprite textures
  const clearHungEntries = React.useCallback((engine: EngineState) => {
    for (const entry of engine.hungEntries) {
      entry.labelEntry.texture.dispose();
      entry.labelEntry.material.dispose();
    }
    engine.hungEntries = [];
    while (engine.hungRoot.children.length > 0) {
      engine.hungRoot.remove(engine.hungRoot.children[0]);
    }
  }, []);

  // Helper to rebuild topper mesh for the active scene
  const syncTopper = React.useCallback(
    (engine: EngineState, layout: LayoutKey, topper: TopperKey) => {
      while (engine.topperRoot.children.length > 0) {
        engine.topperRoot.remove(engine.topperRoot.children[0]);
      }
      // Keep only active topper inside starMeshes (filter old detached ones)
      engine.kit.starMeshes.length = 0;

      const parentScene = engine.dioramas.scenes[layout];
      if (engine.topperRoot.parent !== parentScene) {
        parentScene.add(engine.topperRoot);
      }

      const topperY = engine.dioramas.topperHeights[layout];
      const scale = layout === 'memory_wall' ? 0.96 : 1;
      const topperObj = buildTopper(engine.kit, topper, engine.topperRoot, topperY, scale);
      if (layout === 'memory_wall') {
        topperObj.position.z = 0.24;
      }
      engine.renderer.shadowMap.needsUpdate = true;
      engine.needsStaticRender = true;
    },
    []
  );

  // Helper to populate up to 12 hanging gifts + up to 4 grounded under-scene gift boxes
  const syncGifts = React.useCallback(
    (
      engine: EngineState,
      layout: LayoutKey,
      hangItems: SceneGiftItem[],
      floorItems: SceneGiftItem[],
      activeSelectedId: string | null | undefined,
      triggerDrop: boolean
    ) => {
      clearHungEntries(engine);
      const parentScene = engine.dioramas.scenes[layout];
      if (engine.hungRoot.parent !== parentScene) {
        parentScene.add(engine.hungRoot);
      }

      const slots = THREE_HANG_SLOTS[layout] ?? THREE_HANG_SLOTS.wish_tree;
      const visibleHangItems = hangItems.slice(0, slots.length);

      visibleHangItems.forEach((gift, index) => {
        const slot = slots[index];
        const isSelected = gift.id === activeSelectedId;
        const holder = engine.kit.group(engine.hungRoot, slot.x, slot.y, slot.z);

        const charmGroup = new THREE.Group();
        buildOrnamentCharm(engine.kit, gift.ornamentVariant, charmGroup);
        holder.add(charmGroup);

        // Hanging gold cord + bead hook
        const cord = engine.kit.cyl(holder, engine.kit.goldMat, 0, 0.22, 0, 0.006, 0.006, 0.075, 6);
        cord.castShadow = false;
        const bead = engine.kit.ball(holder, engine.kit.goldMat, 0, 0.185, 0, 0.02);
        bead.castShadow = false;

        // Soft shining aura (brighter for shining gifts & selected gift)
        const auraSprite = new THREE.Sprite(
          isSelected ? engine.kit.selectedAuraMat : engine.kit.auraMat
        );
        auraSprite.position.z = -0.1;
        auraSprite.scale.setScalar(
          isSelected ? 0.92 : gift.isShining ? 0.72 : 0.44
        );
        holder.add(auraSprite);

        // Crisp floating sender pill sprite with drawn padlock when sealed
        const pillConfig =
          layout === 'constellation'
            ? { targetHeight: 0.215, maxWorldWidth: 0.66 }
            : layout === 'memory_wall'
              ? { targetHeight: 0.185, maxWorldWidth: 0.52 }
              : { targetHeight: 0.19, maxWorldWidth: 0.6 };

        const labelEntry = createNamePillSprite(gift.label, {
          isSealed: gift.isSealed,
          isSelected,
          targetHeight: pillConfig.targetHeight,
          maxWorldWidth: pillConfig.maxWorldWidth,
        });

        // On the tight House front wire (slots 5..11), clear the z=1.80 wooden fence
        // and gently alternate row height so larger bold name pills stay 100% legible
        const isHouseFrontWire = layout === 'constellation' && index >= 5;
        const labelY = isHouseFrontWire
          ? index % 2 === 0
            ? -0.22
            : -0.37
          : -0.27;
        const labelZ = isHouseFrontWire ? 0.38 : 0.25;
        labelEntry.sprite.position.set(0, labelY, labelZ);
        labelEntry.sprite.renderOrder = isSelected ? 12 : 8;
        holder.add(labelEntry.sprite);

        holder.traverse((obj) => {
          obj.castShadow = false;
          obj.receiveShadow = false;
          obj.userData.giftId = gift.id;
        });

        engine.hungEntries.push({
          root: holder,
          baseY: slot.y,
          baseScale: 1,
          isFloor: false,
          index,
          giftId: gift.id,
          labelEntry,
          auraSprite,
          isSelected,
        });
      });

      // Grounded under-scene wrapped gift boxes sitting beneath the Tree / Wall / House
      const floorSlots = THREE_FLOOR_SLOTS[layout] ?? THREE_FLOOR_SLOTS.wish_tree;
      const visibleFloorItems = floorItems.slice(0, floorSlots.length);

      // Hide decorative front static boxes whenever real interactive floor gifts are present
      engine.dioramas.staticFloorProps[layout].visible = visibleFloorItems.length === 0;

      visibleFloorItems.forEach((gift, floorIdx) => {
        const slot = floorSlots[floorIdx];
        const isSelected = gift.id === activeSelectedId;
        const holder = engine.kit.group(engine.hungRoot, slot.x, slot.y, slot.z);
        holder.rotation.y = slot.rotY;

        const boxGroup = new THREE.Group();
        buildFloorGiftBox(engine.kit, gift.ornamentVariant, boxGroup);
        holder.add(boxGroup);

        // Warm soft glow framing the grounded present
        const auraSprite = new THREE.Sprite(
          isSelected ? engine.kit.selectedAuraMat : engine.kit.auraMat
        );
        auraSprite.position.set(0, 0.26, -0.06);
        auraSprite.scale.setScalar(isSelected ? 1.05 : 0.72);
        holder.add(auraSprite);

        const labelEntry = createNamePillSprite(gift.label, {
          isSealed: gift.isSealed,
          isSelected,
          targetHeight: layout === 'constellation' ? 0.205 : 0.185,
          maxWorldWidth: layout === 'memory_wall' ? 0.56 : 0.62,
        });
        labelEntry.sprite.position.set(0, 0.04, 0.34);
        labelEntry.sprite.renderOrder = isSelected ? 14 : 10;
        holder.add(labelEntry.sprite);

        holder.traverse((obj) => {
          obj.castShadow = false;
          obj.receiveShadow = false;
          obj.userData.giftId = gift.id;
        });

        engine.hungEntries.push({
          root: holder,
          baseY: slot.y,
          baseScale: slot.scale,
          isFloor: true,
          index: visibleHangItems.length + floorIdx,
          giftId: gift.id,
          labelEntry,
          auraSprite,
          isSelected,
        });
      });

      if (triggerDrop) {
        engine.dropStartTime = performance.now() / 1000;
      }
      engine.needsStaticRender = true;
    },
    [clearHungEntries]
  );

  // Initialize Three.js engine once
  React.useEffect(() => {
    const container = containerRef.current;
    const host = canvasHostRef.current;
    if (!container || !host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        alpha: false,
        preserveDrawingBuffer: true,
      });
    } catch {
      setWebglError(true);
      onWebGLUnavailableRef.current?.();
      return;
    }

    const isCoarsePointer =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;

    const canvas = renderer.domElement;
    canvas.dataset.threeStageCanvas = 'true';
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.touchAction = 'pan-y';
    canvas.setAttribute('aria-hidden', 'true');
    host.appendChild(canvas);

    const textures = createSharedTextures(renderer.capabilities.getMaxAnisotropy());
    const kit = createSceneKit(textures);

    const scene = new THREE.Scene();
    scene.background = textures.sky;

    // Warm plush storybook lighting calibrated for Three.js 0.188 physical decay
    const hemi = new THREE.HemisphereLight(0xd5e6ff, 0x6f513d, 1.35);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xffe6c7, 2.35);
    key.position.set(3.2, 7.2, 6.2);
    key.castShadow = true;
    const shadowSize = isCoarsePointer ? 1024 : 2048;
    key.shadow.mapSize.set(shadowSize, shadowSize);
    key.shadow.camera.left = -4.2;
    key.shadow.camera.right = 4.2;
    key.shadow.camera.top = 6;
    key.shadow.camera.bottom = -3.8;
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 22;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.025;
    scene.add(key);

    const rim = new THREE.DirectionalLight(0x7fb0ff, 1.05);
    rim.position.set(-5.2, 3.2, -4.4);
    scene.add(rim);

    const dioramas = buildDioramas(kit, scene);
    const hungRoot = new THREE.Group();
    const topperRoot = new THREE.Group();

    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 80);
    const fit = SCENE_CAMERA_FITS[layoutKey];

    const engine: EngineState = {
      renderer,
      scene,
      camera,
      textures,
      hemiLight: hemi,
      rimLight: rim,
      kit,
      dioramas,
      hungRoot,
      topperRoot,
      hungEntries: [],
      activeLayout: layoutKey,
      yaw: 0,
      pitch: fit.defaultPitch,
      zoom: 1,
      targetYaw: 0,
      targetPitch: fit.defaultPitch,
      targetZoom: 1,
      dropStartTime: performance.now() / 1000,
      simTime: 0,
      isMoving: true,
      orbitEnabled: false,
      isVisible: true,
      isTabVisible: !document.hidden,
      hoveredId: null,
      activePointers: new Map(),
      pinchDistance: 0,
      needsStaticRender: true,
    };

    engineRef.current = engine;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(1, Math.round(rect.width));
      const height = Math.max(1, Math.round(rect.height));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      engine.needsStaticRender = true;
    };

    updateSize();
    for (const [keyName, grp] of Object.entries(dioramas.scenes)) {
      grp.visible = keyName === layoutKey;
    }
    const showOutdoor = layoutKey !== 'memory_wall';
    dioramas.outdoor.visible = showOutdoor;
    dioramas.snowPoints.visible = showOutdoor;
    renderer.shadowMap.needsUpdate = true;

    const resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(container);

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        engine.isVisible = visible;
        if (visible) {
          engine.needsStaticRender = true;
        }
      },
      { threshold: 0.05 }
    );
    intersectionObserver.observe(container);

    const onVisibilityChange = () => {
      engine.isTabVisible = !document.hidden;
      if (engine.isTabVisible) {
        engine.needsStaticRender = true;
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
      onWebGLUnavailableRef.current?.();
    };
    canvas.addEventListener('webglcontextlost', handleContextLost);

    // Pointer interaction (drag to spin, pinch to zoom, hover, tap gift)
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    let movedDist = 0;

    const pickGiftId = (clientX: number, clientY: number): string | null => {
      if (engine.hungEntries.length === 0) return null;
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = 1 - ((clientY - rect.top) / rect.height) * 2;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(engine.hungRoot.children, true);
      for (const hit of hits) {
        let obj: THREE.Object3D | null = hit.object;
        while (obj) {
          if (typeof obj.userData.giftId === 'string') {
            return obj.userData.giftId;
          }
          obj = obj.parent;
        }
      }
      return null;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (engine.orbitEnabled) {
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch {
          // Ignore if capture is unsupported
        }
      }
      engine.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (engine.activePointers.size === 1) {
        downX = e.clientX;
        downY = e.clientY;
        movedDist = 0;
      }
      engine.needsStaticRender = true;
    };

    const onPointerMove = (e: PointerEvent) => {
      const prev = engine.activePointers.get(e.pointerId);
      if (!prev) {
        if (e.pointerType === 'mouse') {
          const hovered = pickGiftId(e.clientX, e.clientY);
          if (hovered !== engine.hoveredId) {
            engine.hoveredId = hovered;
            canvas.style.cursor = hovered
              ? 'pointer'
              : engine.orbitEnabled
                ? 'grab'
                : 'default';
            engine.needsStaticRender = true;
          }
        }
        return;
      }

      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      engine.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (!engine.orbitEnabled) {
        movedDist = Math.max(movedDist, Math.hypot(e.clientX - downX, e.clientY - downY));
        return;
      }

      if (engine.activePointers.size === 1) {
        movedDist = Math.max(movedDist, Math.hypot(e.clientX - downX, e.clientY - downY));
        const curFit = SCENE_CAMERA_FITS[engine.activeLayout];
        engine.targetYaw = THREE.MathUtils.clamp(
          engine.targetYaw - dx * 0.0085,
          curFit.minYaw,
          curFit.maxYaw
        );
        engine.targetPitch = THREE.MathUtils.clamp(
          engine.targetPitch + dy * 0.0045,
          -0.02,
          0.66
        );
        if (e.pointerType === 'mouse') {
          canvas.style.cursor = 'grabbing';
        }
      } else if (engine.activePointers.size >= 2) {
        movedDist = 99;
        const pts = Array.from(engine.activePointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (engine.pinchDistance > 0 && dist > 0) {
          engine.targetZoom = THREE.MathUtils.clamp(
            (engine.targetZoom * dist) / engine.pinchDistance,
            0.78,
            2.25
          );
        }
        engine.pinchDistance = dist;
      }
      engine.needsStaticRender = true;
    };

    const onPointerEnd = (e: PointerEvent) => {
      const hadPointer = engine.activePointers.delete(e.pointerId);
      engine.pinchDistance = 0;
      if (e.pointerType === 'mouse') {
        canvas.style.cursor = engine.hoveredId
          ? 'pointer'
          : engine.orbitEnabled
            ? 'grab'
            : 'default';
      }
      if (hadPointer && e.type === 'pointerup' && movedDist <= 10) {
        const picked = pickGiftId(e.clientX, e.clientY);
        if (picked) {
          onSelectGiftRef.current(picked);
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (!engine.orbitEnabled) {
        return;
      }
      if (!enableWheelZoom && !e.ctrlKey && !e.metaKey) {
        return;
      }
      e.preventDefault();
      engine.targetZoom = THREE.MathUtils.clamp(
        engine.targetZoom - e.deltaY * 0.001,
        0.78,
        2.25
      );
      engine.needsStaticRender = true;
    };

    canvas.style.cursor = 'default';
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerEnd);
    canvas.addEventListener('pointercancel', onPointerEnd);
    canvas.addEventListener('wheel', onWheel, { passive: false });

    // Animation loop (paused automatically when tab hidden, offscreen, or static)
    let rafId = 0;
    let lastMs = performance.now();

    const renderFrame = (nowMs: number) => {
      rafId = window.requestAnimationFrame(renderFrame);
      const dt = Math.min((nowMs - lastMs) / 1000, 0.05);
      lastMs = nowMs;

      if (!engine.isVisible || !engine.isTabVisible) {
        return;
      }

      const damp = 1 - Math.exp(-dt * 11);
      const yawDiff = Math.abs(engine.targetYaw - engine.yaw);
      const pitchDiff = Math.abs(engine.targetPitch - engine.pitch);
      const zoomDiff = Math.abs(engine.targetZoom - engine.zoom);
      const isOrbiting = yawDiff > 0.0005 || pitchDiff > 0.0005 || zoomDiff > 0.0005;

      const dropElapsed = nowMs / 1000 - engine.dropStartTime;
      const isDropAnimating =
        engine.isMoving &&
        engine.hungEntries.length > 0 &&
        dropElapsed < engine.hungEntries.length * 0.14 + 1.6;

      if (!engine.isMoving && !isOrbiting && !engine.needsStaticRender) {
        return;
      }

      engine.yaw += (engine.targetYaw - engine.yaw) * damp;
      engine.pitch += (engine.targetPitch - engine.pitch) * damp;
      engine.zoom += (engine.targetZoom - engine.zoom) * damp;

      if (engine.isMoving) {
        engine.simTime += dt;
        const t = engine.simTime;

        if (dioramas.snowPoints.visible) {
          const sp = dioramas.snowPositions;
          for (let i = 1; i < sp.length; i += 3) {
            sp[i] -= dt * 0.34;
            if (sp[i] < -0.2) sp[i] = 6.2;
          }
          dioramas.snowGeo.attributes.position.needsUpdate = true;
        }

        if (kit.auroraMesh && dioramas.outdoor.visible) {
          kit.auroraMesh.rotation.y = Math.sin(t * 0.12) * 0.08;
        }

        for (const s of kit.glowSprites) {
          const phase = typeof s.userData.phase === 'number' ? s.userData.phase : 0;
          s.scale.setScalar(0.22 + 0.055 * Math.sin(t * 2.5 + phase));
        }

        for (const star of kit.starMeshes) {
          star.rotation.y = Math.sin(t * 0.9) * 0.42;
        }

        for (let i = 0; i < kit.smokePuffs.length; i += 1) {
          const f = (t * 0.18 + i / kit.smokePuffs.length) % 1;
          kit.smokePuffs[i].position.set(0.62 + f * f * 0.5, 2.65 + f * 1.15, -0.3);
          kit.smokePuffs[i].scale.setScalar(Math.sin(f * Math.PI) * 0.17 + 0.02);
        }
      }

      // Position & animate hung gifts and grounded under-scene presents
      const t = engine.simTime;
      for (const entry of engine.hungEntries) {
        const hoverBoost = entry.giftId === engine.hoveredId ? 1.12 : 1;
        const selectedBoost = entry.isSelected ? 1.14 : 1;
        const targetScale = entry.baseScale * hoverBoost * selectedBoost;

        if (engine.isMoving && isDropAnimating) {
          const e = dropElapsed - entry.index * 0.095;
          const a = THREE.MathUtils.clamp(e / 0.5, 0, 1);
          entry.root.visible = e > -0.02;
          const eased = a > 0 ? easeOutBack(a) : 0;
          const dropHeight = entry.isFloor ? 0.72 : 1.05;
          entry.root.position.y = entry.baseY + (1 - Math.min(1, eased)) * dropHeight;
          entry.root.scale.setScalar((0.35 + 0.65 * Math.max(0.01, eased)) * targetScale);
          entry.root.rotation.z = entry.isFloor
            ? 0
            : Math.sin(t * 1.9 + entry.index) * 0.048 +
              Math.sin(Math.max(0, e) * 9.5) * 0.24 * THREE.MathUtils.clamp(1.3 - e, 0, 1);
        } else {
          entry.root.visible = true;
          entry.root.position.y = entry.baseY;
          entry.root.scale.setScalar(targetScale);
          entry.root.rotation.z =
            !entry.isFloor && engine.isMoving
              ? Math.sin(t * 1.9 + entry.index) * 0.048
              : 0;
        }
      }

      // Orbit camera cleanly framing the diorama across both portrait & landscape
      const curFit = SCENE_CAMERA_FITS[engine.activeLayout];
      const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
      const distV = curFit.height / 2 / tanHalfFov;
      const distH = curFit.width / 2 / (tanHalfFov * Math.max(0.5, camera.aspect));
      const dist = Math.max(distV, distH) / engine.zoom;

      const idleDrift =
        engine.isMoving && engine.activePointers.size === 0
          ? Math.sin(t * 0.34) * (engine.activeLayout === 'memory_wall' ? 0.11 : 0.2)
          : 0;
      const orbitYaw = THREE.MathUtils.clamp(
        engine.yaw + idleDrift,
        curFit.minYaw,
        curFit.maxYaw
      );

      camera.position.set(
        Math.sin(orbitYaw) * Math.cos(engine.pitch) * dist,
        curFit.targetY + Math.sin(engine.pitch) * dist,
        Math.cos(orbitYaw) * Math.cos(engine.pitch) * dist
      );
      camera.lookAt(0, curFit.targetY, 0);

      renderer.render(scene, camera);
      engine.needsStaticRender = false;
    };

    rafId = window.requestAnimationFrame(renderFrame);
    setReady(true);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerEnd);
      canvas.removeEventListener('pointercancel', onPointerEnd);
      canvas.removeEventListener('wheel', onWheel);

      clearHungEntries(engine);
      kit.dispose();
      textures.dispose();
      renderer.dispose();
      if (canvas.parentElement === host) {
        host.removeChild(canvas);
      }
      engineRef.current = null;
    };
    // Intentionally initialize WebGL renderer once per mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync View 3D orbit mode with engine (ambient motion stays on forever; page scrolls cleanly when off)
  React.useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.isMoving = true;
    engine.orbitEnabled = orbitInteractive;
    const canvasEl = engine.renderer.domElement;
    canvasEl.style.touchAction = orbitInteractive ? 'none' : 'pan-y';
    canvasEl.style.cursor = orbitInteractive ? 'grab' : 'default';
    if (!orbitInteractive) {
      const fit = SCENE_CAMERA_FITS[engine.activeLayout];
      engine.targetYaw = 0;
      engine.targetPitch = fit.defaultPitch;
      engine.targetZoom = 1;
      engine.activePointers.clear();
      engine.pinchDistance = 0;
    }
    engine.needsStaticRender = true;
  }, [orbitInteractive]);

  // Sync dynamic 3D atmosphere, sky, aurora, wallpaper, and Tree foliage mood
  React.useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const palette = getWallAtmosphere(mood).three;

    engine.textures.paintSky(palette.skyStops);
    engine.textures.paintAurora(palette.auroraStops);
    engine.textures.paintWallpaper(
      palette.wallpaperBase,
      palette.wallpaperStripe,
      palette.wallpaperDot
    );

    const mm = engine.dioramas.moodMaterials;
    mm.treeCoreMat.color.setHex(palette.treeCoreHex);
    mm.treeLeafAMat.color.setHex(palette.treeLeafAHex);
    mm.treeLeafBMat.color.setHex(palette.treeLeafBHex);
    mm.treeSnowCapMat.color.setHex(palette.treeSnowCapHex);
    mm.treeBaubleMats.forEach((mat, idx) => {
      mat.color.setHex(palette.treeBaubleHexes[idx % palette.treeBaubleHexes.length]);
    });
    mm.groundMat.color.setHex(palette.groundHex);
    mm.mountainRockMat.color.setHex(palette.mountainRockHex);
    mm.mountainCapMat.color.setHex(palette.mountainCapHex);
    mm.moonMat.color.setHex(palette.moonTintHex);

    engine.hemiLight.color.setHex(palette.hemiSkyHex);
    engine.hemiLight.groundColor.setHex(palette.hemiGroundHex);
    engine.rimLight.color.setHex(palette.rimLightHex);
    engine.scene.fog =
      layoutKey === 'memory_wall'
        ? null
        : new THREE.FogExp2(palette.fogHex, palette.fogDensity);

    engine.renderer.shadowMap.needsUpdate = true;
    engine.needsStaticRender = true;
  }, [mood, layoutKey]);

  // Sync scene layout + topper + camera reset + outdoor visibility (only when layout or topper changes)
  React.useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const layoutChanged = engine.activeLayout !== layoutKey;
    engine.activeLayout = layoutKey;

    for (const [keyName, grp] of Object.entries(engine.dioramas.scenes)) {
      grp.visible = keyName === layoutKey;
    }
    const showOutdoor = layoutKey !== 'memory_wall';
    engine.dioramas.outdoor.visible = showOutdoor;
    engine.dioramas.snowPoints.visible = showOutdoor;

    if (layoutChanged) {
      const fit = SCENE_CAMERA_FITS[layoutKey];
      engine.targetYaw = 0;
      engine.targetPitch = fit.defaultPitch;
      engine.targetZoom = 1;
      engine.yaw = 0;
      engine.pitch = fit.defaultPitch;
      engine.zoom = 1;
      engine.dropStartTime = performance.now() / 1000;
    }

    syncTopper(engine, layoutKey, effectiveTopper);
    engine.renderer.shadowMap.needsUpdate = true;
    engine.needsStaticRender = true;
  }, [layoutKey, effectiveTopper, syncTopper]);

  // Resolve hanging vs grounded under-scene gift lists (auto-splits if floorGifts not explicitly provided)
  const resolvedHangGifts = React.useMemo(
    () =>
      floorGifts !== undefined
        ? gifts
        : gifts.filter((g) => !isFloorGiftVariant(g.ornamentVariant)),
    [gifts, floorGifts]
  );

  const resolvedFloorGifts = React.useMemo(
    () =>
      floorGifts !== undefined
        ? floorGifts
        : gifts.filter((g) => isFloorGiftVariant(g.ornamentVariant)),
    [gifts, floorGifts]
  );

  // Sync hanging gifts & grounded floor presents without rebuilding the topper or shadow maps
  const prevGiftsKeyRef = React.useRef<string>('');
  React.useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const giftIdsKey = `${layoutKey}:${resolvedHangGifts.map((g) => g.id).join(',')}|${resolvedFloorGifts.map((g) => g.id).join(',')}`;
    const listChanged = prevGiftsKeyRef.current !== giftIdsKey;
    prevGiftsKeyRef.current = giftIdsKey;
    syncGifts(
      engine,
      layoutKey,
      resolvedHangGifts,
      resolvedFloorGifts,
      selectedId,
      listChanged
    );
  }, [layoutKey, resolvedHangGifts, resolvedFloorGifts, selectedId, syncGifts]);

  const handleReplay = React.useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.dropStartTime = performance.now() / 1000;
    engine.needsStaticRender = true;
  }, []);

  const prevReplayKeyRef = React.useRef(replayKey);
  React.useEffect(() => {
    if (replayKey !== prevReplayKeyRef.current) {
      prevReplayKeyRef.current = replayKey;
      handleReplay();
    }
  }, [replayKey, handleReplay]);

  const hasGifts = resolvedHangGifts.length > 0 || resolvedFloorGifts.length > 0;

  return (
    <section
      ref={containerRef}
      aria-label={`Interactive 3D gift stage for ${recipientName}`}
      className={[
        'relative overflow-hidden select-none',
        seamless
          ? 'bg-transparent'
          : 'rounded-[26px] bg-[var(--yw-sky-bottom,#0b2522)] border border-white/10 shadow-[0_18px_46px_-18px_rgba(0,0,0,0.68)]',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {/* WebGL Canvas mount host (soft vertical dissolve in seamless full-bleed mode) */}
      <div
        ref={canvasHostRef}
        className={[
          'absolute inset-0',
          seamless ? 'yw-stage-vertical-mask' : '',
        ]
          .filter(Boolean)
          .join(' ')}
      />

      {/* Loading placeholder before first frame */}
      {!ready && !webglError ? (
        <div
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center bg-transparent"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/35 px-3.5 py-1.5 text-xs font-medium text-[#e4ca90] backdrop-blur-md">
            <SparkIcon size={13} />
            <span>Loading 3D scene...</span>
          </span>
        </div>
      ) : null}

      {/* Compact View 3D toggle (keeps motion on forever & lets users scroll freely until tapped) */}
      {!hideTopControls ? (
        <div className="pointer-events-none absolute inset-x-2.5 top-2.5 z-20 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/40 px-2.5 py-1 text-[0.65rem] font-medium text-[#e4f0ec] backdrop-blur-md">
            <SparkIcon size={10} className="text-[#e4ca90] shrink-0" />
            <span className="truncate">
              {orbitInteractive ? 'Drag to rotate · Pinch to zoom' : hintText}
            </span>
          </span>

          <div className="pointer-events-auto flex items-center gap-1">
            {hasGifts ? (
              <button
                type="button"
                onClick={handleReplay}
                aria-label="Replay hanging gifts animation"
                title="Hang gifts again"
                className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-black/45 text-[#e4f0ec] backdrop-blur-md transition-colors hover:border-[#d2b579]/70 hover:text-[#e4ca90] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d2b579]"
              >
                <RefreshIcon size={12} />
              </button>
            ) : null}
            <button
              type="button"
              aria-pressed={orbitInteractive}
              onClick={() => setOrbitInteractive((prev) => !prev)}
              className={[
                'rounded-full border px-2.5 py-1 text-[0.65rem] font-semibold backdrop-blur-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d2b579]',
                orbitInteractive
                  ? 'border-[#e4ca90] bg-[#e4ca90] text-[#081a17]'
                  : 'border-white/15 bg-black/45 text-[#e4f0ec] hover:border-[#d2b579]/70 hover:text-[#e4ca90]',
              ].join(' ')}
            >
              {orbitInteractive ? 'Done' : 'View 3D'}
            </button>
          </div>
        </div>
      ) : (
        <>
          {orbitInteractive ? (
            <div className="pointer-events-none absolute inset-x-0 top-2 z-20 flex justify-center">
              <span className="inline-flex items-center gap-1 rounded-full border border-[#e4ca90]/45 bg-black/55 px-2.5 py-0.5 text-[0.62rem] font-medium text-[#f3dfb1] backdrop-blur-md">
                <SparkIcon size={10} className="text-[#e4ca90]" />
                <span>Drag to spin · Pinch to zoom</span>
              </span>
            </div>
          ) : null}
          <div className="pointer-events-none absolute right-2.5 bottom-2 z-20 flex items-center gap-1.5">
            <button
              type="button"
              aria-pressed={orbitInteractive}
              onClick={() => setOrbitInteractive((prev) => !prev)}
              className={[
                'pointer-events-auto inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[0.64rem] font-semibold backdrop-blur-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]',
                orbitInteractive
                  ? 'border-[#e4ca90] bg-[#e4ca90] text-[#081a17] shadow-sm'
                  : 'border-white/20 bg-black/40 text-[#e8f2ee] hover:border-[#e4ca90]/70 hover:text-white',
              ].join(' ')}
            >
              <SparkIcon size={10} className={orbitInteractive ? 'text-[#081a17]' : 'text-[#e4ca90]'} />
              <span>{orbitInteractive ? 'Done' : 'View 3D'}</span>
            </button>
          </div>
        </>
      )}

      {/* Mid-height circular frosted page chevrons flanking the 3D scene */}
      {totalPages > 1 && onPageChange ? (
        <>
          <button
            type="button"
            onClick={() => onPageChange(currentPage === 0 ? totalPages - 1 : currentPage - 1)}
            aria-label="Previous gifts"
            className="absolute left-1.5 top-1/2 -translate-y-1/2 z-30 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-black/45 text-[#f5f8f4] backdrop-blur-md shadow-lg transition-all hover:bg-black/65 hover:border-[#e4ca90]/70 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]"
          >
            <ArrowLeftIcon size={15} />
          </button>

          <button
            type="button"
            onClick={() => onPageChange((currentPage + 1) % totalPages)}
            aria-label="Next gifts"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 z-30 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-black/45 text-[#f5f8f4] backdrop-blur-md shadow-lg transition-all hover:bg-black/65 hover:border-[#e4ca90]/70 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]"
          >
            <ArrowRightIcon size={15} />
          </button>

          {/* Subtle minimal dots (zero "Page 1 of 6" clutter) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-2 z-20 flex items-center justify-center gap-1.5"
          >
            {Array.from({ length: Math.min(totalPages, 9) }, (_, idx) => {
              const active = idx === currentPage % Math.min(totalPages, 9);
              return (
                <span
                  key={idx}
                  className={[
                    'rounded-full transition-all',
                    active
                      ? 'h-1.5 w-4 bg-[#f2d99b] shadow-xs'
                      : 'h-1.5 w-1.5 bg-white/35',
                  ].join(' ')}
                />
              );
            })}
          </div>
        </>
      ) : null}

      {/* Empty state overlay matching CuteWallStage */}
      {!hasGifts && !hideEmptyOverlay ? (
        <div className="absolute inset-x-4 bottom-4 z-20 rounded-[22px] border border-white/15 bg-black/55 px-4 py-4 text-center text-[#f5f8f4] shadow-xl backdrop-blur-md space-y-2">
          <p className="inline-flex items-center gap-1.5 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-[#e4ca90]">
            <SparkIcon size={12} />
            <span>{emptyEyebrow ?? 'Ready to decorate'}</span>
          </p>
          <p className="yw-font-display text-base font-semibold text-[#f5f8f4]">
            {emptyTitle ?? `No gifts hanging for ${recipientName} yet`}
          </p>
          <p className="text-xs leading-relaxed text-[#c2d4cd]">
            {emptyDescription ??
              'Hang the very first free shining gift, chocolate, or note!'}
          </p>
          {emptyAction ? <div className="pt-1">{emptyAction}</div> : null}
        </div>
      ) : null}

      {/* Screen-reader accessible gift buttons list */}
      {hasGifts ? (
        <div className="sr-only" role="list" aria-label="Gifts on and under the scene">
          {[...resolvedHangGifts.slice(0, 12), ...resolvedFloorGifts.slice(0, 4)].map((gift) => (
            <button
              key={gift.id}
              type="button"
              onClick={() => onSelectGift(gift.id)}
            >
              {gift.ariaLabel}
            </button>
          ))}
        </div>
      ) : null}
    </section>
  );
}
