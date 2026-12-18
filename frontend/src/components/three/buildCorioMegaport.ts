import * as THREE from "three";

export interface CorioRefs {
  group: THREE.Group;
  trolleys: THREE.Mesh[];
  ships: THREE.Group[];
  flowPackets: { mesh: THREE.Mesh; curve: THREE.CatmullRomCurve3; offset: number; speed: number }[];
  wireframeOverlay: THREE.LineSegments;
}

/**
 * Construye la proyección conceptual 3D del futuro Megapuerto de Corío en su ubicación
 * geográfica real (SURESTE de Mollendo, zona Punta de Bombón, x = +23.5):
 * - Muelle rompeolas curvo en U fiel a las imágenes oficiales con borde wireframe cian.
 * - 6 grúas pórtico STS amarillas con carros en movimiento + patios de contenedores InstancedMesh.
 * - Buques portacontenedores de casco rojo/oscuro.
 * - 3 arcos proyectados (120 + 100 + 80 = 300) saliendo desde MOLLENDO CENTRO hacia CORÍO (SE).
 */
export function buildCorioMegaport(): CorioRefs {
  const group = new THREE.Group();
  const trolleys: THREE.Mesh[] = [];
  const ships: THREE.Group[] = [];
  const flowPackets: { mesh: THREE.Mesh; curve: THREE.CatmullRomCurve3; offset: number; speed: number }[] = [];

  const concreteMat = new THREE.MeshStandardMaterial({ color: 0xe6e2da, roughness: 0.78 });
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.88 });
  const craneYellowMat = new THREE.MeshStandardMaterial({ color: 0xc9a82b, roughness: 0.55, metalness: 0.25 });
  const craneSteelMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.5, metalness: 0.35 });
  const hullRedMat = new THREE.MeshStandardMaterial({ color: 0xb93829, roughness: 0.65 });
  const hullDarkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
  const whiteCabinMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });

  // MUELLE CURVO EN U (Punta de Bombón / Corío, extremo SURESTE x = +23.5)
  const portCenter = new THREE.Group();
  portCenter.position.set(23.5, 0, 1.8);
  portCenter.scale.setScalar(0.86);

  const uShape = new THREE.Shape();
  uShape.moveTo(-10.5, -8.2);
  uShape.lineTo(10.5, -8.2);
  uShape.lineTo(10.5, 6.2);
  uShape.quadraticCurveTo(10.5, 9.8, 6.6, 9.8);
  uShape.lineTo(-6.6, 9.8);
  uShape.quadraticCurveTo(-10.5, 9.8, -10.5, 6.2);
  uShape.lineTo(-10.5, -8.2);

  const basinHole = new THREE.Path();
  basinHole.moveTo(-6.8, -5.8);
  basinHole.lineTo(6.8, -5.8);
  basinHole.lineTo(6.8, 4.8);
  basinHole.quadraticCurveTo(6.8, 6.2, 5.2, 6.2);
  basinHole.lineTo(-5.2, 6.2);
  basinHole.quadraticCurveTo(-6.8, 6.2, -6.8, 4.8);
  basinHole.lineTo(-6.8, -5.8);
  uShape.holes.push(basinHole);

  const pierGeo = new THREE.ExtrudeGeometry(uShape, {
    depth: 0.72,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.12,
    bevelThickness: 0.1,
  });
  pierGeo.rotateX(Math.PI / 2);

  const pierMesh = new THREE.Mesh(pierGeo, concreteMat);
  pierMesh.position.y = 0.78;
  pierMesh.castShadow = true;
  pierMesh.receiveShadow = true;
  portCenter.add(pierMesh);

  const wireframeOverlay = new THREE.LineSegments(
    new THREE.EdgesGeometry(pierGeo, 28),
    new THREE.LineBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.88 })
  );
  wireframeOverlay.position.y = 0.8;
  portCenter.add(wireframeOverlay);

  const leftRoad = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 15.2), roadMat);
  leftRoad.position.set(-9.4, 0.82, 0.2);
  const rightRoad = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 15.2), roadMat);
  rightRoad.position.set(9.4, 0.82, 0.2);
  const frontRoad = new THREE.Mesh(new THREE.BoxGeometry(17.8, 0.06, 0.95), roadMat);
  frontRoad.position.set(0, 0.82, 8.6);
  const backRoad = new THREE.Mesh(new THREE.BoxGeometry(20.0, 0.06, 0.9), roadMat);
  backRoad.position.set(0, 0.82, -7.2);
  portCenter.add(leftRoad, rightRoad, frontRoad, backRoad);

  // Patios de contenedores en 1 solo InstancedMesh
  const containerPositions: [number, number, number, number][] = [];
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 2; c++) {
      const levels = 1 + ((r + c) % 3);
      for (let l = 0; l < levels; l++) {
        containerPositions.push([-8.5 + c * 0.78, 1.02 + l * 0.34, -4.4 + r * 1.18, 0]);
      }
    }
  }
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 2; c++) {
      const levels = 1 + ((r * 2 + c) % 3);
      for (let l = 0; l < levels; l++) {
        containerPositions.push([7.7 + c * 0.78, 1.02 + l * 0.34, -4.4 + r * 1.18, 0]);
      }
    }
  }
  for (let c = 0; c < 11; c++) {
    const levels = 1 + (c % 2);
    for (let l = 0; l < levels; l++) {
      containerPositions.push([-5.2 + c * 1.04, 1.02 + l * 0.34, 7.2, Math.PI / 2]);
    }
  }

  const containerGeo = new THREE.BoxGeometry(0.62, 0.32, 0.98);
  const containerMat = new THREE.MeshStandardMaterial({ roughness: 0.6 });
  const containersInst = new THREE.InstancedMesh(containerGeo, containerMat, containerPositions.length);
  containersInst.castShadow = true;
  containersInst.receiveShadow = true;

  const palette = [
    new THREE.Color(0x0b2545),
    new THREE.Color(0xc85a32),
    new THREE.Color(0x0f5c58),
    new THREE.Color(0xd99b26),
    new THREE.Color(0x06b6d4),
    new THREE.Color(0x475569),
  ];
  const dummy = new THREE.Object3D();
  containerPositions.forEach(([x, y, z, rot], i) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, rot, 0);
    dummy.updateMatrix();
    containersInst.setMatrixAt(i, dummy.matrix);
    containersInst.setColorAt(i, palette[i % palette.length]);
  });
  containersInst.instanceMatrix.needsUpdate = true;
  if (containersInst.instanceColor) containersInst.instanceColor.needsUpdate = true;
  portCenter.add(containersInst);

  // Grúas pórtico STS amarillas
  const addStsCrane = (x: number, z: number, rotY: number) => {
    const crane = new THREE.Group();
    const legGeo = new THREE.BoxGeometry(0.14, 2.5, 0.14);
    for (const [lx, lz] of [[-0.55, -0.45], [0.55, -0.45], [-0.55, 0.45], [0.55, 0.45]]) {
      const leg = new THREE.Mesh(legGeo, craneYellowMat);
      leg.position.set(lx, 1.25, lz);
      leg.castShadow = true;
      crane.add(leg);
    }
    const crossBar = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.16, 1.05), craneYellowMat);
    crossBar.position.set(0, 1.55, 0);
    const boom = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.16, 0.24), craneYellowMat);
    boom.position.set(0.75, 2.38, 0);
    boom.castShadow = true;
    const apex = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.9, 4), craneSteelMat);
    apex.position.set(0, 2.9, 0);
    apex.rotation.y = Math.PI / 4;

    const trolley = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.34), craneSteelMat);
    trolley.position.set(1.2, 2.22, 0);
    trolley.userData = { baseX: 1.2, phase: x + z };
    crane.add(crossBar, boom, apex, trolley);
    trolleys.push(trolley);

    crane.position.set(x, 0.8, z);
    crane.rotation.y = rotY;
    portCenter.add(crane);
  };

  addStsCrane(-6.8, -2.5, 0);
  addStsCrane(-6.8, 0.8, 0);
  addStsCrane(-6.8, 3.8, 0);
  addStsCrane(6.8, -2.2, Math.PI);
  addStsCrane(6.8, 1.2, Math.PI);
  addStsCrane(6.8, 4.0, Math.PI);

  // Buques portacontenedores
  const buildShip = (redHull: boolean, scale = 1.0): THREE.Group => {
    const ship = new THREE.Group();
    const hull = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.55, 5.2),
      redHull ? hullRedMat : hullDarkMat
    );
    hull.position.y = 0.28;
    hull.castShadow = true;
    ship.add(hull);

    const bow = new THREE.Mesh(
      new THREE.ConeGeometry(0.85, 1.4, 4),
      redHull ? hullRedMat : hullDarkMat
    );
    bow.rotation.x = Math.PI / 2;
    bow.rotation.y = Math.PI / 4;
    bow.scale.set(1.22, 1, 0.45);
    bow.position.set(0, 0.28, 3.1);
    ship.add(bow);

    const bridge = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.05, 0.8), whiteCabinMat);
    bridge.position.set(0, 1.02, -1.75);
    bridge.castShadow = true;
    ship.add(bridge);

    for (let r = 0; r < 4; r++) {
      const stack = new THREE.Mesh(
        new THREE.BoxGeometry(1.18, 0.55 + (r % 2) * 0.22, 0.85),
        new THREE.MeshStandardMaterial({
          color: palette[(r + (redHull ? 1 : 3)) % palette.length],
          roughness: 0.6,
        })
      );
      stack.position.set(0, 0.82, -0.6 + r * 0.98);
      stack.castShadow = true;
      ship.add(stack);
    }

    ship.scale.setScalar(scale);
    return ship;
  };

  const ship1 = buildShip(true, 1.02);
  ship1.position.set(-4.6, 0.08, 0.8);
  ship1.userData = { baseZ: 0.8, amp: 0.14, speed: 0.7, phase: 0 };
  portCenter.add(ship1);
  ships.push(ship1);

  const ship2 = buildShip(false, 0.96);
  ship2.position.set(4.5, 0.08, -0.6);
  ship2.rotation.y = Math.PI;
  ship2.userData = { baseZ: -0.6, amp: 0.12, speed: 0.65, phase: 1.8 };
  portCenter.add(ship2);
  ships.push(ship2);

  const ship3 = buildShip(true, 1.05);
  ship3.position.set(-4.6, 0.08, 14.5);
  ship3.rotation.y = Math.PI * 0.58;
  ship3.userData = { baseZ: 14.5, amp: 0.45, speed: 0.45, phase: 0.9 };
  portCenter.add(ship3);
  ships.push(ship3);

  group.add(portCenter);

  // ARCOS DE ARTICULACIÓN COLABORATIVA (MOLLENDO CENTRO + VALLE DE TAMBO → HORIZONTE CORÍO)
  const arcOrigins: [THREE.Vector3, number][] = [
    [new THREE.Vector3(-4.3, 3.9, -4.4), 0x0b2545], // Proveedor Mollendo 120
    [new THREE.Vector3(-1.3, 3.9, -4.6), 0x0f5c58], // Proveedor Mollendo 100
    [new THREE.Vector3(1.7, 3.9, -4.3), 0xc85a32],  // Proveedor Islay/Mejía 80
  ];
  const targetPoint = new THREE.Vector3(17.5, 2.1, 1.8);

  arcOrigins.forEach(([start, colorHex], idx) => {
    const mid = new THREE.Vector3(
      (start.x + targetPoint.x) * 0.5,
      8.0 + idx * 1.1,
      (start.z + targetPoint.z) * 0.5 + 1.2
    );
    const curve = new THREE.CatmullRomCurve3([start, mid, targetPoint]);
    const tubeMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.5,
    });
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.055, 6, false), tubeMat));

    for (let p = 0; p < 2; p++) {
      const packet = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 10, 10),
        new THREE.MeshBasicMaterial({ color: p === 0 ? 0x06b6d4 : colorHex })
      );
      group.add(packet);
      flowPackets.push({
        mesh: packet,
        curve,
        offset: idx * 0.25 + p * 0.5,
        speed: 0.15 + idx * 0.02,
      });
    }
  });

  return { group, trolleys, ships, flowPackets, wireframeOverlay };
}
