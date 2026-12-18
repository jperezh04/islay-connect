import * as THREE from "three";

export interface CastilloRefs {
  group: THREE.Group;
  beaconLight: THREE.Mesh;
  foamStrips: THREE.Mesh[];
  supplierNodes: THREE.Mesh[];
}

/**
 * Construye el CORAZÓN TERRITORIAL DE MOLLENDO ("Puerto Bravo") en el centro del corredor (x = -3):
 * - Castillo Forga (1908–1910) fiel a la foto real: fachada amarillo ocre (#DFAD26), galería
 *   columnada con arcos ojivales, proa curva hacia el Pacífico, torre central almenada y mástil blanco,
 *   sobre el promontorio rocoso que divide Playa Segunda (NO) y Playa Tercera (SE).
 * - Malecón Ratti (paseo mirador monumental con balaustradas blancas sobre el acantilado).
 * - Estación Cultural de Mollendo (antigua estación del Ferrocarril del Sur en pino oregón).
 * - Casonas Republicanas en terracota mollendina (#C85A32) con nodos colaborativos (120 / 100 / 80)
 *   y Muelle Turístico con faro activo.
 */
export function buildCastilloForga(): CastilloRefs {
  const group = new THREE.Group();
  // Posicionamos a Mollendo en el CENTRO ESTRATÉGICO del corredor Matarani (-22) ↔ Corío (+24)
  group.position.set(-2.5, 0, 0);

  const foamStrips: THREE.Mesh[] = [];
  const supplierNodes: THREE.Mesh[] = [];

  const cliffMat = new THREE.MeshStandardMaterial({ color: 0x6f6458, roughness: 0.95, flatShading: true });
  const cliffDarkMat = new THREE.MeshStandardMaterial({ color: 0x554c43, roughness: 0.95, flatShading: true });
  const sandMat = new THREE.MeshStandardMaterial({ color: 0xbcb5a8, roughness: 0.92 });
  const wetSandMat = new THREE.MeshStandardMaterial({ color: 0x999286, roughness: 0.78 });
  const stoneBaseMat = new THREE.MeshStandardMaterial({ color: 0xc9c1b2, roughness: 0.85 });
  const ochreMat = new THREE.MeshStandardMaterial({ color: 0xdfad26, roughness: 0.65 });
  const ochreTrimMat = new THREE.MeshStandardMaterial({ color: 0xcca028, roughness: 0.7 });
  const darkArchMat = new THREE.MeshStandardMaterial({ color: 0x1b1a1d, roughness: 0.9 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xd6cab8, roughness: 0.82 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.6 });
  const terracottaMat = new THREE.MeshStandardMaterial({ color: 0xc85a32, roughness: 0.72 });
  const navyMat = new THREE.MeshStandardMaterial({ color: 0x0b2545, roughness: 0.65 });
  const tealMat = new THREE.MeshStandardMaterial({ color: 0x0f5c58, roughness: 0.65 });
  const woodStationMat = new THREE.MeshStandardMaterial({ color: 0x8d5b3c, roughness: 0.78 });
  const woodPierMat = new THREE.MeshStandardMaterial({ color: 0x6b4f3a, roughness: 0.88 });

  // 1. Circuito de playas de Mollendo: Playa Segunda (izq/NO) y Playa Tercera (der/SE)
  const beach = new THREE.Mesh(new THREE.BoxGeometry(17.5, 0.42, 10.5), sandMat);
  beach.position.set(0, -0.02, 2.2);
  beach.receiveShadow = true;
  group.add(beach);

  const wetShore = new THREE.Mesh(new THREE.BoxGeometry(17.0, 0.18, 2.8), wetSandMat);
  wetShore.position.set(0, 0.03, 7.6);
  wetShore.receiveShadow = true;
  group.add(wetShore);

  // Franjas de espuma de olas sobre Playa Segunda y Tercera
  const foamMat = new THREE.MeshBasicMaterial({ color: 0xf4f9fc, transparent: true, opacity: 0.8 });
  for (let i = 0; i < 3; i++) {
    const foam = new THREE.Mesh(new THREE.BoxGeometry(15.2 - i * 1.4, 0.05, 0.36), foamMat);
    foam.position.set(0.2, 0.14, 8.6 + i * 1.15);
    foam.userData = { baseZ: foam.position.z, phase: i * 2.1 };
    group.add(foam);
    foamStrips.push(foam);
  }

  // 2. Promontorio rocoso escarpado que divide Playa Segunda y Tercera (Castillo Forga)
  const cliffGroup = new THREE.Group();
  cliffGroup.position.set(0.2, 0, 0.5);
  const rockBlocks: [number, number, number, number, number, number, boolean][] = [
    [0, 1.4, 0, 7.2, 3.1, 5.2, false],
    [-2.0, 1.2, 1.2, 3.8, 2.7, 3.2, true],
    [2.3, 1.0, 1.4, 3.6, 2.3, 3.1, true],
    [3.1, 0.65, 2.3, 2.5, 1.5, 2.3, false],
    [-3.4, 1.45, -1.0, 4.4, 3.0, 4.2, false],
    [0.4, 0.85, 2.7, 4.2, 1.8, 2.1, true],
  ];
  for (const [x, y, z, sx, sy, sz, dark] of rockBlocks) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62, 1), dark ? cliffDarkMat : cliffMat);
    rock.position.set(x, y, z);
    rock.scale.set(sx, sy, sz);
    rock.castShadow = true;
    rock.receiveShadow = true;
    cliffGroup.add(rock);
  }
  const plateau = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.55, 5.8), cliffMat);
  plateau.position.set(-0.3, 2.7, -0.2);
  plateau.receiveShadow = true;
  cliffGroup.add(plateau);
  group.add(cliffGroup);

  // 3. CASTILLO FORGA (sobre la meseta en y = 2.98)
  const castle = new THREE.Group();
  castle.position.set(0.3, 2.98, 0.5);
  castle.scale.setScalar(0.88);

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.55, 4.2), stoneBaseMat);
  plinth.position.set(0, 0.275, 0);
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  castle.add(plinth);

  const plinthBay = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.85, 0.55, 8), stoneBaseMat);
  plinthBay.position.set(3.0, 0.275, 0);
  plinthBay.castShadow = true;
  castle.add(plinthBay);

  const floor1 = new THREE.Mesh(new THREE.BoxGeometry(6.0, 1.65, 3.8), ochreMat);
  floor1.position.set(0, 1.37, 0);
  floor1.castShadow = true;
  floor1.receiveShadow = true;
  castle.add(floor1);

  const bay1 = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.66, 1.65, 8), ochreMat);
  bay1.position.set(2.9, 1.37, 0);
  bay1.castShadow = true;
  castle.add(bay1);

  const addPointedWindow = (x: number, y: number, z: number, rotY = 0, w = 0.52, h = 0.92) => {
    const winGroup = new THREE.Group();
    const rect = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.72, 0.12), darkArchMat);
    rect.position.y = -h * 0.12;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(w * 0.54, h * 0.42, 4), darkArchMat);
    tip.position.y = h * 0.34;
    tip.rotation.y = Math.PI / 4;
    winGroup.add(rect, tip);
    winGroup.position.set(x, y, z);
    winGroup.rotation.y = rotY;
    castle.add(winGroup);
  };

  // Galería columnada de arcos ojivales
  const colGeo = new THREE.CylinderGeometry(0.08, 0.09, 1.35, 6);
  const colCount = 7;
  const colsInst = new THREE.InstancedMesh(colGeo, ochreTrimMat, colCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < colCount; i++) {
    const cx = -2.55 + i * 0.65;
    dummy.position.set(cx, 1.28, 1.94);
    dummy.updateMatrix();
    colsInst.setMatrixAt(i, dummy.matrix);
    if (i < colCount - 1) {
      addPointedWindow(cx + 0.325, 1.25, 1.89, 0, 0.44, 0.95);
    }
  }
  colsInst.instanceMatrix.needsUpdate = true;
  castle.add(colsInst);

  addPointedWindow(1.8, 1.35, 1.92, 0, 0.58, 1.02);
  addPointedWindow(3.35, 1.35, 1.4, Math.PI / 5, 0.56, 1.0);
  addPointedWindow(4.42, 1.35, 0.0, Math.PI / 2, 0.56, 1.0);
  addPointedWindow(3.35, 1.35, -1.4, -Math.PI / 5, 0.56, 1.0);

  const midLedge = new THREE.Mesh(new THREE.BoxGeometry(6.35, 0.16, 4.15), roofMat);
  midLedge.position.set(0, 2.24, 0);
  castle.add(midLedge);

  const midBayLedge = new THREE.Mesh(new THREE.CylinderGeometry(1.76, 1.76, 0.16, 8), roofMat);
  midBayLedge.position.set(2.9, 2.24, 0);
  castle.add(midBayLedge);

  const balustrade1 = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.32, 0.12), stoneBaseMat);
  balustrade1.position.set(0, 2.48, 2.02);
  castle.add(balustrade1);

  const floor2 = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.45, 3.25), ochreMat);
  floor2.position.set(-0.25, 3.02, -0.1);
  floor2.castShadow = true;
  floor2.receiveShadow = true;
  castle.add(floor2);

  for (const wx of [-2.0, -0.9, 0.45, 1.65]) {
    addPointedWindow(wx, 3.05, 1.54, 0, 0.44, 0.84);
  }
  addPointedWindow(2.38, 3.05, -0.1, Math.PI / 2, 0.46, 0.84);

  const roof2 = new THREE.Mesh(new THREE.BoxGeometry(5.65, 0.2, 3.65), roofMat);
  roof2.position.set(-0.25, 3.82, -0.1);
  roof2.castShadow = true;
  castle.add(roof2);

  // Torre mirador almenada + mástil blanco
  const tower = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.85, 1.75), ochreMat);
  tower.position.set(0.05, 4.82, -0.05);
  tower.castShadow = true;
  castle.add(tower);

  addPointedWindow(-0.22, 4.85, 0.89, 0, 0.32, 0.78);
  addPointedWindow(0.32, 4.85, 0.89, 0, 0.32, 0.78);
  addPointedWindow(0.94, 4.85, -0.3, Math.PI / 2, 0.32, 0.78);
  addPointedWindow(0.94, 4.85, 0.22, Math.PI / 2, 0.32, 0.78);

  const towerCornice = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.18, 2.25), roofMat);
  towerCornice.position.set(0.05, 5.82, -0.05);
  towerCornice.castShadow = true;
  castle.add(towerCornice);

  const merlonGeo = new THREE.BoxGeometry(0.28, 0.32, 0.18);
  const merlonOffsets: [number, number, number][] = [
    [-0.78, 6.07, 0.85], [-0.24, 6.07, 0.85], [0.34, 6.07, 0.85], [0.88, 6.07, 0.85],
    [-0.78, 6.07, -0.95], [-0.24, 6.07, -0.95], [0.34, 6.07, -0.95], [0.88, 6.07, -0.95],
    [-0.86, 6.07, -0.35], [-0.86, 6.07, 0.25], [0.96, 6.07, -0.35], [0.96, 6.07, 0.25],
  ];
  for (const [mx, my, mz] of merlonOffsets) {
    const m = new THREE.Mesh(merlonGeo, ochreMat);
    m.position.set(mx, my, mz);
    castle.add(m);
  }

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 2.5, 6), whiteMat);
  mast.position.set(0.05, 7.1, -0.05);
  castle.add(mast);

  group.add(castle);

  // 4. MALECÓN RATTI (paseo monumental con balaustrada clásica blanca hacia el mar, al NO del Castillo)
  const malecon = new THREE.Group();
  malecon.position.set(-5.8, 1.55, -2.5);
  const malTerrace = new THREE.Mesh(new THREE.BoxGeometry(6.4, 2.4, 2.1), stoneBaseMat);
  malTerrace.position.y = -0.25;
  malTerrace.receiveShadow = true;
  malTerrace.castShadow = true;
  const malBalustrade = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.32, 0.18), whiteMat);
  malBalustrade.position.set(0, 1.08, 0.96);
  malecon.add(malTerrace, malBalustrade);
  group.add(malecon);

  // 5. ESTACIÓN CULTURAL DE MOLLENDO (antigua estación ferroviaria de pino oregón sobre el Malecón)
  const station = new THREE.Group();
  station.position.set(-5.6, 3.2, -4.4);
  const stBody = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.5, 2.0), woodStationMat);
  stBody.castShadow = true;
  const stRoof = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.25, 2.4), navyMat);
  stRoof.position.y = 0.88;
  stRoof.castShadow = true;
  const stClock = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.55, 0.9), terracottaMat);
  stClock.position.set(0, 1.25, 0.3);
  station.add(stBody, stRoof, stClock);
  group.add(station);

  // 6. CASONAS REPUBLICANAS DE MOLLENDO + NODOS COLABORATIVOS (120 / 100 / 80)
  const casonasSpec: [number, number, number, THREE.Material, THREE.Material][] = [
    [-1.8, 1.65, -4.4, terracottaMat, navyMat],
    [1.2, 1.65, -4.6, whiteMat, tealMat],
    [4.2, 1.65, -4.3, terracottaMat, navyMat],
  ];
  for (const [cx, cy, cz, wallM, roofM] of casonasSpec) {
    const house = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.45, 1.75), wallM);
    body.castShadow = true;
    body.receiveShadow = true;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.5, 0.72, 4), roofM);
    roof.position.y = 1.08;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    house.add(body, roof);
    house.position.set(cx, cy, cz);
    group.add(house);

    const node = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 0),
      new THREE.MeshBasicMaterial({ color: 0x06b6d4 })
    );
    node.position.set(cx, cy + 2.25, cz);
    node.userData = { baseY: cy + 2.25, phase: cx };
    group.add(node);
    supplierNodes.push(node);
  }

  // 7. Muelle Turístico de Mollendo con faro
  const pier = new THREE.Group();
  pier.position.set(-5.6, 0.72, 6.4);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.2, 5.2), woodPierMat);
  deck.castShadow = true;
  pier.add(deck);
  for (let i = 0; i < 4; i++) {
    const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.3, 6), woodPierMat);
    pL.position.set(-0.42, -0.62, -1.8 + i * 1.2);
    const pR = pL.clone();
    pR.position.x = 0.42;
    pier.add(pL, pR);
  }
  const lighthouse = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.25, 8), whiteMat);
  lighthouse.position.set(0, 0.72, 2.25);
  pier.add(lighthouse);

  const beaconLight = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xfde047 })
  );
  beaconLight.position.set(0, 1.48, 2.25);
  pier.add(beaconLight);
  group.add(pier);

  return { group, beaconLight, foamStrips, supplierNodes };
}
