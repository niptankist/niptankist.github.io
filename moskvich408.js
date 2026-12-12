import * as THREE from 'three';

const mats = {
  paint: new THREE.MeshPhysicalMaterial({
    color: 0xb52f22, roughness: 0.32, metalness: 0.18,
    clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.7
  }),
  paintDark: new THREE.MeshStandardMaterial({ color: 0x6f1a12, roughness: 0.5, metalness: 0.25 }),
  chrome: new THREE.MeshStandardMaterial({ color: 0xdde1e6, roughness: 0.1, metalness: 1, envMapIntensity: 2.4 }),
  chromeDull: new THREE.MeshStandardMaterial({ color: 0xa7acb3, roughness: 0.28, metalness: 0.95 }),
  glass: new THREE.MeshPhysicalMaterial({
    color: 0x1b2734, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.72,
    envMapIntensity: 2.6, side: THREE.DoubleSide
  }),
  lamp: new THREE.MeshPhysicalMaterial({
    color: 0xf2f7fb, roughness: 0.05, metalness: 0.2, clearcoat: 1,
    emissive: 0x2a3a4a, emissiveIntensity: 0.5
  }),
  amber: new THREE.MeshStandardMaterial({
    color: 0xf59422, roughness: 0.22, metalness: 0.3, emissive: 0x6b3d00, emissiveIntensity: 0.45
  }),
  tail: new THREE.MeshPhysicalMaterial({ color: 0x8b120e, roughness: 0.12, metalness: 0.15, clearcoat: 1 }),
  rubber: new THREE.MeshStandardMaterial({ color: 0x171717, roughness: 0.95, metalness: 0 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.65, metalness: 0.25 }),
  plate: new THREE.MeshStandardMaterial({ color: 0x0c0c0c, roughness: 0.45, metalness: 0.2 })
};

const BODY_DEPTH = 1.38;
const HALF = BODY_DEPTH / 2;
const SIDE = HALF + 0.05;

function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function box(w, h, d, mat, x, y, z) {
  return mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
}

function cyl(rt, rb, h, seg, mat, x, y, z) {
  return mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z);
}

function polyShape(points) {
  const s = new THREE.Shape();
  s.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) s.lineTo(points[i][0], points[i][1]);
  s.closePath();
  return s;
}

function expand(points, k) {
  const cx = points.reduce((a, p) => a + p[0], 0) / points.length;
  const cy = points.reduce((a, p) => a + p[1], 0) / points.length;
  return points.map(p => [cx + (p[0] - cx) * k, cy + (p[1] - cy) * k]);
}

function buildBody() {
  const s = new THREE.Shape();
  s.moveTo(-1.98, 0.34);
  s.lineTo(1.84, 0.34);
  s.quadraticCurveTo(2.02, 0.36, 2.05, 0.50);
  s.lineTo(2.06, 0.62);
  s.quadraticCurveTo(2.03, 0.75, 1.86, 0.79);
  s.lineTo(1.12, 0.845);
  s.quadraticCurveTo(0.98, 0.86, 0.88, 0.875);
  s.lineTo(0.36, 1.34);
  s.quadraticCurveTo(0.28, 1.40, 0.14, 1.40);
  s.lineTo(-0.60, 1.40);
  s.quadraticCurveTo(-0.74, 1.40, -0.84, 1.34);
  s.lineTo(-1.30, 0.96);
  s.lineTo(-1.90, 0.935);
  s.quadraticCurveTo(-2.03, 0.93, -2.05, 0.79);
  s.lineTo(-2.05, 0.50);
  s.quadraticCurveTo(-2.02, 0.36, -1.98, 0.34);

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: BODY_DEPTH, bevelEnabled: true, bevelThickness: 0.045,
    bevelSize: 0.035, bevelSegments: 2, curveSegments: 10
  });
  geo.translate(0, 0, -HALF);
  geo.computeVertexNormals();
  return mesh(geo, mats.paint);
}

function buildSideGlass(side) {
  const g = new THREE.Group();
  const panes = [
    [[0.80, 0.955], [0.46, 1.30], [0.02, 1.31], [0.02, 0.955]],
    [[-0.06, 0.955], [-0.06, 1.31], [-0.56, 1.31], [-0.72, 0.965]]
  ];
  const out = side * SIDE;

  panes.forEach(pts => {
    const body = mesh(new THREE.ShapeGeometry(polyShape(expand(pts, 1.06))), mats.paintDark);
    body.position.z = out;
    body.castShadow = false;
    g.add(body);

    const glass = mesh(new THREE.ShapeGeometry(polyShape(pts)), mats.glass);
    glass.position.z = out + side * 0.012;
    glass.castShadow = false;
    g.add(glass);
  });

  return g;
}

