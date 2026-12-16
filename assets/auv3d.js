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

  /* ---------- AUV (autonomous) ---------- */
  const auv = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: 0xe9f4fa, roughness: 0.3, metalness: 0.08 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0d5b82, roughness: 0.45, metalness: 0.3 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x6f8596, roughness: 0.35, metalness: 0.8 });
  const glowCyan = new THREE.MeshStandardMaterial({ color: 0x052b36, emissive: 0x22d3ee, emissiveIntensity: 2.2, roughness: 0.3 });
  const glowTeal = new THREE.MeshStandardMaterial({ color: 0x04261f, emissive: 0x2ee0bd, emissiveIntensity: 1.9, roughness: 0.3 });

  const hull = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), hullMat);
  hull.scale.set(0.82, 0.72, 2.45); auv.add(hull);
  // nose sonar dome (front = +Z)
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), glowCyan); dome.position.set(0, 0.02, 2.25); auv.add(dome);
  const bottomSonar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.16, 16), glowTeal); bottomSonar.position.set(0, -0.74, 0.9); auv.add(bottomSonar);
  // wings
  const wing = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.09, 0.62), hullMat); wing.position.set(0, 0.02, -0.9); auv.add(wing);
  // tail fins
  const tailV = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.15, 0.85), darkMat); tailV.position.set(0, 0.62, -2.0); auv.add(tailV);
  const tailH = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 0.55), hullMat); tailH.position.set(0, 0, -2.0); auv.add(tailH);
  // top fin / antenna
  const topFin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.55, 0.7), darkMat); topFin.position.set(0, 0.86, -1.25); auv.add(topFin);
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.0, 6), metalMat); antenna.position.set(0, 1.2, -0.4); auv.add(antenna);
  // side thrusters
  [-1.18, 1.18].forEach(function (x) {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.15, 12), darkMat);
    pod.rotation.x = Math.PI / 2; pod.position.set(x, -0.05, 1.05); auv.add(pod);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 8, 16), metalMat);
    ring.position.set(x, -0.05, 1.66); auv.add(ring);
  });
  // tail thruster ring
  const tailRing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.06, 8, 18), metalMat); tailRing.position.set(0, 0, -2.38); auv.add(tailRing);
  // front light + translucent cone
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: 0xdff8ff })); lamp.position.set(0, 0.55, 1.95); auv.add(lamp);
  const coneMat = new THREE.MeshBasicMaterial({ color: 0x7fe6ff, transparent: true, opacity: 0.05, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(2.2, 11, 18, 1, true), coneMat);
  cone.rotation.x = Math.PI / 2; cone.position.set(0, 0.25, 7.2); auv.add(cone);
  scene.add(auv);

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

    // chase camera behind & above
    tmpV.set(state.pos.x - fx * 8.6, state.pos.y + 3.0, state.pos.z - fz * 8.6);
    camera.position.lerp(tmpV, Math.min(1, dt * 2.4));
    lookV.set(state.pos.x + fx * 4.2, state.pos.y + 0.7, state.pos.z + fz * 4.2);
    camera.lookAt(lookV);

    // pulses
    state.pulseTimer -= dt;
    if (state.pulseTimer <= 0) { state.pulseTimer = 2.4; emitPulse(); }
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
