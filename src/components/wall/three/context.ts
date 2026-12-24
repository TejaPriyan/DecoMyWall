import * as THREE from 'three';
import type { SharedTextureBundle } from './textures';

export interface SceneKit {
  textures: SharedTextureBundle;
  ballGeo: THREE.SphereGeometry;
  lowBallGeo: THREE.SphereGeometry;
  cubeGeo: THREE.BoxGeometry;
  loopGeo: THREE.TorusGeometry;
  starGeo: THREE.ExtrudeGeometry;
  heartGeo: THREE.ExtrudeGeometry;
  goldMat: THREE.MeshStandardMaterial;
  bulbMat: THREE.MeshBasicMaterial;
  glowMat: THREE.SpriteMaterial;
  auraMat: THREE.SpriteMaterial;
  selectedAuraMat: THREE.SpriteMaterial;
  glassMat: THREE.MeshStandardMaterial;
  snowMat: THREE.MeshStandardMaterial;
  glowSprites: THREE.Sprite[];
  starMeshes: THREE.Object3D[];
  smokePuffs: THREE.Mesh[];
  auroraMesh: THREE.Mesh | null;
  mat: (colorOrMaterial: number | THREE.Material) => THREE.Material;
  makeMat: (
    hex: number,
    options?: THREE.MeshStandardMaterialParameters
  ) => THREE.MeshStandardMaterial;
  add: (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    colorOrMat: number | THREE.Material,
    x?: number,
    y?: number,
    z?: number,
    castShadow?: boolean
  ) => THREE.Mesh;
  ball: (
    parent: THREE.Object3D,
    colorOrMat: number | THREE.Material,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy?: number,
    sz?: number,
    geo?: THREE.BufferGeometry
  ) => THREE.Mesh;
  box: (
    parent: THREE.Object3D,
    colorOrMat: number | THREE.Material,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number
  ) => THREE.Mesh;
  cyl: (
    parent: THREE.Object3D,
    colorOrMat: number | THREE.Material,
    x: number,
    y: number,
    z: number,
    rTop: number,
    rBot: number,
    height: number,
    segments?: number
  ) => THREE.Mesh;
  group: (
    parent: THREE.Object3D,
    x?: number,
    y?: number,
    z?: number,
    scale?: number
  ) => THREE.Group;
  bow: (
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    colorOrMat: number | THREE.Material,
    scale?: number
  ) => THREE.Group;
  lights: (
    parent: THREE.Object3D,
    points: ReadonlyArray<readonly [number, number, number]>,
    count: number
  ) => void;
  trackGeo: <T extends THREE.BufferGeometry>(geo: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  applyClayGrain: () => void;
  dispose: () => void;
}

export const SNOW_HEX = 0xf1f6ff;

function createStarGeo(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) {
    const angle = (i * Math.PI) / 5 + Math.PI / 2;
    const radius = i % 2 ? 0.13 : 0.29;
    const px = Math.cos(angle) * radius;
    const py = Math.sin(angle) * radius;
    if (i === 0) shape.moveTo(px, py);
    else shape.lineTo(px, py);
  }
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.055,
    bevelThickness: 0.045,
    bevelSize: 0.028,
    bevelSegments: 3,
  });
  geo.center();
  return geo;
}

function createHeartGeo(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.13);
  shape.bezierCurveTo(-0.2, 0, -0.15, 0.17, 0, 0.07);
  shape.bezierCurveTo(0.15, 0.17, 0.2, 0, 0, -0.13);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.045,
    bevelThickness: 0.02,
    bevelSize: 0.016,
    bevelSegments: 3,
  });
  geo.center();
  return geo;
}

