import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

const HINGE = {
  left: new THREE.Vector3(-0.478, 0, 0.09),
  mid: new THREE.Vector3(-0.152, 0, 0.09),
  right: new THREE.Vector3(0.478, 0, 0.09)
};

const ZONES = [
  { key: 'left', x0: -0.48, x1: -0.155 },
  { key: 'mid', x0: -0.155, x1: 0.155 },
  { key: 'right', x0: 0.155, x1: 0.48 }
];

const SWING = { left: 1.15, mid: -1.15, right: -1.15 };

function splitCabinet(mesh) {
  const g = mesh.geometry;
  if (!g.attributes.normal) g.computeVertexNormals();
  const pos = g.attributes.position;
  const ix = g.index;
  const n = pos.count;
  const nt = ix.count / 3;

  const Z = new Float32Array(n);
  for (let i = 0; i < n; i++) Z[i] = pos.getZ(i);

  const buckets = { left: [], mid: [], right: [], body: [] };

  for (let t = 0; t < nt; t++) {
    const a = ix.array[t * 3], b = ix.array[t * 3 + 1], c = ix.array[t * 3 + 2];
    let key = 'body';
    if (Z[a] > 0.02 && Z[b] > 0.02 && Z[c] > 0.02) {
      const cx = (pos.getX(a) + pos.getX(b) + pos.getX(c)) / 3;
      const cy = (pos.getY(a) + pos.getY(b) + pos.getY(c)) / 3;
      if (cy >= -0.44 && cy <= 0.44) {
        for (const z of ZONES) {
          if (cx >= z.x0 && cx <= z.x1) { key = z.key; break; }
        }
      }
    }
    buckets[key].push(a, b, c);
  }

  const build = (idx) => {
    const ng = new THREE.BufferGeometry();
    ng.setAttribute('position', pos);
    ng.setAttribute('normal', g.attributes.normal);
    if (g.attributes.uv) ng.setAttribute('uv', g.attributes.uv);
    ng.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1));
    ng.computeBoundingSphere();
    return ng;
  };

  const mat = mesh.material;
  const root = new THREE.Group();
  root.name = 'cabinet2';

  const body = new THREE.Mesh(build(buckets.body), mat);
  body.castShadow = body.receiveShadow = true;
  root.add(body);

  const doors = {};
  for (const key of ['left', 'mid', 'right']) {
    const pivot = new THREE.Group();
    pivot.position.copy(HINGE[key]);
    const leaf = new THREE.Mesh(build(buckets[key]), mat);
    leaf.position.copy(HINGE[key]).multiplyScalar(-1);
    leaf.castShadow = leaf.receiveShadow = true;
    pivot.add(leaf);
    pivot.userData = { angle: 0, target: 0, closed: 0, open: SWING[key], isDoor: true, key };
    root.add(pivot);
    doors[key] = pivot;
  }

  return {
    root, doors, body,
    counts: {
      left: buckets.left.length / 3,
      mid: buckets.mid.length / 3,
      right: buckets.right.length / 3,
      body: buckets.body.length / 3
    }
  };
}

export async function loadCabinet2(url) {
  const loader = new GLTFLoader();
  const draco = new DRACOLoader();
  draco.setDecoderPath('https://unpkg.com/three@0.180.0/examples/jsm/libs/draco/');
  loader.setDRACOLoader(draco);

  const gltf = await new Promise((resolve, reject) => {
    loader.load(url, resolve, undefined, reject);
  });

  let mesh = null;
  gltf.scene.traverse(o => { if (o.isMesh && !mesh) mesh = o; });
  if (!mesh) throw new Error('В cabinet2.glb нет меша');

  return splitCabinet(mesh);
}

export { splitCabinet, HINGE, SWING, ZONES };