function buildWheel(x, z) {
  const g = new THREE.Group();
  const R = 0.325;
  const out = Math.sign(z);

  const tire = cyl(R, R, 0.205, 32, mats.rubber, 0, 0, 0);
  tire.rotation.x = Math.PI / 2;
  g.add(tire);

  const sidewall = cyl(R * 0.97, R * 0.97, 0.215, 32, mats.rubber, 0, 0, 0);
  sidewall.rotation.x = Math.PI / 2;
  g.add(sidewall);

  const hub = cyl(0.19, 0.19, 0.022, 28, mats.chrome, 0, 0, out * 0.106);
  hub.rotation.x = Math.PI / 2;
  g.add(hub);

  const ring = mesh(new THREE.TorusGeometry(0.19, 0.011, 8, 30), mats.chrome, 0, 0, out * 0.114);
  g.add(ring);

  const groove = mesh(new THREE.TorusGeometry(0.125, 0.008, 6, 26), mats.dark, 0, 0, out * 0.117);
  g.add(groove);

  const dome = mesh(new THREE.SphereGeometry(0.05, 16, 12), mats.chromeDull, 0, 0, out * 0.122);
  dome.scale.z = 0.5;
  g.add(dome);

  g.position.set(x, R, z);
  return g;
}

function buildArch(x, z) {
  const arch = mesh(new THREE.TorusGeometry(0.35, 0.018, 8, 26, Math.PI), mats.paintDark, x, 0.325, z);
  arch.castShadow = false;
  return arch;
}

function buildFront() {
  const g = new THREE.Group();

  g.add(box(0.06, 0.30, 1.10, mats.dark, 2.04, 0.655, 0));

  g.add(box(0.05, 0.032, 1.16, mats.chrome, 2.075, 0.812, 0));
  g.add(box(0.05, 0.032, 1.16, mats.chrome, 2.075, 0.498, 0));
  g.add(box(0.05, 0.345, 0.032, mats.chrome, 2.075, 0.655, 0.564));
  g.add(box(0.05, 0.345, 0.032, mats.chrome, 2.075, 0.655, -0.564));

  for (let i = -8; i <= 8; i++) {
    g.add(box(0.012, 0.26, 0.011, mats.chromeDull, 2.072, 0.655, i * 0.058));
  }

  [[0.45, 0.105], [-0.45, 0.105], [0.265, 0.068], [-0.265, 0.068]].forEach(([z, r]) => {
    const bezel = mesh(new THREE.TorusGeometry(r + 0.02, 0.012, 8, 28), mats.chrome, 2.088, 0.66, z);
    bezel.rotation.y = Math.PI / 2;
    g.add(bezel);

    const lens = cyl(r, r, 0.032, 26, mats.lamp, 2.082, 0.66, z);
    lens.rotation.z = Math.PI / 2;
    g.add(lens);
  });

  [-0.635, 0.635].forEach(z => {
    g.add(box(0.045, 0.075, 0.15, mats.amber, 2.06, 0.435, z));
  });

  g.add(box(0.105, 0.115, 1.44, mats.chrome, 2.085, 0.40, 0));
  [-0.715, 0.715].forEach(z => {
    const end = mesh(new THREE.SphereGeometry(0.055, 14, 10), mats.chrome, 2.085, 0.40, z);
    end.scale.set(1, 1, 0.85);
    g.add(end);
  });
  [-0.34, 0.34].forEach(z => {
    g.add(box(0.13, 0.20, 0.06, mats.chrome, 2.115, 0.44, z));
  });

  g.add(box(0.025, 0.115, 0.40, mats.plate, 2.115, 0.285, 0));
  g.add(box(0.85, 0.018, 0.028, mats.chromeDull, 1.50, 0.80, 0));

  return g;
}

function buildRear() {
  const g = new THREE.Group();

  [-0.57, 0.57].forEach(z => {
    g.add(box(0.03, 0.175, 0.20, mats.chrome, -2.055, 0.715, z));
    g.add(box(0.045, 0.145, 0.155, mats.tail, -2.07, 0.715, z));
    g.add(box(0.04, 0.05, 0.11, mats.amber, -2.065, 0.60, z));
  });

  g.add(box(0.06, 0.24, 0.46, mats.dark, -2.06, 0.63, 0));

  g.add(box(0.105, 0.115, 1.44, mats.chrome, -2.085, 0.40, 0));
  [-0.715, 0.715].forEach(z => {
    const end = mesh(new THREE.SphereGeometry(0.055, 14, 10), mats.chrome, -2.085, 0.40, z);
    end.scale.set(1, 1, 0.85);
    g.add(end);
  });

  g.add(box(0.025, 0.115, 0.40, mats.plate, -2.10, 0.285, 0));

  const emblem = cyl(0.05, 0.05, 0.02, 20, mats.chrome, -2.065, 0.80, 0);
  emblem.rotation.z = Math.PI / 2;
  g.add(emblem);

  return g;
}

