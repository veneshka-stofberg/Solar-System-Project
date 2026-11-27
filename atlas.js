const byId = id => document.getElementById(id);

async function start() {
  const THREE = await import(
    "https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js"
  );

  // The orbit radius, display size, and speed are chosen for this model.
  const planets = [
    {
      name: "Mercury", type: "Rocky planet",
      distance: "57.9 million km", period: "88 Earth days",
      description: "The closest planet to the Sun has a rocky, cratered surface.",
      colors: [0x5d4f49, 0x96867a, 0xc4b7a7], pattern: "rock",
      orbit: 2.5, size: 0.21, speed: 0.55, angle: 0.2, tilt: 0
    },
    {
      name: "Venus", type: "Rocky planet",
      distance: "108.2 million km", period: "225 Earth days",
      description: "A thick atmosphere traps heat, making Venus the hottest planet.",
      colors: [0x985b3b, 0xd2a06c, 0xf3d091], pattern: "clouds",
      orbit: 3.6, size: 0.31, speed: 0.42, angle: 2.7, tilt: 177
    },
    {
      name: "Earth", type: "Rocky planet",
      distance: "149.6 million km", period: "365.25 Earth days",
      description: "Liquid oceans cover most of Earth's surface. It's the only planet known to support life.",
      colors: [0x153f84, 0x5a8250, 0xded7aa], pattern: "ocean",
      orbit: 4.9, size: 0.36, speed: 0.33, angle: 1.2, tilt: 23.4
    },
    {
      name: "Mars", type: "Rocky planet",
      distance: "227.9 million km", period: "687 Earth days",
      description: "Iron-rich dust gives Mars its red color. Its surface includes Olympus Mons.",
      colors: [0x69342d, 0xb65a36, 0xeaa16a], pattern: "rock",
      orbit: 6.3, size: 0.25, speed: 0.27, angle: 4, tilt: 25.2
    },
    {
      name: "Jupiter", type: "Gas giant",
      distance: "778.6 million km", period: "11.9 Earth years",
      description: "The largest planet has swirling cloud bands and a long-lived storm called the Great Red Spot.",
      colors: [0x804330, 0xc28b68, 0xf0d5b8], pattern: "bands",
      orbit: 8.1, size: 0.72, speed: 0.19, angle: 5.8, tilt: 3.1
    },
    {
      name: "Saturn", type: "Gas giant",
      distance: "1.43 billion km", period: "29.4 Earth years",
      description: "Saturn's bright rings contain countless particles made mainly of ice.",
      colors: [0x927450, 0xc8a97b, 0xecd9ab], pattern: "bands",
      orbit: 10.2, size: 0.61, speed: 0.15, angle: 0.9, tilt: 26.7
    },
    {
      name: "Uranus", type: "Ice giant",
      distance: "2.87 billion km", period: "84 Earth years",
      description: "Uranus spins on its side. Methane helps give it a pale blue-green color.",
      colors: [0x4d8590, 0x75b4bb, 0xb3dcdf], pattern: "bands",
      orbit: 12.5, size: 0.46, speed: 0.12, angle: 3.1, tilt: 97.8
    },
    {
      name: "Neptune", type: "Ice giant",
      distance: "4.50 billion km", period: "165 Earth years",
      description: "The outermost planet has storms and the fastest winds measured on any planet.",
      colors: [0x233e79, 0x4873b5, 0x83a3de], pattern: "clouds",
      orbit: 14.5, size: 0.44, speed: 0.10, angle: 4.9, tilt: 28.3
    }
  ];

  const viewport = byId("viewport");
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050611);

  const camera = new THREE.PerspectiveCamera(42, 1, 0.05, 500);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  viewport.append(canvas);
  byId("status").hidden = true;

  scene.add(new THREE.AmbientLight(0xc5d4ff, 0.85));
  scene.add(new THREE.PointLight(0xffd2a2, 65, 0, 1.5));

  const fill = new THREE.DirectionalLight(0xaabfff, 0.7);
  fill.position.set(-4, 7, 3);
  scene.add(fill);

  function makeTexture(colors, pattern) {
    const imageCanvas = document.createElement("canvas");
    const width = imageCanvas.width = 512;
    const height = imageCanvas.height = 256;
    const context = imageCanvas.getContext("2d");
    const image = context.createImageData(width, height);

    const palette = colors.map(color => [
      (color >> 16) & 255,
      (color >> 8) & 255,
      color & 255
    ]);

    for (let y = 0; y < height; y++) {
      const latitude = (y / (height - 1) - 0.5) * Math.PI;

      for (let x = 0; x < width; x++) {
        const longitude = x / width * Math.PI * 2;
        const terrain =
          Math.sin(longitude * 3 + Math.sin(latitude * 5)) *
          Math.cos(latitude * 4) +
          0.45 * Math.sin(longitude * 7 - latitude * 9) +
          0.18 * Math.cos(longitude * 19 + latitude * 13);
        const detail = Math.sin(longitude * 71 + latitude * 83) *
                       Math.cos(longitude * 103 - latitude * 61);

        let level;

        switch (pattern) {
          case "bands":
            level = 0.5 + 0.32 * Math.sin(latitude * 29 + terrain * 0.6)
                        + 0.1 * Math.sin(latitude * 63);
            break;
          case "clouds":
            level = 0.5 + 0.28 * Math.sin(latitude * 18 + terrain * 2);
            break;
          case "ocean":
            if (Math.abs(latitude) > 1.26 + terrain * 0.07) {
              level = 1;
            } else {
              level = terrain > 0.25 ? 0.48 + terrain * 0.2 : 0.04;
            }
            break;
          default:
            level = 0.46 + terrain * 0.29;
        }

        level = THREE.MathUtils.clamp(level + detail * 0.045, 0, 1);
        const first = level < 0.5 ? 0 : 1;
        const blend = level * 2 - first;
        const offset = (y * width + x) * 4;

        for (let channel = 0; channel < 3; channel++) {
          image.data[offset + channel] = THREE.MathUtils.lerp(
            palette[first][channel], palette[first + 1][channel], blend
          );
        }

        image.data[offset + 3] = 255;
      }
    }

    context.putImageData(image, 0, 0);
    const texture = new THREE.CanvasTexture(imageCanvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    return texture;
  }

  const sphereGeometry = new THREE.SphereGeometry(1, 64, 40);

  const sun = new THREE.Mesh(sphereGeometry, new THREE.MeshBasicMaterial({
    map: makeTexture([0xe87216, 0xffb447, 0xffeeab], "rock")
  }));
  sun.scale.setScalar(1.12);
  scene.add(sun);

  const glowCanvas = document.createElement("canvas");
  glowCanvas.width = glowCanvas.height = 128;
  const glowContext = glowCanvas.getContext("2d");
  const gradient = glowContext.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "rgba(255, 214, 122, 0.95)");
  gradient.addColorStop(0.30, "rgba(255, 161, 61, 0.6)");
  gradient.addColorStop(0.65, "rgba(255, 105, 35, 0.10)");
  gradient.addColorStop(1, "rgba(255, 105, 35, 0)");
  glowContext.fillStyle = gradient;
  glowContext.fillRect(0, 0, 128, 128);

  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(glowCanvas),
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  glow.scale.set(6, 6, 1);
  scene.add(glow);

  const starPositions = [];
  const starColors = [];

  for (let index = 0; index < 1800; index++) {
    const angle = Math.random() * Math.PI * 2;
    const height = Math.random() * 2 - 1;
    const radius = 135 + Math.random() * 40;
    const horizontal = Math.sqrt(1 - height * height);
    const brightness = 0.25 + Math.random() * 0.65;

    starPositions.push(
      radius * horizontal * Math.cos(angle),
      radius * height,
      radius * horizontal * Math.sin(angle)
    );
    starColors.push(brightness * 0.75, brightness * 0.84, brightness);
  }

  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute(
    "position", new THREE.Float32BufferAttribute(starPositions, 3)
  );
  starGeometry.setAttribute(
    "color", new THREE.Float32BufferAttribute(starColors, 3)
  );
  scene.add(new THREE.Points(starGeometry, new THREE.PointsMaterial({
    vertexColors: true,
    size: 1.6,
    sizeAttenuation: false
  })));

  const orbitMaterial = new THREE.LineBasicMaterial({
    color: 0x7589bf,
    transparent: true,
    opacity: 0.42
  });

  const worlds = planets.map(planet => {
    const points = [];

    for (let step = 0; step < 144; step++) {
      const angle = step / 144 * Math.PI * 2;
      points.push(new THREE.Vector3(
        Math.cos(angle) * planet.orbit,
        0,
        Math.sin(angle) * planet.orbit
      ));
    }

    scene.add(new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(points), orbitMaterial
    ));

    const group = new THREE.Group();
    group.scale.setScalar(planet.size);
    group.rotation.z = THREE.MathUtils.degToRad(-planet.tilt);
    scene.add(group);

    const sphere = new THREE.Mesh(sphereGeometry, new THREE.MeshStandardMaterial({
      map: makeTexture(planet.colors, planet.pattern),
      roughness: 1
    }));
    group.add(sphere);

    if (planet.name === "Saturn") {
      for (const [inner, outer, color] of [
        [1.24, 1.37, 0x9b8163],
        [1.39, 1.57, 0xd6bd95],
        [1.59, 1.68, 0xe7cfa8],
        [1.74, 1.91, 0xb9a183]
      ]) {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(inner, outer, 128),
          new THREE.MeshStandardMaterial({
            color,
            roughness: 1,
            side: THREE.DoubleSide
          })
        );
        ring.rotation.x = Math.PI / 2;
        group.add(ring);
      }
    }

    return { planet, group, sphere, angle: planet.angle };
  });

  const origin = new THREE.Vector3();
  let selectedWorld = null;
  let paused = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let azimuth = 0.5;
  let elevation = 1.0;
  let distance = 46;

  const buttons = worlds.map(world => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = world.planet.name;
    button.addEventListener("click", () => selectWorld(world));
    byId("planets").append(button);
    return button;
  });

  function aspectScale() {
    return Math.max(1, 1 / camera.aspect);
  }

  function selectWorld(world) {
    selectedWorld = world;

    buttons.forEach((button, index) => {
      button.setAttribute("aria-pressed", String(worlds[index] === world));
    });

    const planet = world?.planet;
    byId("category").textContent = planet?.type ?? "Solar system";
    byId("planet-name").textContent = planet?.name ?? "Eight planets";
    byId("description").textContent = planet?.description ??
      "The rocky planets travel along the inner orbits. The gas and ice giants circle farther out.";
    byId("facts").hidden = !planet;
    byId("solar-distance").textContent = planet?.distance ?? "";
    byId("orbital-period").textContent = planet?.period ?? "";

    if (planet) {
      const frameSize = planet.name === "Saturn" ? 8 : 4.6;
      distance = Math.max(1.15, planet.size * frameSize) * aspectScale();
    } else {
      azimuth = 0.5;
      elevation = 1.0;
      distance = 46 * aspectScale();
    }
  }

  function moveCamera(horizontal, vertical) {
    azimuth += horizontal;
    elevation = THREE.MathUtils.clamp(elevation + vertical, 0.08, 1.48);
  }

  function zoom(factor) {
    const closest = selectedWorld ? selectedWorld.planet.size * 2.8 : 12;
    distance = THREE.MathUtils.clamp(
      distance * factor, closest, 100 * aspectScale()
    );
  }

  function resize() {
    const width = viewport.clientWidth;
    const height = viewport.clientHeight;
    if (!width || !height) return;

    const oldAspectScale = aspectScale();
    camera.aspect = width / height;
    camera.far = Math.max(500, 100 * aspectScale() + 200);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    distance *= aspectScale() / oldAspectScale;
  }

  let drag = null;

  canvas.addEventListener("pointerdown", event => {
    if (drag || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener("pointermove", event => {
    if (drag?.id !== event.pointerId) return;

    moveCamera(
      (drag.x - event.clientX) * 0.008,
      (event.clientY - drag.y) * 0.008
    );
    drag.x = event.clientX;
    drag.y = event.clientY;
  });

  canvas.addEventListener("lostpointercapture", event => {
    if (drag?.id === event.pointerId) drag = null;
  });

  canvas.addEventListener("wheel", event => {
    if (event.ctrlKey || event.deltaY === 0) return;
    event.preventDefault();
    zoom(event.deltaY < 0 ? 0.9 : 1 / 0.9);
  }, { passive: false });

  viewport.addEventListener("keydown", event => {
    switch (event.key) {
      case "ArrowLeft": moveCamera(-0.12, 0); break;
      case "ArrowRight": moveCamera(0.12, 0); break;
      case "ArrowUp": moveCamera(0, 0.12); break;
      case "ArrowDown": moveCamera(0, -0.12); break;
      default: return;
    }
    event.preventDefault();
  });

  byId("zoom-in").addEventListener("click", () => zoom(0.85));
  byId("zoom-out").addEventListener("click", () => zoom(1 / 0.85));
  byId("reset").addEventListener("click", () => selectWorld(null));

  const pauseButton = byId("pause");

  function updatePauseButton() {
    pauseButton.textContent = paused ? "Resume motion" : "Pause motion";
  }

  pauseButton.addEventListener("click", () => {
    paused = !paused;
    updatePauseButton();
  });

  let previousTime = performance.now();

  function animate(time) {
    const elapsed = Math.min(Math.max((time - previousTime) / 1000, 0), 0.05);
    previousTime = time;

    if (!paused) sun.rotation.y += elapsed * 0.12;

    for (const world of worlds) {
      if (!paused) {
        world.angle += world.planet.speed * elapsed;
        world.sphere.rotation.y += 0.42 * elapsed;
      }

      world.group.position.set(
        Math.cos(world.angle) * world.planet.orbit,
        0,
        Math.sin(world.angle) * world.planet.orbit
      );
    }

    const target = selectedWorld?.group.position ?? origin;
    const horizontal = Math.cos(elevation) * distance;

    camera.position.set(
      target.x + Math.cos(azimuth) * horizontal,
      target.y + Math.sin(elevation) * distance,
      target.z + Math.sin(azimuth) * horizontal
    );

    camera.lookAt(target);
    renderer.render(scene, camera);
  }

  resize();
  selectWorld(null);
  updatePauseButton();
  new ResizeObserver(resize).observe(viewport);
  renderer.setAnimationLoop(animate);
}

start().catch(error => {
  console.error(error);
  const status = byId("status");
  status.hidden = false;
  status.textContent =
    "The 3D scene couldn't start. Check your internet connection and use a browser with WebGL enabled.";
});