export function createSceneKit(textures: SharedTextureBundle): SceneKit {
  const extraGeos: THREE.BufferGeometry[] = [];
  const extraMats: THREE.Material[] = [];
  const matCache = new Map<number, THREE.MeshStandardMaterial>();
  const cylGeoCache = new Map<string, THREE.CylinderGeometry>();

  const trackGeo = <T extends THREE.BufferGeometry>(geo: T): T => {
    extraGeos.push(geo);
    return geo;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    extraMats.push(m);
    return m;
  };

  const makeMat = (
    hex: number,
    options?: THREE.MeshStandardMaterialParameters
  ): THREE.MeshStandardMaterial =>
    trackMat(
      new THREE.MeshStandardMaterial({
        color: hex,
        roughness: 0.8,
        metalness: 0.04,
        ...options,
      })
    );

  const mat = (colorOrMaterial: number | THREE.Material): THREE.Material => {
    if (typeof colorOrMaterial !== 'number') {
      return colorOrMaterial;
    }
    let cached = matCache.get(colorOrMaterial);
    if (!cached) {
      cached = new THREE.MeshStandardMaterial({
        color: colorOrMaterial,
        roughness: 0.82,
        metalness: 0.02,
      });
      matCache.set(colorOrMaterial, cached);
    }
    return cached;
  };

  const ballGeo = trackGeo(new THREE.SphereGeometry(1, 14, 10));
  const lowBallGeo = trackGeo(new THREE.SphereGeometry(1, 9, 7));
  const cubeGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const loopGeo = trackGeo(new THREE.TorusGeometry(0.14, 0.055, 8, 20));
  const starGeo = trackGeo(createStarGeo());
  const heartGeo = trackGeo(createHeartGeo());

  const goldMat = makeMat(0xffc94a, {
    emissive: 0x6b4300,
    emissiveIntensity: 0.45,
    roughness: 0.28,
    metalness: 0.42,
  });

  const bulbMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfff2c2 }));
  const glowMat = trackMat(
    new THREE.SpriteMaterial({
      map: textures.glow,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
    })
  );
  const auraMat = trackMat(
    new THREE.SpriteMaterial({
      map: textures.glow,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      opacity: 0.5,
    })
  );
  const selectedAuraMat = trackMat(
    new THREE.SpriteMaterial({
      map: textures.glow,
      color: 0xffd785,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      opacity: 0.92,
    })
  );
  const glassMat = makeMat(0xffd27a, {
    emissive: 0xff9b32,
    emissiveIntensity: 1.05,
    roughness: 0.25,
  });
  const snowMat = mat(SNOW_HEX) as THREE.MeshStandardMaterial;

  const glowSprites: THREE.Sprite[] = [];
  const starMeshes: THREE.Object3D[] = [];
  const smokePuffs: THREE.Mesh[] = [];

  const add = (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    colorOrMat: number | THREE.Material,
    x = 0,
    y = 0,
    z = 0,
    castShadow = true
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(geo, mat(colorOrMat));
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const ball = (
    parent: THREE.Object3D,
    colorOrMat: number | THREE.Material,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy = sx,
    sz = sx,
    geo: THREE.BufferGeometry = ballGeo
  ): THREE.Mesh => {
    const mesh = add(parent, geo, colorOrMat, x, y, z);
    mesh.scale.set(sx, sy, sz);
    return mesh;
  };

  const box = (
    parent: THREE.Object3D,
    colorOrMat: number | THREE.Material,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number
  ): THREE.Mesh => ball(parent, colorOrMat, x, y, z, sx, sy, sz, cubeGeo);

  const cyl = (
    parent: THREE.Object3D,
    colorOrMat: number | THREE.Material,
    x: number,
    y: number,
    z: number,
    rTop: number,
    rBot: number,
    height: number,
    segments = 16
  ): THREE.Mesh => {
    const key = `${rTop.toFixed(3)}:${rBot.toFixed(3)}:${height.toFixed(3)}:${segments}`;
    let geo = cylGeoCache.get(key);
    if (!geo) {
      geo = new THREE.CylinderGeometry(rTop, rBot, height, segments);
      cylGeoCache.set(key, geo);
      extraGeos.push(geo);
    }
    return add(parent, geo, colorOrMat, x, y, z);
  };

  const group = (
    parent: THREE.Object3D,
    x = 0,
    y = 0,
    z = 0,
    scale = 1
  ): THREE.Group => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale);
    parent.add(g);
    return g;
  };

  const bow = (
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    colorOrMat: number | THREE.Material,
    scale = 1
  ): THREE.Group => {
    const g = group(parent, x, y, z, scale);
    for (const d of [-1, 1] as const) {
      const l = add(g, loopGeo, colorOrMat, d * 0.15, 0.02, 0);
      l.scale.y = 0.65;
      l.rotation.z = d * 0.3;
      const tail = box(g, colorOrMat, d * 0.11, -0.2, -0.02, 0.09, 0.32, 0.03);
      tail.rotation.z = d * 0.45;
    }
    ball(g, colorOrMat, 0, 0, 0.03, 0.075);
    return g;
  };

  let lightPhase = 0;
  const lights = (
    parent: THREE.Object3D,
    points: ReadonlyArray<readonly [number, number, number]>,
    count: number
  ): void => {
    const curve = new THREE.CatmullRomCurve3(
      points.map((p) => new THREE.Vector3(p[0], p[1], p[2]))
    );
    const tubeGeo = trackGeo(new THREE.TubeGeometry(curve, points.length * 10, 0.009, 5));
    add(parent, tubeGeo, 0x66532c, 0, 0, 0, false);

    for (let i = 0; i < count; i += 1) {
      const pt = curve.getPointAt((i + 0.5) / count);
      const bulb = ball(parent, bulbMat, pt.x, pt.y - 0.03, pt.z, 0.028, 0.042, 0.028, lowBallGeo);
      bulb.castShadow = false;
      bulb.receiveShadow = false;
      const sprite = new THREE.Sprite(glowMat);
      sprite.position.set(pt.x, pt.y - 0.03, pt.z);
      sprite.scale.setScalar(0.24);
      sprite.userData.phase = (lightPhase += 0.73) % (Math.PI * 2);
      parent.add(sprite);
      glowSprites.push(sprite);
    }
  };

  const applyClayGrain = () => {
    for (const m of matCache.values()) {
      m.bumpMap = textures.clayNoise;
      m.bumpScale = 0.0042;
      m.roughness = 0.74;
      m.needsUpdate = true;
    }
  };

  const dispose = () => {
    for (const geo of extraGeos) geo.dispose();
    for (const m of extraMats) m.dispose();
    for (const m of matCache.values()) m.dispose();
  };

  return {
    textures,
    ballGeo,
    lowBallGeo,
    cubeGeo,
    loopGeo,
    starGeo,
    heartGeo,
    goldMat,
    bulbMat,
    glowMat,
    auraMat,
    selectedAuraMat,
    glassMat,
    snowMat,
    glowSprites,
    starMeshes,
    smokePuffs,
    auroraMesh: null,
    mat,
    makeMat,
    add,
    ball,
    box,
    cyl,
    group,
    bow,
    lights,
    trackGeo,
    trackMat,
    applyClayGrain,
    dispose,
  };
}