function buildGlassPlates() {
  const g = new THREE.Group();

  const front = box(0.022, 0.755, 1.26, mats.glass, 0.612, 1.113, 0);
  front.rotation.z = 0.826;
  front.castShadow = false;
  g.add(front);

  const frontFrame = box(0.016, 0.80, 1.32, mats.chromeDull, 0.604, 1.106, 0);
  frontFrame.rotation.z = 0.826;
  g.add(frontFrame);

  const rear = box(0.022, 0.60, 1.18, mats.glass, -1.072, 1.157, 0);
  rear.rotation.z = 2.294;
  rear.castShadow = false;
  g.add(rear);

  const rearFrame = box(0.016, 0.64, 1.24, mats.chromeDull, -1.066, 1.151, 0);
  rearFrame.rotation.z = 2.294;
  g.add(rearFrame);

  return g;
}

function buildTrim() {
  const g = new THREE.Group();

  [-1, 1].forEach(side => {
    g.add(box(3.55, 0.028, 0.014, mats.chromeDull, -0.15, 0.612, side * (SIDE + 0.004)));
    g.add(box(3.30, 0.02, 0.012, mats.dark, -0.15, 0.398, side * (SIDE + 0.004)));

    [0.86, -0.04, -0.80].forEach(x => {
      g.add(box(0.008, 0.56, 0.01, mats.dark, x, 0.66, side * (SIDE + 0.005)));
    });

    [0.33, -0.50].forEach(x => {
      g.add(box(0.13, 0.032, 0.022, mats.chrome, x, 0.90, side * (SIDE + 0.008)));
    });

    g.add(box(0.05, 0.05, 0.045, mats.chromeDull, 0.60, 0.95, side * (SIDE + 0.03)));
    const arm = box(0.14, 0.018, 0.018, mats.chromeDull, 0.55, 0.955, side * (SIDE + 0.016));
    arm.rotation.y = side * 0.42;
    g.add(arm);
  });

  g.add(box(0.04, 0.04, 1.26, mats.chromeDull, -1.32, 0.965, 0));

  const frontLip = box(0.03, 0.03, 1.30, mats.chromeDull, 2.04, 0.775, 0);
  g.add(frontLip);

  return g;
}

function buildWipers() {
  const g = new THREE.Group();

  [0.26, -0.22].forEach(z => {
    const w = box(0.016, 0.30, 0.012, mats.dark, 0.70, 1.00, z);
    w.rotation.z = 0.826;
    g.add(w);
  });

  return g;
}

function buildPlateText() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 148;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0c0c0c';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#cfd4da';
  ctx.lineWidth = 5;
  ctx.strokeRect(7, 7, canvas.width - 14, canvas.height - 14);
  ctx.fillStyle = '#f4f4f4';
  ctx.font = 'bold 66px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('МОСКВИЧ', canvas.width / 2, canvas.height / 2 + 3);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, metalness: 0.2 });
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.395, 0.11), mat);
  plate.rotation.y = Math.PI / 2;
  plate.position.set(2.129, 0.285, 0);
  return plate;
}

export function buildMoskvich408() {
  const car = new THREE.Group();

  car.add(buildBody());
  car.add(buildSideGlass(1));
  car.add(buildSideGlass(-1));
  car.add(buildGlassPlates());
  car.add(buildFront());
  car.add(buildRear());
  car.add(buildTrim());
  car.add(buildWipers());
  car.add(buildPlateText());

  car.add(buildWheel(1.29, 0.66));
  car.add(buildWheel(1.29, -0.66));
  car.add(buildWheel(-1.27, 0.66));
  car.add(buildWheel(-1.27, -0.66));

  car.add(buildArch(1.29, 0.70));
  car.add(buildArch(1.29, -0.70));
  car.add(buildArch(-1.27, 0.70));
  car.add(buildArch(-1.27, -0.70));

  car.add(box(3.55, 0.06, 1.22, mats.dark, 0, 0.335, 0));

  car.traverse(o => {
    if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
  });

  return car;
}
