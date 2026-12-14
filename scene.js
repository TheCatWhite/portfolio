// Carte 3D de Madagascar (Three.js). Le relief est stylisé, pas une donnée réelle.
(() => {
  const canvas = document.getElementById('island');
  if (!canvas) return;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch (e) {
    document.documentElement.classList.add('no-webgl');
    return;
  }
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Contour approximatif : [longitude, latitude]
  const coast = [
    [49.26,-11.95],[49.4,-12.3],[49.65,-12.6],[50,-13.35],[50.17,-14.27],[50.28,-14.9],[50.48,-15.3],[50.15,-15.8],
    [49.9,-15.45],[49.7,-15.45],[49.65,-15.9],[49.8,-16.2],[49.85,-16.6],[49.55,-16.95],[49.41,-18.15],[49.05,-19.05],
    [48.8,-19.9],[48.35,-21.23],[48,-22.15],[47.85,-22.8],[47.6,-23.4],[47.35,-24.25],[47,-25.05],[46.3,-25.2],
    [45.15,-25.6],[44.4,-25.25],[44,-24.95],[43.7,-24.35],[43.65,-23.6],[43.6,-23.1],[43.25,-22.2],[43.35,-21.75],
    [43.65,-21.2],[44,-20.7],[44.3,-20.25],[44.45,-19.7],[44.25,-19],[44.02,-18.1],[43.95,-17.4],[44.35,-16.7],
    [44.45,-16.2],[45.35,-16.05],[46.3,-15.75],[46.95,-15.25],[47.4,-14.85],[47.75,-14.65],[47.95,-14.05],
    [47.9,-13.6],[48.35,-13.6],[48.8,-13.2],[48.85,-12.45]
  ];
  const project = (lon, lat) => [(lon - 46.9) * .94 * .62, -(lat + 18.8) * .62]; // [x, z]
  const shape = coast.map(([lon, lat]) => project(lon, lat));
  const inside = (x, z) => shape.reduce((odd, [ax, az], i) => {
    const [bx, bz] = shape[(i + shape.length - 1) % shape.length];
    return (az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax ? !odd : odd;
  }, false);

  // Sommets : [lon, lat, hauteur, étalement]
  const peaks = [[48.95,-14.05,1.25,.55],[47.25,-19.3,1.05,.6],[46.95,-22.15,.95,.55],[47.7,-17.2,.6,.9],
    [47,-20.8,.6,1.1],[48.4,-15.8,.45,.8],[46.6,-23.8,.35,.8],[45.6,-18.6,.2,1]]
    .map(([lon, lat, h, r]) => [...project(lon, lat), h, r * .62]);
  const height = (x, z) => {
    const relief = peaks.reduce((s, [px, pz, h, r]) => s + h * Math.exp(-((x - px) ** 2 + (z - pz) ** 2) / (r * r)), 0);
    const noise = Math.abs(Math.sin(x * 12.9 + z * 4.1) * Math.sin(z * 9.7 - x * 3.3));
    return .12 + relief * .85 + noise * .12;
  };

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 100);
  const world = new THREE.Group();
  scene.add(world);
  scene.add(new THREE.AmbientLight(0xffffff, 1.3));
  const sun = new THREE.DirectionalLight(0xffffff, 2.4);
  sun.position.set(-6, 8, 3);
  scene.add(sun);

  // Colonnes hexagonales
  const step = .17, cells = [];
  for (let row = 0, z = -4.5; z <= 4.5; z += step * .866, row++) {
    for (let x = -2.6 + (row % 2) * step / 2; x <= 2.6; x += step) {
      if (inside(x, z)) cells.push({ x, z, h: height(x, z) });
    }
  }
  const hex = new THREE.CylinderGeometry(step * .53, step * .53, 1, 6);
  hex.translate(0, .5, 0);
  const columns = new THREE.InstancedMesh(hex, new THREE.MeshLambertMaterial(), cells.length);
  const low = new THREE.Color('#0a1a66'), mid = new THREE.Color('#1746ff'), top = new THREE.Color('#ffffff');
  cells.forEach((c, i) => {
    const t = Math.min(1, (c.h - .12) / 1.05);
    const color = t < .4 ? low.clone().lerp(mid, t / .4) : mid.clone().lerp(top, (t - .4) / .6);
    columns.setColorAt(i, color);
  });
  world.add(columns);

  // Villes, liaisons et paquets de données
  const at = (lon, lat) => {
    const [x, z] = project(lon, lat);
    return new THREE.Vector3(x, height(x, z) + .05, z);
  };
  const cities = {
    tana: at(47.52, -18.9), toamasina: at(49.3, -18.15), mahajanga: at(46.4, -15.85),
    toliara: at(43.8, -23.35), diego: at(49.25, -12.4), taolagnaro: at(46.9, -24.9)
  };
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const dot = new THREE.SphereGeometry(.065, 16, 12);
  const links = [];
  Object.entries(cities).forEach(([name, point]) => {
    const marker = new THREE.Mesh(dot, white);
    marker.position.copy(point);
    world.add(marker);
    if (name === 'tana') return;
    const middle = cities.tana.clone().add(point).multiplyScalar(.5);
    middle.y += .5 + cities.tana.distanceTo(point) * .35;
    const curve = new THREE.QuadraticBezierCurve3(cities.tana, middle, point);
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(curve.getPoints(48)),
      new THREE.LineBasicMaterial({ color: 0x8fb0ff, transparent: true, opacity: .75 })
    );
    const packet = new THREE.Mesh(dot, white);
    world.add(line, packet);
    links.push({ curve, line, packet });
  });

  // Grille au sol
  const grid = new THREE.GridHelper(24, 48, 0x1746ff, 0x0a1a66);
  grid.position.y = -.02;
  grid.material.transparent = true;
  grid.material.opacity = .4;
  scene.add(grid);

  const dummy = new THREE.Object3D();
  const ease = t => 1 - (1 - t) ** 3;
  const clamp = t => Math.max(0, Math.min(1, t));
  const pins = [...document.querySelectorAll('.pin')];
  const pointer = { x: 0, y: 0 };
  let spin = 0, velocity = 0, dragX = null, tiltX = 0, tiltY = 0;

  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  let grown = false;
  function frame(ms) {
    const t = calm ? 10 : ms / 1000;
    // Montée des colonnes, du sud vers le nord
    if (!grown) {
      cells.forEach((c, i) => {
        const p = ease(clamp((t - .2 - (4.3 - c.z) * .13) / .9));
        dummy.position.set(c.x, 0, c.z);
        dummy.scale.set(1, Math.max(.001, c.h * p), 1);
        dummy.updateMatrix();
        columns.setMatrixAt(i, dummy.matrix);
      });
      columns.instanceMatrix.needsUpdate = true;
      grown = t > 3;
    }
    links.forEach(({ curve, line, packet }, i) => {
      line.geometry.setDrawRange(0, Math.floor(clamp((t - 1.8 - i * .15) / .9) * 49));
      packet.visible = t > 3;
      packet.position.copy(curve.getPoint((t * .35 + i * .23) % 1));
    });

    spin += velocity;
    velocity *= .92;
    tiltX += (pointer.x - tiltX) * .05;
    tiltY += (pointer.y - tiltY) * .05;
    const sway = calm ? 0 : Math.sin(t * .25) * .12;
    world.rotation.y = .12 + spin + sway + tiltX * .18;

    // La caméra s'élève quand on fait défiler la page
    const scroll = clamp(scrollY / innerHeight);
    const distance = 16.2 * Math.max(1, .9 / camera.aspect);
    const angle = 1.02 + scroll * .5 + tiltY * .08;
    camera.position.set(0, Math.sin(angle) * distance, Math.cos(angle) * distance);
    camera.lookAt(0, 0, .15);
    renderer.render(scene, camera);

    pins.forEach(pin => {
      const v = cities[pin.dataset.city].clone().applyMatrix4(world.matrixWorld).project(camera);
      const x = (v.x + 1) / 2 * canvas.clientWidth, y = (1 - v.y) / 2 * canvas.clientHeight;
      // Antananarivo à gauche du point, Toamasina à droite
      const shift = pin.dataset.city === 'tana' ? .85 : .15;
      const left = Math.max(8, Math.min(canvas.clientWidth - pin.offsetWidth - 8, x - pin.offsetWidth * shift));
      const lift = pin.dataset.city === 'tana' ? 64 : 4;
      pin.style.transform = `translate(${left}px, ${y - pin.offsetHeight - lift - 6}px)`;
      pin.style.setProperty('--stem', `${x - left}px`);
      pin.style.setProperty('--len', `${lift + 6}px`);
      pin.classList.toggle('show', t > 3 && scroll < .6);
    });
  }

  canvas.addEventListener('pointerdown', e => { dragX = e.clientX; canvas.setPointerCapture(e.pointerId); canvas.classList.add('dragging'); });
  canvas.addEventListener('pointermove', e => {
    if (dragX === null) return;
    velocity = (e.clientX - dragX) * .006;
    dragX = e.clientX;
    if (calm) { spin += velocity; velocity = 0; frame(0); }
  });
  ['pointerup', 'pointercancel'].forEach(type => canvas.addEventListener(type, () => { dragX = null; canvas.classList.remove('dragging'); }));
  if (!calm) addEventListener('pointermove', e => { pointer.x = e.clientX / innerWidth * 2 - 1; pointer.y = e.clientY / innerHeight * 2 - 1; });

  new ResizeObserver(() => { resize(); if (calm) frame(0); }).observe(canvas);
  resize();
  if (calm) { frame(0); frame(0); return; }
  // L'animation s'arrête quand la carte sort de l'écran
  new IntersectionObserver(([entry]) => renderer.setAnimationLoop(entry.isIntersecting ? frame : null)).observe(canvas);
})();
