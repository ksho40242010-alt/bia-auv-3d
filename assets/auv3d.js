/* Autonomous AUV underwater chase scene (Three.js r128, local).
   Reuses the concept of the original 3D single-station site but runs fully
   automatically: the AUV follows fish schools, camera stays behind the AUV.
   Usage: window.initAUVChase(canvas, station, lang) */
window.initAUVChase = function (canvas, st, lang) {
  const TT = (zh, en) => lang === 'en' ? en : zh;
  const THREE = window.THREE;
  if (!THREE) { canvas.parentNode.insertAdjacentHTML('beforeend', '<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#9fd4ee">Three.js failed to load</div>'); return; }

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x062438);
  scene.fog = new THREE.FogExp2(0x052438, 0.017);

  const camera = new THREE.PerspectiveCamera(56, 1, 0.1, 320);

  /* ---------- lights ---------- */
  scene.add(new THREE.HemisphereLight(0xbdefff, 0x06202c, 0.95));
  const sun = new THREE.DirectionalLight(0xcff3ff, 0.85); sun.position.set(30, 60, 20); scene.add(sun);
  const fill = new THREE.PointLight(0x22d3ee, 1.2, 55, 2); fill.position.set(0, -2, 0); scene.add(fill);

  /* ---------- water surface + seabed ---------- */
  const surface = new THREE.Mesh(new THREE.PlaneGeometry(320, 320, 1, 1), new THREE.MeshBasicMaterial({ color: 0x2a9fd0, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }));
  surface.rotation.x = -Math.PI / 2; surface.position.y = 20; scene.add(surface);

  const bedGeo = new THREE.PlaneGeometry(220, 220, 64, 64); bedGeo.rotateX(-Math.PI / 2);
  const bp = bedGeo.attributes.position;
  for (let i = 0; i < bp.count; i++) {
    const x = bp.getX(i), z = bp.getZ(i);
    bp.setY(i, Math.sin(x * 0.08) * 1.9 + Math.cos(z * 0.07) * 1.6 + Math.sin(x * 0.21 + z * 0.17) * 0.6);
  }
  bedGeo.computeVertexNormals();
  const bed = new THREE.Mesh(bedGeo, new THREE.MeshStandardMaterial({ color: 0x14435a, roughness: 0.98, metalness: 0.0 }));
  bed.position.y = -16; scene.add(bed);

  // rocks / corals / kelp (low count, low poly)
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x22526b, roughness: 0.95 });
  const coralCols = [0xf26d8a, 0xf59e42, 0x9b7bf7, 0x2cc9b0];
  const kelpMat = new THREE.MeshStandardMaterial({ color: 0x1f7a4d, roughness: 0.85, side: THREE.DoubleSide });
  const rand = (function () { let s = 1; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
  for (let i = 0; i < 26; i++) {
    const a = rand() * Math.PI * 2, r = 12 + rand() * 62;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.8 + rand() * 2.2, 0), rockMat);
    rock.position.set(x, -15.4 + Math.sin(x * 0.08) * 1.4, z);
    rock.scale.y = 0.6 + rand() * 0.5; rock.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    scene.add(rock);
    if (i < 14) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.4 + rand() * 0.5, 1.2 + rand() * 1.7, 6), new THREE.MeshStandardMaterial({ color: coralCols[i % 4], roughness: 0.8 }));
      c.position.set(x + 1.6, -14.6, z - 1.4); scene.add(c);
    }
    if (i < 18) {
      const k = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 6 + rand() * 6), kelpMat);
      k.position.set(x - 1.8, -11.2, z + 1.2); k.rotation.y = rand() * 3; scene.add(k);
    }
  }

  /* ---------- AUV: exact model from the original single-station 3D site ---------- */
  const MATS = {
    hull: new THREE.MeshPhysicalMaterial({ color: 0xeef3f7, roughness: 0.26, metalness: 0.05, clearcoat: 0.55, clearcoatRoughness: 0.14, side: THREE.DoubleSide }),
    hullPanel: new THREE.MeshPhysicalMaterial({ color: 0xd2dbe3, roughness: 0.30, metalness: 0.05, clearcoat: 0.35, side: THREE.DoubleSide }),
    accent: new THREE.MeshStandardMaterial({ color: 0x0d5c8c, roughness: 0.32, metalness: 0.45, side: THREE.DoubleSide }),
    dark: new THREE.MeshStandardMaterial({ color: 0x0d141d, roughness: 0.42, metalness: 0.6, side: THREE.DoubleSide }),
    steel: new THREE.MeshStandardMaterial({ color: 0x8e9aa8, roughness: 0.30, metalness: 1.0, side: THREE.DoubleSide }),
    steelDark: new THREE.MeshStandardMaterial({ color: 0x2c3643, roughness: 0.36, metalness: 0.9, side: THREE.DoubleSide }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x06121e, roughness: 0.05, metalness: 0.15, clearcoat: 1.0, transparent: true, opacity: 0.82, side: THREE.DoubleSide }),
    emitCyan: new THREE.MeshStandardMaterial({ color: 0x04202a, emissive: 0x25d8f0, emissiveIntensity: 2.4, roughness: 0.2 }),
    emitTeal: new THREE.MeshStandardMaterial({ color: 0x03211d, emissive: 0x2ee0bd, emissiveIntensity: 2.2, roughness: 0.2 }),
    emitGreen: new THREE.MeshStandardMaterial({ color: 0x03200e, emissive: 0x3eea78, emissiveIntensity: 2.6, roughness: 0.2 }),
    emitWhite: new THREE.MeshStandardMaterial({ color: 0x202428, emissive: 0xf4fbff, emissiveIntensity: 2.0, roughness: 0.2 })
  };
  let rovGroup = null, rovParts = {};
      function latheZ(profile, seg, phiStart, phiLength) {
        const pts = profile.map(p => new THREE.Vector2(Math.max(0.0006, p[0]), p[1]));
        const g = new THREE.LatheGeometry(pts, seg || 64,
          phiStart === undefined ? 0 : phiStart,
          phiLength === undefined ? Math.PI * 2 : phiLength);
        g.rotateX(Math.PI / 2);
        return g;
      }
      function outward(geo, cx, cy, cz) {
        geo.computeVertexNormals();
        const p = geo.attributes.position, n = geo.attributes.normal;
        let s = 0;
        for (let i = 0; i < p.count; i++) {
          s += (p.getX(i) - cx) * n.getX(i) + (p.getY(i) - cy) * n.getY(i) + (p.getZ(i) - cz) * n.getZ(i);
        }
        if (s < 0) {
          for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
          n.needsUpdate = true;
        }
        return geo;
      }
      function bevelBox(w, h, d, r, seg) {
        r = Math.min(r, w / 2.08, h / 2.08, d / 2.08);
        const s = new THREE.Shape();
        const x = w / 2 - r, y = h / 2 - r;
        s.moveTo(-x, -h / 2);
        s.lineTo(x, -h / 2);
        s.quadraticCurveTo(w / 2, -h / 2, w / 2, -y);
        s.lineTo(w / 2, y);
        s.quadraticCurveTo(w / 2, h / 2, x, h / 2);
        s.lineTo(-x, h / 2);
        s.quadraticCurveTo(-w / 2, h / 2, -w / 2, y);
        s.lineTo(-w / 2, -y);
        s.quadraticCurveTo(-w / 2, -h / 2, -x, -h / 2);
        const g = new THREE.ExtrudeGeometry(s, {
          depth: Math.max(0.0001, d - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: r,
          bevelSegments: seg || 2, curveSegments: 4
        });
        g.translate(0, 0, -(d - 2 * r) / 2);
        return g;
      }
  function initLegacyROV() {
        rovGroup = new THREE.Group();
        rovGroup.position.set(2, -12, -2);
  
        const HR = 1.32;      // hull half-width
        const HK = 0.74;      // vertical squash
        // hull profile: [radius, z]  (tail -> nose)
        const hullProfile = [
          [0.00, -2.20], [0.38, -2.16], [0.66, -2.02], [0.92, -1.80], [1.12, -1.52],
          [1.24, -1.18], [1.30, -0.75], [1.32, -0.25], [1.32, 0.30], [1.29, 0.78],
          [1.20, 1.18], [1.06, 1.55], [0.90, 1.86], [0.78, 2.06], [0.72, 2.16]
        ].map(p => [p[0], p[1]]);
  
        const makeHalf = (phiStart) => {
          const g = latheZ(hullProfile, 96, phiStart, Math.PI);
          outward(g, 0, 0, 0);
          g.scale(1, HK, 1);
          g.computeVertexNormals();
          return g;
        };
  
        // --- top shell (explodes upward)
        const hullTop = new THREE.Group();
        const topShell = new THREE.Mesh(makeHalf(Math.PI / 2), MATS.hull);
        hullTop.add(topShell);
        // inner liner so the exploded view is not see-through
        const liner = latheZ(hullProfile.map(p => [p[0] * 0.96, p[1] * 0.98]), 72, Math.PI / 2, Math.PI);
        outward(liner, 0, 0, 0);
        liner.scale(1, HK, 1);
        const linerMesh = new THREE.Mesh(liner, new THREE.MeshStandardMaterial({ color: 0x8d9aa6, roughness: 0.6, metalness: 0.4, side: THREE.DoubleSide }));
        linerMesh.material.side = THREE.BackSide;
        hullTop.add(linerMesh);
        rovGroup.add(hullTop);
  
        // --- bottom shell (explodes downward)
        const hullBottom = new THREE.Group();
        const botShell = new THREE.Mesh(makeHalf(-Math.PI / 2), MATS.hull);
        hullBottom.add(botShell);
        const linerB = latheZ(hullProfile.map(p => [p[0] * 0.96, p[1] * 0.98]), 72, -Math.PI / 2, Math.PI);
        outward(linerB, 0, 0, 0);
        linerB.scale(1, HK, 1);
        const linerBMesh = new THREE.Mesh(linerB, new THREE.MeshStandardMaterial({ color: 0x8d9aa6, roughness: 0.6, metalness: 0.4, side: THREE.BackSide }));
        hullBottom.add(linerBMesh);
        rovGroup.add(hullBottom);
  
        // --- panel seams on the hull
        [0.35, -0.9].forEach(z => {
          const rr = z === 0.35 ? 1.325 : 1.285;
          const seam = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.018, 8, 96), MATS.dark);
          seam.rotation.y = Math.PI / 2;
          seam.scale.set(1, HK, 1);
          seam.position.z = z;
          hullTop.add(seam);
        });
  
        // --- blue accent stripe along the shoulders
        for (const sy of [-1, 1]) {
          const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 2.4), MATS.accent);
          stripe.position.set(sy * 0.86, 0.52, -0.2);
          stripe.rotation.z = sy * 0.5;
          rovGroup.add(stripe);
        }
  
        // --- dorsal hatch, frame and status LEDs
        const hatchFrame = new THREE.Mesh(bevelBox(1.9, 0.95, 0.16, 0.06, 2), MATS.hullPanel);
        hatchFrame.position.set(0, 0.855, 0.15);
        hullTop.add(hatchFrame);
        const hatchLid = new THREE.Mesh(bevelBox(1.62, 0.76, 0.12, 0.05, 2), MATS.hull);
        hatchLid.position.set(0, 0.935, 0.15);
        hullTop.add(hatchLid);
        // hatch latches
        for (const hz of [-0.42, 0.72]) {
          const latch = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.14), MATS.steel);
          latch.position.set(0, 0.975, hz);
          hullTop.add(latch);
        }
        for (let i = 0; i < 3; i++) {
          const led = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.16), MATS.emitGreen);
          led.position.set(-0.52 + i * 0.16, 0.998, 0.52);
          hullTop.add(led);
        }
  
        // --- camera dome (front top)
        const domeRing = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.12, 32), MATS.dark);
        domeRing.position.set(0, 0.74, 1.42);
        domeRing.rotation.x = -0.22;
        hullTop.add(domeRing);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.23, 28, 18), MATS.glass);
        dome.position.set(0, 0.80, 1.44);
        dome.scale.set(1, 0.75, 1);
        hullTop.add(dome);
  
        // --- dorsal fin + antenna mast + strobe
        const finShape = new THREE.Shape();
        finShape.moveTo(0, 0);
        finShape.lineTo(0.95, 0);
        finShape.quadraticCurveTo(0.75, 0.42, 0.18, 0.78);
        finShape.lineTo(0, 0.78);
        finShape.lineTo(0, 0);
        const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03, bevelSegments: 2, curveSegments: 6 });
        finGeo.translate(0, 0, -0.07);
        finGeo.rotateY(Math.PI / 2);
        const fin = new THREE.Mesh(finGeo, MATS.hull);
        fin.position.set(0.07, 0.86, -1.86);
        hullTop.add(fin);
        const finTrim = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.62), MATS.accent);
        finTrim.position.set(0, 1.62, -1.62);
        hullTop.add(finTrim);
  
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.85, 10), MATS.steel);
        mast.position.set(0, 1.25, -2.02);
        hullTop.add(mast);
        const strobe = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), MATS.emitWhite);
        strobe.position.set(0, 1.70, -2.02);
        hullTop.add(strobe);
  
        // --- front lamps
        for (const sy of [-1, 1]) {
          const lampHouse = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.2, 18), MATS.dark);
          lampHouse.rotation.x = Math.PI / 2;
          lampHouse.position.set(sy * 0.42, 0.22, 1.98);
          hullTop.add(lampHouse);
          const lampLens = new THREE.Mesh(new THREE.SphereGeometry(0.125, 20, 14), MATS.emitWhite);
          lampLens.scale.set(1, 1, 0.45);
          lampLens.position.set(sy * 0.42, 0.22, 2.06);
          hullTop.add(lampLens);
        }
  
        // --- landing skids
        for (const sy of [-1, 1]) {
          const skid = new THREE.Mesh(bevelBox(2.5, 0.11, 0.14, 0.045, 2), MATS.dark);
          skid.position.set(0, -1.16, -0.32);
          skid.position.x = sy * 0.78;
          hullBottom.add(skid);
          for (const sz of [-0.95, 0.35]) {
            const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.42, 8), MATS.dark);
            strut.position.set(sy * 0.78, -0.95, sz);
            strut.rotation.z = sy * 0.12;
            hullBottom.add(strut);
          }
        }
  
        // --- internal frame ribs (visible in exploded view)
        for (const rz of [-1.7, -0.7, 0.4, 1.4]) {
          const rib = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.05, 8, 40), MATS.steelDark);
          rib.rotation.y = Math.PI / 2;
          rib.scale.set(1, HK, 1);
          rib.position.z = rz;
          rovGroup.add(rib);
        }
  
        // --- pressurized battery pack
        const batteryMat = new THREE.MeshStandardMaterial({
          color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.9, roughness: 0.3, metalness: 0.5
        });
        const battery = new THREE.Group();
        const battCore = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 1.9, 32), batteryMat);
        battCore.rotation.x = Math.PI / 2;
        battery.add(battCore);
        for (const bz of [-0.62, 0.0, 0.62]) {
          const band = new THREE.Mesh(new THREE.TorusGeometry(0.535, 0.055, 10, 32), MATS.steelDark);
          band.position.z = bz;
          battery.add(band);
        }
        for (const bz of [-0.95, 0.95]) {
          const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.52, 0.16, 32), MATS.steel);
          cap.rotation.x = Math.PI / 2;
          cap.position.z = bz;
          battery.add(cap);
        }
        rovGroup.add(battery);
  
        // --- FRONT SONAR (+Z)
        const frontSonar = new THREE.Group();
        const fHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.78, 0.76, 40), MATS.dark);
        fHousing.rotation.x = Math.PI / 2;
        fHousing.position.set(0, 0, 2.30);
        frontSonar.add(fHousing);
        const fRing = new THREE.Mesh(new THREE.TorusGeometry(0.60, 0.055, 12, 48), MATS.steel);
        fRing.position.set(0, 0, 2.70);
        frontSonar.add(fRing);
        const fLens = new THREE.Mesh(new THREE.SphereGeometry(0.52, 40, 24), MATS.emitCyan);
        fLens.scale.set(1, 1, 0.38);
        fLens.position.set(0, 0, 2.68);
        frontSonar.add(fLens);
        const fGlow = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.035, 10, 48), MATS.emitCyan);
        fGlow.position.set(0, 0, 2.80);
        frontSonar.add(fGlow);
        for (const sy of [-1, 1]) {
          const strip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 0.5), MATS.emitCyan);
          strip.position.set(0, sy * 0.66, 2.28);
          frontSonar.add(strip);
        }
        const frontConeMat = new THREE.MeshBasicMaterial({
          color: 0x06b6d4, transparent: true, opacity: 0.11, side: THREE.DoubleSide,
          depthWrite: false, blending: THREE.AdditiveBlending
        });
        const frontConeGeo = new THREE.ConeGeometry(4.0, 11.5, 48, 1, true);
        frontConeGeo.rotateX(-Math.PI / 2);
        const frontCone = new THREE.Mesh(frontConeGeo, frontConeMat);
        frontCone.position.set(0, 0, 8.4);
        frontSonar.add(frontCone);
        const frontPulseMat = new THREE.MeshBasicMaterial({
          color: 0x22d3ee, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false
        });
        const frontPulseRing = new THREE.Mesh(new THREE.RingGeometry(0.66, 0.9, 48), frontPulseMat);
        frontPulseRing.position.set(0, 0, 2.6);
        frontSonar.add(frontPulseRing);
        rovGroup.add(frontSonar);
  
        // --- BOTTOM SONAR (-Y)
        const bottomSonar = new THREE.Group();
        bottomSonar.position.set(0, -0.88, 0.3);
        const bHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.60, 0.5, 0.34, 40), MATS.dark);
        bottomSonar.add(bHousing);
        const bLens = new THREE.Mesh(new THREE.SphereGeometry(0.46, 36, 20), MATS.emitTeal);
        bLens.scale.set(1, 0.36, 1);
        bLens.position.set(0, -0.14, 0);
        bottomSonar.add(bLens);
        const bGlow = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.03, 10, 40), MATS.emitTeal);
        bGlow.rotation.x = Math.PI / 2;
        bGlow.position.y = -0.2;
        bottomSonar.add(bGlow);
        const bottomConeMat = new THREE.MeshBasicMaterial({
          color: 0x14b8a6, transparent: true, opacity: 0.10, side: THREE.DoubleSide,
          depthWrite: false, blending: THREE.AdditiveBlending
        });
        const bottomCone = new THREE.Mesh(new THREE.ConeGeometry(3.8, 10.5, 48, 1, true), bottomConeMat);
        bottomCone.position.set(0, -5.45, 0);
        bottomSonar.add(bottomCone);
        const bottomPulseMat = new THREE.MeshBasicMaterial({
          color: 0x2dd4bf, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false
        });
        const bottomPulseGeo = new THREE.RingGeometry(0.56, 0.78, 48);
        bottomPulseGeo.rotateX(Math.PI / 2);
        const bottomPulseRing = new THREE.Mesh(bottomPulseGeo, bottomPulseMat);
        bottomPulseRing.position.set(0, -0.2, 0);
        bottomSonar.add(bottomPulseRing);
        rovGroup.add(bottomSonar);
  
        // --- 6 vectored ducted thrusters
        const thrusters = new THREE.Group();
        const propellers = [];
        const thrusterPos = [
          [-1.66, 0.05, 1.02], [1.66, 0.05, 1.02],
          [-1.78, 0.05, -0.32], [1.78, 0.05, -0.32],
          [-1.48, 0.05, -1.62], [1.48, 0.05, -1.62]
        ];
        thrusterPos.forEach(([tx, ty, tz], ti) => {
          const unit = new THREE.Group();
          unit.position.set(tx, ty, tz);
  
          const duct = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.78, 28, 1, true), MATS.hull);
          duct.material = MATS.hull;
          duct.rotation.x = Math.PI / 2;
          unit.add(duct);
          const lip1 = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.045, 10, 28), MATS.accent);
          lip1.position.z = 0.39;
          unit.add(lip1);
          const lip2 = lip1.clone();
          lip2.position.z = -0.39;
          unit.add(lip2);
          const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.6, 16), MATS.dark);
          motor.rotation.x = Math.PI / 2;
          unit.add(motor);
          // stator fins
          for (let k = 0; k < 4; k++) {
            const fin2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.07), MATS.dark);
            const a = k * Math.PI / 2 + Math.PI / 4;
            fin2.position.set(Math.cos(a) * 0.3, Math.sin(a) * 0.3, -0.2);
            fin2.rotation.z = a;
            unit.add(fin2);
          }
          const prop = new THREE.Group();
          for (let b = 0; b < 3; b++) {
            const blade = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.13, 0.045), MATS.steelDark);
            blade.rotation.z = (b * Math.PI * 2) / 3;
            blade.rotation.y = 0.42;
            blade.position.set(0, 0, 0.12);
            prop.add(blade);
            const tip = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), MATS.hull);
            tip.position.set(Math.cos((b * Math.PI * 2) / 3) * 0.3, Math.sin((b * Math.PI * 2) / 3) * 0.3, 0.12);
            prop.add(tip);
          }
          prop.position.z = 0.04;
          unit.add(prop);
          propellers.push(prop);
          thrusters.add(unit);
        });
        rovGroup.add(thrusters);
  
        rovParts = {
          hullTop, hullBottom, battery, batteryMat, frontSonar, bottomSonar, thrusters, propellers,
          frontConeMat, bottomConeMat, frontPulseRing, frontPulseMat, bottomPulseRing, bottomPulseMat
        };
  
        scene.add(rovGroup);
      }
  initLegacyROV();
  const auv = rovGroup;
  rovGroup.position.set(0, -6, 0);

  /* ---------- fish schools (instanced) ---------- */
  const fishGeo = new THREE.ConeGeometry(0.16, 0.62, 5); fishGeo.rotateX(Math.PI / 2);
  const schoolDefs = [];
  const nSchools = Math.max(2, Math.min(4, (st.species || []).length || 2));
  const schoolColors = [0x6ee7b7, 0x5fd4f0, 0x9ae66e, 0xf0c36e];
  const schoolCount = Math.min(2, st.vessels.filter(v => v.suspicious).length); // suspicious affects mood only
  for (let si = 0; si < nSchools; si++) {
    const count = 16 + Math.floor(rand() * 14);
    const mat = new THREE.MeshStandardMaterial({ color: schoolColors[si % 4], emissive: schoolColors[si % 4], emissiveIntensity: 0.35, roughness: 0.55 });
    const mesh = new THREE.InstancedMesh(fishGeo, mat, count);
    const dummy = new THREE.Object3D();
    const offs = [];
    for (let i = 0; i < count; i++) {
      offs.push({ x: (rand() - 0.5) * 4.2, y: (rand() - 0.5) * 1.8, z: (rand() - 0.5) * 4.2, s: 0.7 + rand() * 0.6, ph: rand() * 6.28 });
      dummy.position.set(offs[i].x, offs[i].y, offs[i].z);
      dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(offs[i].s);
      dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    const group = new THREE.Group(); group.add(mesh); scene.add(group);
    schoolDefs.push({
      group: group, mesh: mesh, offs: offs, phase: rand() * 6.28,
      R: 11 + rand() * 18, speed: 0.055 + rand() * 0.035,
      yBase: -6.5 + rand() * 3.2, yAmp: 0.9 + rand() * 0.8,
      name: (st.species && st.species[si]) ? st.species[si].sci : ('School ' + (si + 1))
    });
  }

  /* ---------- sonar pulses + particles ---------- */
  const pulses = [];
  const pulseMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  function emitPulse() {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.06, 36), pulseMat.clone());
    ring.rotation.x = -Math.PI / 2;
    const fwd = new THREE.Vector3(Math.sin(auv.rotation.y), 0, Math.cos(auv.rotation.y));
    ring.position.copy(auv.position).add(fwd.multiplyScalar(2.4)); ring.position.y += 0.1;
    scene.add(ring); pulses.push({ mesh: ring, t: 0 });
  }
  const bubbleGeo = new THREE.BufferGeometry();
  const bcount = 90, bpos = new Float32Array(bcount * 3);
  for (let i = 0; i < bcount; i++) { bpos[i * 3] = (rand() - 0.5) * 80; bpos[i * 3 + 1] = -14 + rand() * 30; bpos[i * 3 + 2] = (rand() - 0.5) * 80; }
  bubbleGeo.setAttribute('position', new THREE.BufferAttribute(bpos, 3));
  const bubbles = new THREE.Points(bubbleGeo, new THREE.PointsMaterial({ color: 0xbfefff, size: 0.22, transparent: true, opacity: 0.35, depthWrite: false }));
  scene.add(bubbles);

  /* ---------- state / autonomous pilot ---------- */
  const state = {
    yaw: 0, speed: 3.6, target: 0, pickTimer: 0,
    pos: new THREE.Vector3(0, -6.5, -14), t: 0, pulseTimer: 1.2
  };
  auv.position.copy(state.pos);
  const tmpV = new THREE.Vector3(), lookV = new THREE.Vector3();

  function updateSchools(t) {
    schoolDefs.forEach(function (s, i) {
      const a = t * s.speed + s.phase;
      s.group.position.set(Math.cos(a) * s.R, s.yBase + Math.sin(t * 0.35 + i) * s.yAmp, Math.sin(a * 1.15) * s.R);
      s.group.rotation.y = -a * 1.1 + Math.PI / 2;
      s.group.rotation.z = Math.sin(t * 0.6 + i) * 0.06;
    });
  }

  function resize() {
    const r = canvas.getBoundingClientRect();
    const w = Math.max(320, r.width), h = Math.max(240, r.height);
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  resize(); window.addEventListener('resize', resize);

  let last = performance.now(), frames = 0, fpsT = 0, fps = 60;
  function animate(now) {
    requestAnimationFrame(animate);
    if (document.hidden) { last = now; return; }
    let dt = Math.min(0.05, (now - last) / 1000); last = now;
    state.t += dt;
    updateSchools(state.t);

    // choose target school
    state.pickTimer -= dt;
    if (state.pickTimer <= 0) {
      state.pickTimer = 5 + Math.random() * 4;
      state.target = (state.target + 1 + Math.floor(Math.random() * (nSchools - 1))) % nSchools;
    }
    const tgt = schoolDefs[state.target];
    let tx = tgt.group.position.x, ty = tgt.group.position.y, tz = tgt.group.position.z;
    // keep within sandbox radius; if too far, head back toward centre
    const r2 = state.pos.x * state.pos.x + state.pos.z * state.pos.z;
    if (r2 > 52 * 52) { tx = 0; tz = 0; }
    const dx = tx - state.pos.x, dz = tz - state.pos.z;
    const desired = Math.atan2(dx, dz);
    let diff = desired - state.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    state.yaw += Math.max(-1.1 * dt, Math.min(1.1 * dt, diff * 1.6));
    // don't ram the school: slow down and orbit when close
    const dist = Math.sqrt(dx * dx + dz * dz);
    const targetSpeed = dist < 7 ? 2.0 : 3.8;
    state.speed += (targetSpeed - state.speed) * Math.min(1, dt * 1.5);
    const fx = Math.sin(state.yaw), fz = Math.cos(state.yaw);
    state.pos.x += fx * state.speed * dt;
    state.pos.z += fz * state.speed * dt;
    state.pos.y += ((ty + 1.2) - state.pos.y) * Math.min(1, dt * 0.9);
    state.pos.y = Math.max(-11, Math.min(8, state.pos.y));

    auv.position.copy(state.pos);
    auv.rotation.y = state.yaw;
    auv.rotation.z = Math.sin(state.t * 1.6) * 0.045;
    auv.rotation.x = Math.max(-0.25, Math.min(0.25, -diff * 0.35));

    // chase camera behind & above (wider to frame the full legacy AUV model)
    tmpV.set(state.pos.x - fx * 10.6, state.pos.y + 3.4, state.pos.z - fz * 10.6);
    camera.position.lerp(tmpV, Math.min(1, dt * 2.4));
    lookV.set(state.pos.x + fx * 5.0, state.pos.y + 0.4, state.pos.z + fz * 5.0);
    camera.lookAt(lookV);

    // legacy AUV parts: spin thrusters, pulse the front/bottom sonar rings
    if (rovParts.propellers) rovParts.propellers.forEach(function (p) { p.rotation.z += dt * 15; });
    if (rovParts.frontPulseRing) {
      const ph = (state.t * 0.55) % 1;
      const sc = 1 + ph * 2.6;
      rovParts.frontPulseRing.scale.set(sc, sc, 1);
      rovParts.frontPulseMat.opacity = 0.7 * (1 - ph);
    }
    if (rovParts.bottomPulseRing) {
      const ph2 = (state.t * 0.45 + 0.4) % 1;
      const sc2 = 1 + ph2 * 3.0;
      rovParts.bottomPulseRing.scale.set(sc2, 1, sc2);
      rovParts.bottomPulseMat.opacity = 0.6 * (1 - ph2);
    }

    // extra haptic ping rings (kept light; legacy rings above already pulse)
    state.pulseTimer -= dt;
    if (state.pulseTimer <= 0) { state.pulseTimer = 99; }
    for (let i = pulses.length - 1; i >= 0; i--) {
      const p = pulses[i]; p.t += dt;
      const sline = 1 + p.t * 9; p.mesh.scale.set(sline, sline, 1);
      p.mesh.material.opacity = Math.max(0, 0.5 * (1 - p.t / 2.2));
      if (p.t > 2.2) { scene.remove(p.mesh); p.mesh.geometry.dispose(); p.mesh.material.dispose(); pulses.splice(i, 1); }
    }
    bubbles.rotation.y += dt * 0.012;

    // HUD numbers (throttled to ~2 Hz to avoid DOM churn)
    frames++; fpsT += dt;
    if (fpsT > 0.5) { fps = Math.round(frames / fpsT); frames = 0; fpsT = 0; if (window.__auvHud) window.__auvHud(state, tgt, dist, fps); }

    renderer.render(scene, camera);
  }
  requestAnimationFrame(animate);
  window.__auvResize = resize;
};
