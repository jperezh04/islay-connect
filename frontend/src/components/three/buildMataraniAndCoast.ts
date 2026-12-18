import * as THREE from "three";

export interface MataraniAndCoastRefs {
  group: THREE.Group;
  mataraniShip: THREE.Group;
  highwayPulses: { mesh: THREE.Mesh; curve: THREE.CatmullRomCurve3; offset: number; speed: number }[];
}

/**
 * Construye los dos extremos territoriales reales que rodean a Mollendo (orden NO → SE):
 * 1. NOROESTE (x = -23): Puerto de Matarani (TISUR — OPERATIVO HOY, ~14 km NO de Mollendo)
 *    con espigón industrial, silos/almacenes minerales, grúa portuaria activa y Caleta de Catarindo.
 * 2. SURESTE MEDIO (x = +10): Santuario Nacional Lagunas de Mejía (~15 km SE) y parcelas verdes
 *    del Valle de Tambo (Cocachacra / Deán Valdivia / Punta de Bombón).
 * 3. Carretera Costanera + arcos de articulación ACTIVA HOY (Mollendo ↔ Matarani).
 */
export function buildMataraniAndCoast(): MataraniAndCoastRefs {
  const group = new THREE.Group();
  const highwayPulses: { mesh: THREE.Mesh; curve: THREE.CatmullRomCurve3; offset: number; speed: number }[] = [];

  const rockMat = new THREE.MeshStandardMaterial({ color: 0x6b6055, roughness: 0.94, flatShading: true });
  const sandMat = new THREE.MeshStandardMaterial({ color: 0xc8b79e, roughness: 0.92 });
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0xdad5cc, roughness: 0.78 });
  const siloMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55, metalness: 0.25 });
  const craneTealMat = new THREE.MeshStandardMaterial({ color: 0x0f5c58, roughness: 0.55, metalness: 0.3 });
  const accentAmberMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.55 });
  const valleyGreen1 = new THREE.MeshStandardMaterial({ color: 0x2e7d52, roughness: 0.88 });
  const valleyGreen2 = new THREE.MeshStandardMaterial({ color: 0x4b945c, roughness: 0.88 });
  const lagoonMat = new THREE.MeshStandardMaterial({ color: 0x15858c, roughness: 0.25, metalness: 0.15 });
  const reedMat = new THREE.MeshStandardMaterial({ color: 0x1b5e43, roughness: 0.92 });
  const hillMat = new THREE.MeshStandardMaterial({ color: 0xc2ae91, roughness: 0.96, flatShading: true });
  const hillDarkMat = new THREE.MeshStandardMaterial({ color: 0x8d7b67, roughness: 0.96, flatShading: true });

  // ================= 0. CORDILLERA COSTERA DE ISLAY (FONDO CONTINUO NO → SE) =================
  const ridgeSpecs: [number, number, number, number, number, number, boolean][] = [
    [-26, 2.2, -13.5, 10, 3.8, 6.2, true],
    [-15, 2.5, -14.2, 11, 4.2, 6.5, false],
    [-2, 2.1, -14.5, 12, 3.5, 6.4, true],
    [11, 2.4, -14.0, 12, 4.0, 6.5, false],
    [24, 2.8, -13.6, 13, 4.6, 7.0, true],
  ];
  for (const [x, y, z, sx, sy, sz, dark] of ridgeSpecs) {
    const hill = new THREE.Mesh(
      new THREE.ConeGeometry(1, 1, 6),
      dark ? hillDarkMat : hillMat
    );
    hill.position.set(x, y, z);
    hill.scale.set(sx, sy, sz);
    hill.rotation.y = x * 0.15;
    hill.receiveShadow = true;
    group.add(hill);
  }

  // Plataforma costera base continua NO → SE
  const coastBase = new THREE.Mesh(new THREE.BoxGeometry(62, 0.55, 11), sandMat);
  coastBase.position.set(1, -0.02, -5.8);
  coastBase.receiveShadow = true;
  group.add(coastBase);

  // Carretera Costanera (Matarani → Mollendo → Mejía → Punta de Bombón / Corío)
  const highway = new THREE.Mesh(new THREE.BoxGeometry(54, 0.08, 0.72), roadMat);
  highway.position.set(0.5, 0.3, -6.4);
  group.add(highway);

  // ================= 1. PUERTO DE MATARANI (TISUR — OPERATIVO HOY, NOROESTE x = -22) =================
  const matarani = new THREE.Group();
  matarani.position.set(-22.5, 0, -1.5);

  // Acantilado e islote protector de Matarani
  const islote = new THREE.Mesh(new THREE.DodecahedronGeometry(1.7, 1), rockMat);
  islote.position.set(-3.2, 0.65, 4.2);
  islote.scale.set(1.5, 0.75, 1.1);
  islote.castShadow = true;
  matarani.add(islote);

  // Rompeolas + muelle operativo TISUR (forma L robusta)
  const pierMain = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.75, 3.0), concreteMat);
  pierMain.position.set(0, 0.36, 0.2);
  pierMain.castShadow = true;
  pierMain.receiveShadow = true;
  matarani.add(pierMain);

  const pierArm = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.75, 5.4), concreteMat);
  pierArm.position.set(-2.5, 0.36, 3.4);
  pierArm.castShadow = true;
  matarani.add(pierArm);

  // Almacenes de concentrado mineral / silos característicos de Matarani
  for (let i = 0; i < 3; i++) {
    const silo = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 1.9, 10), siloMat);
    silo.position.set(-2.2 + i * 1.6, 1.65, -2.5);
    silo.castShadow = true;
    matarani.add(silo);
  }
  const warehouse = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.35, 2.0), siloMat);
  warehouse.position.set(2.0, 1.4, -2.6);
  warehouse.castShadow = true;
  matarani.add(warehouse);

  // Faja / grúa shiploader portuaria operativa en Matarani
  const craneBase = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.0, 0.9), craneTealMat);
  craneBase.position.set(1.4, 1.7, 0.8);
  craneBase.castShadow = true;
  const craneBoom = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 3.4), accentAmberMat);
  craneBoom.position.set(1.4, 2.55, 2.0);
  craneBoom.castShadow = true;
  matarani.add(craneBase, craneBoom);

  // Buque granelero / portacontenedores atracado HOY en Matarani
  const mataraniShip = new THREE.Group();
  const mHull = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 0.52, 4.0),
    new THREE.MeshStandardMaterial({ color: 0x0b2545, roughness: 0.65 })
  );
  mHull.position.y = 0.26;
  mHull.castShadow = true;
  const mCabin = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.85, 0.7), siloMat);
  mCabin.position.set(0, 0.88, -1.35);
  const mCargo = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.45, 2.0), accentAmberMat);
  mCargo.position.set(0, 0.7, 0.4);
  mataraniShip.add(mHull, mCabin, mCargo);
  mataraniShip.position.set(1.3, 0.08, 3.3);
  mataraniShip.rotation.y = Math.PI / 2;
  matarani.add(mataraniShip);

  // Indicador verde "OPERATIVO HOY" flotando sobre Matarani
  const activeBeacon = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 0),
    new THREE.MeshBasicMaterial({ color: 0x10b981 })
  );
  activeBeacon.position.set(0.4, 3.9, 0);
  matarani.add(activeBeacon);

  group.add(matarani);

  // ================= 2. CALETA DE CATARINDO (entre Matarani y Mollendo, x = -13.5) =================
  const catarindoCove = new THREE.Mesh(
    new THREE.CylinderGeometry(2.4, 2.4, 0.14, 12, 1, false, 0, Math.PI),
    lagoonMat
  );
  catarindoCove.position.set(-13.2, 0.16, -0.4);
  catarindoCove.rotation.y = Math.PI;
  group.add(catarindoCove);

  // ================= 3. LAGUNAS DE MEJÍA + VALLE DE TAMBO (SURESTE MEDIO, x = +10) =================
  const valleyGroup = new THREE.Group();
  valleyGroup.position.set(9.8, 0.26, -3.2);

  // Parcelas agrícolas verdes del Valle de Tambo (arroz, ajo, caña, papa)
  const parcelSpecs: [number, number, number, number, boolean][] = [
    [-2.4, -2.2, 3.2, 2.2, true],
    [1.1, -2.2, 3.2, 2.2, false],
    [-2.4, 0.3, 3.0, 2.0, false],
    [1.2, 0.3, 3.4, 2.0, true],
  ];
  for (const [px, pz, pw, pd, alt] of parcelSpecs) {
    const field = new THREE.Mesh(
      new THREE.BoxGeometry(pw, 0.12, pd),
      alt ? valleyGreen1 : valleyGreen2
    );
    field.position.set(px, 0.05, pz);
    field.receiveShadow = true;
    valleyGroup.add(field);
  }

  // Espejos de agua del Santuario Nacional Lagunas de Mejía (cerca de la playa)
  const lag1 = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.5, 0.09, 10), lagoonMat);
  lag1.scale.set(1.4, 1, 0.72);
  lag1.position.set(-1.3, 0.08, 2.5);
  const lag2 = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.15, 0.09, 10), lagoonMat);
  lag2.scale.set(1.3, 1, 0.78);
  lag2.position.set(1.7, 0.08, 2.9);
  valleyGroup.add(lag1, lag2);

  // Totorales / vegetación costera alrededor de las lagunas
  const reedPositions: [number, number][] = [
    [-2.9, 2.3], [-0.1, 2.0], [0.4, 3.2], [2.8, 2.4], [1.4, 1.8],
  ];
  for (const [rx, rz] of reedPositions) {
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.55, 5), reedMat);
    tuft.position.set(rx, 0.32, rz);
    valleyGroup.add(tuft);
  }
  group.add(valleyGroup);

  // ================= 4. FLUJOS COMERCIALES ACTIVOS HOY: MOLLENDO (CENTRO) → MATARANI (NO) =================
  const activeRouteA = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4.5, 3.8, -3.5), // Mollendo centro
    new THREE.Vector3(-13.2, 7.2, -2.8),
    new THREE.Vector3(-21.5, 2.8, -1.2), // Matarani TISUR
  ]);
  const activeRouteB = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.5, 3.6, -4.2), // Casonas / MYPES Mollendo
    new THREE.Vector3(-11.8, 6.0, -4.6),
    new THREE.Vector3(-21.0, 2.2, -3.2), // Zona logística Matarani
  ]);

  const activeTubeMat = new THREE.MeshBasicMaterial({
    color: 0x0f5c58,
    transparent: true,
    opacity: 0.55,
  });
  group.add(new THREE.Mesh(new THREE.TubeGeometry(activeRouteA, 28, 0.055, 6, false), activeTubeMat));
  group.add(new THREE.Mesh(new THREE.TubeGeometry(activeRouteB, 28, 0.05, 6, false), activeTubeMat));

  [activeRouteA, activeRouteB].forEach((curve, idx) => {
    for (let p = 0; p < 2; p++) {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 10, 10),
        new THREE.MeshBasicMaterial({ color: p === 0 ? 0x10b981 : 0xc85a32 })
      );
      group.add(mesh);
      highwayPulses.push({
        mesh,
        curve,
        offset: idx * 0.3 + p * 0.5,
        speed: 0.19,
      });
    }
  });

  return { group, mataraniShip, highwayPulses };
}
