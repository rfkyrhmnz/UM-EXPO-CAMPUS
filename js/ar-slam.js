/* ============================================================================
   ar-slam.js — 6-DoF World-Tracking SLAM AR untuk HP Android tanpa ARCore
   Menggunakan 8th Wall Distributed Engine Binary (@8thwall/engine-binary@1, gratis/Rp0)
   + Three.js r165 + RoomEnvironment + Contact AO + ShadowMaterial.
   - Dimuat secara LAZY hanya di Android non-WebXR (0 KB untuk iPhone/Desktop/ARCore Chrome).
   - Cakra 3D menempel nyata di permukaan meja/lantai dengan 6-DoF SLAM + hitTest 3D:
       * Mengunci ke titik permukaan nyata (DETECTED_SURFACE / FEATURE_POINT / ESTIMATED_SURFACE)
       * Bayangan kontak langsung di bawah kedua sepatu + bayangan arah lembut + adaptasi cahaya ruang
       * Ketuk layar pada lantai/meja untuk menaruh/memindah Cakra
       * Geser 1 jari horizontal untuk memutar Cakra 360° di tempat
       * Cubit 2 jari untuk memperbesar/memperkecil Cakra
       * Posisikan Ulang (XR8.XrController.recenter) & Ambil Foto (CanvasScreenshot)
   ============================================================================ */
(function () {
  "use strict";

  const XR8_URL = "https://cdn.jsdelivr.net/npm/@8thwall/engine-binary@1/dist/xr.js";
  const THREE_URL = "https://cdn.jsdelivr.net/npm/three@0.165.0/+esm";
  const GLTF_URL = "https://cdn.jsdelivr.net/npm/three@0.165.0/examples/jsm/loaders/GLTFLoader.js/+esm";
  const ENV_URL = "https://cdn.jsdelivr.net/npm/three@0.165.0/examples/jsm/environments/RoomEnvironment.js/+esm";

  let xr8Promise = null;
  let threePromise = null;

  function loadXR8() {
    if (window.XR8) return Promise.resolve(window.XR8);
    if (xr8Promise) return xr8Promise;
    xr8Promise = new Promise((resolve, reject) => {
      const done = () => {
        if (window.XR8) resolve(window.XR8);
        else reject(new Error("XR8 failed to initialize"));
      };
      window.addEventListener("xrloaded", done, { once: true });

      const existing = document.querySelector(`script[src="${XR8_URL}"]`);
      if (existing) {
        if (window.XR8) resolve(window.XR8);
        return;
      }
      const s = document.createElement("script");
      s.src = XR8_URL;
      s.async = true;
      s.crossOrigin = "anonymous";
      s.setAttribute("data-preload-chunks", "slam");
      s.onerror = () => {
        xr8Promise = null;
        reject(new Error("Gagal memuat mesin SLAM 8th Wall."));
      };
      document.head.appendChild(s);
    });
    return xr8Promise;
  }

  function loadThreeDeps() {
    if (threePromise) return threePromise;
    threePromise = Promise.all([
      import(THREE_URL),
      import(GLTF_URL),
      import(ENV_URL),
    ]).then(([THREEMod, gltfMod, envMod]) => {
      const THREE = Object.assign({}, THREEMod);
      window.THREE = THREE;
      return {
        THREE,
        GLTFLoader: gltfMod.GLTFLoader,
        RoomEnvironment: envMod.RoomEnvironment,
      };
    }).catch((err) => {
      threePromise = null;
      throw err;
    });
    return threePromise;
  }

  function createContactAoTexture(THREE) {
    const size = 256;
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");

    /* Ambient occlusion lembut di bawah keseluruhan siluet Cakra */
    const base = ctx.createRadialGradient(128, 134, 8, 128, 134, 112);
    base.addColorStop(0, "rgba(8, 14, 28, 0.30)");
    base.addColorStop(0.52, "rgba(8, 14, 28, 0.14)");
    base.addColorStop(1, "rgba(8, 14, 28, 0)");
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);

    /* Bayangan kontak rapat tepat di bawah telapak sepatu kiri & kanan */
    const drawFoot = (cx, cy, rx, ry, alpha) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, ry / rx);
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, rx);
      g.addColorStop(0, `rgba(4, 9, 20, ${alpha})`);
      g.addColorStop(0.58, `rgba(4, 9, 20, ${alpha * 0.48})`);
      g.addColorStop(1, "rgba(4, 9, 20, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    drawFoot(96, 132, 40, 34, 0.56);
    drawFoot(164, 130, 40, 34, 0.56);

    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function preload() {
    loadXR8().catch(() => {});
    loadThreeDeps().catch(() => {});
  }

  async function startSlamSession({ canvas, modelUrl, onStatus, onError }) {
    const [XR8, deps] = await Promise.all([loadXR8(), loadThreeDeps()]);
    const { THREE, GLTFLoader, RoomEnvironment } = deps;

    let running = true;
    let cakraPivot = null;
    let cakraScale = 1.45; /* ~48 cm tinggi agar terlihat jelas & proporsional di lantai/meja */
    let needsAutoPlace = true;
    let userHasPlaced = false;
    let hasLockedRealSurface = false;
    let hasRealityPose = false;
    let realityFrames = 0;
    let autoPlaceAfterFrame = 4;
    let surfaceY = 0;
    let smoothTargetPos = null;
    let settlePop = 1;
    let dirLight = null;
    let groundMesh = null;
    let aoTex = null;
    let pmrem = null;
    let envRT = null;
    let resizeHandler = null;
    let detachGestures = null;
    let activeCamera = null;
    let activeRenderer = null;

    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const hitPoint = new THREE.Vector3();

    function syncCanvasSize() {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = Math.max(320, Math.round(window.innerWidth));
      const cssH = Math.max(320, Math.round(window.innerHeight));
      const w = Math.round(cssW * dpr);
      const h = Math.round(cssH * dpr);
      canvas.style.width = "100%";
      canvas.style.height = "100%";
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    }

    function updateLightTarget() {
      if (!dirLight || !cakraPivot) return;
      dirLight.position.set(
        cakraPivot.position.x + 1.1,
        cakraPivot.position.y + 3.8,
        cakraPivot.position.z + 1.4
      );
      dirLight.target.position.copy(cakraPivot.position);
      dirLight.target.updateMatrixWorld();
      if (groundMesh) {
        groundMesh.position.set(cakraPivot.position.x, surfaceY, cakraPivot.position.z);
      }
    }

    function syncCameraMatrices() {
      if (!activeCamera) return;
      activeCamera.updateMatrixWorld(true);
      /* XR8.Threejs mengisi camera.projectionMatrix langsung tanpa memperbarui projectionMatrixInverse */
      activeCamera.projectionMatrixInverse.copy(activeCamera.projectionMatrix).invert();
    }

    function faceCakraToCamera() {
      if (!cakraPivot || !activeCamera) return;
      const dx = activeCamera.position.x - cakraPivot.position.x;
      const dz = activeCamera.position.z - cakraPivot.position.z;
      const horizDist = Math.hypot(dx, dz);
      if (horizDist > 0.22) {
        cakraPivot.rotation.y = Math.atan2(dx, dz);
      } else {
        /* Saat kamera menghadap lurus ke bawah, hadapkan Cakra searah sisi bawah layar */
        const down = new THREE.Vector3(0, -1, 0).applyQuaternion(activeCamera.quaternion);
        cakraPivot.rotation.y = Math.atan2(down.x, down.z);
      }
    }

    /* Cari titik permukaan nyata 3D menggunakan hitTest bawaan 8th Wall SLAM
       (mengunci ketinggian meja/lantai sebenarnya agar tidak bergeser saat HP digerakkan) */
    function querySlamSurfaceHit(nx, ny, realOnly = false) {
      if (!activeCamera || !XR8.XrController || typeof XR8.XrController.hitTest !== "function") {
        return null;
      }
      let hits = [];
      try {
        const types = realOnly
          ? ["DETECTED_SURFACE", "FEATURE_POINT"]
          : ["DETECTED_SURFACE", "FEATURE_POINT", "ESTIMATED_SURFACE"];
        hits = XR8.XrController.hitTest(nx, ny, types) || [];
      } catch (e) {
        return null;
      }
      if (!hits.length) return null;

      const isValid = (h) => {
        if (!h || !h.position) return false;
        const { x, y, z } = h.position;
        if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return false;
        const dist = Math.hypot(
          x - activeCamera.position.x,
          y - activeCamera.position.y,
          z - activeCamera.position.z
        );
        return dist >= 0.35 && dist <= 5.5;
      };

      const detected = hits.find((h) => h.type === "DETECTED_SURFACE" && isValid(h));
      if (detected) return { ...detected, isReal: true };

      /* Untuk FEATURE_POINT, pilih titik di bawah ketinggian kamera agar mengunci meja/lantai, bukan tembok/atap */
      const feature = hits.find(
        (h) => h.type === "FEATURE_POINT" && isValid(h) && h.position.y <= activeCamera.position.y - 0.12
      );
      if (feature) return { ...feature, isReal: true };

      if (realOnly) return null;

      const estimated = hits.find((h) => h.type === "ESTIMATED_SURFACE" && isValid(h));
      if (estimated) return { ...estimated, isReal: false };

      return null;
    }

    function applyPlacement(x, y, z, { smooth = false, pop = false } = {}) {
      if (!cakraPivot) return;
      surfaceY = y;
      groundPlane.constant = -surfaceY;
      if (smooth && cakraPivot.visible) {
        smoothTargetPos = new THREE.Vector3(x, y, z);
      } else {
        smoothTargetPos = null;
        cakraPivot.position.set(x, y, z);
      }
      faceCakraToCamera();
      cakraPivot.visible = true;
      if (pop) settlePop = 0.88;
      updateLightTarget();
    }

    function placeInFrontOfCamera(distanceMeters = 1.45) {
      if (!cakraPivot || !activeCamera) return;
      syncCameraMatrices();

      /* 1. Coba kunci langsung ke permukaan nyata 3D via SLAM hitTest tepat di bawah pusat layar */
      const slamHit = querySlamSurfaceHit(0.5, 0.58, false);
      if (slamHit) {
        hasLockedRealSurface = slamHit.isReal;
        applyPlacement(slamHit.position.x, slamHit.position.y, slamHit.position.z);
        return;
      }

      /* 2. Fallback: raycast dari sedikit di bawah tengah layar (NDC 0, -0.15) ke bidang y = surfaceY */
      ndc.set(0, -0.15);
      raycaster.setFromCamera(ndc, activeCamera);
      if (raycaster.ray.intersectPlane(groundPlane, hitPoint)) {
        const totalDist = hitPoint.distanceTo(activeCamera.position);
        if (Number.isFinite(totalDist) && totalDist >= 0.45 && totalDist <= 6.0) {
          applyPlacement(hitPoint.x, surfaceY, hitPoint.z);
          return;
        }
      }

      /* 3. Fallback bila kamera menghadap datar/ke atas: taruh di depan kamera pada y = surfaceY */
      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(activeCamera.quaternion);
      forward.y = 0;
      if (forward.lengthSq() < 1e-4) forward.set(0, 0, -1);
      forward.normalize();
      applyPlacement(
        activeCamera.position.x + forward.x * distanceMeters,
        surfaceY,
        activeCamera.position.z + forward.z * distanceMeters
      );
    }

    function placeAtScreenPoint(clientX, clientY) {
      if (!cakraPivot || !activeCamera) return false;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return false;
      syncCameraMatrices();

      const nx = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const ny = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));

      /* 1. Utamakan hitTest 3D SLAM agar Cakra menempel di ketinggian meja/lantai sebenarnya */
      const slamHit = querySlamSurfaceHit(nx, ny, false);
      if (slamHit) {
        userHasPlaced = true;
        hasLockedRealSurface = slamHit.isReal;
        applyPlacement(slamHit.position.x, slamHit.position.y, slamHit.position.z, { pop: true });
        if (onStatus) {
          onStatus("Cakra terkunci di titik baru! Geser 1 jari putar · Cubit 2 jari ubah ukuran");
        }
        return true;
      }

      /* 2. Fallback raycast bidang lantai aktif */
      ndc.x = nx * 2 - 1;
      ndc.y = -ny * 2 + 1;
      raycaster.setFromCamera(ndc, activeCamera);
      if (!raycaster.ray.intersectPlane(groundPlane, hitPoint)) return false;

      const totalDist = hitPoint.distanceTo(activeCamera.position);
      if (!Number.isFinite(totalDist) || totalDist < 0.35) return false;
      const dx = hitPoint.x - activeCamera.position.x;
      const dz = hitPoint.z - activeCamera.position.z;
      const horizDist = Math.hypot(dx, dz);
      let px = hitPoint.x;
      let pz = hitPoint.z;
      /* Batasi jarak horizontal maks 5.5m agar ketukan dekat cakrawala tidak melempar Cakra terlalu jauh */
      if (horizDist > 5.5) {
        const ratio = 5.5 / horizDist;
        px = activeCamera.position.x + dx * ratio;
        pz = activeCamera.position.z + dz * ratio;
      }
      userHasPlaced = true;
      applyPlacement(px, surfaceY, pz, { pop: true });
      if (onStatus) {
        onStatus("Cakra terkunci di titik baru! Geser 1 jari putar · Cubit 2 jari ubah ukuran");
      }
      return true;
    }

    function attachGestures() {
      const pointers = new Map();
      let downX = 0;
      let downY = 0;
      let lastX = 0;
      let downTime = 0;
      let movedDist = 0;
      let wasMulti = false;
      let startPinchDist = 1;
      let startScale = cakraScale;

      const onDown = (e) => {
        if (!running) return;
        e.preventDefault();
        try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pointers.size === 1) {
          downX = lastX = e.clientX;
          downY = e.clientY;
          downTime = Date.now();
          movedDist = 0;
          wasMulti = false;
        } else if (pointers.size === 2) {
          wasMulti = true;
          const pts = [...pointers.values()];
          startPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
          startScale = cakraScale;
        }
      };

      const onMove = (e) => {
        if (!pointers.has(e.pointerId)) return;
        e.preventDefault();
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pointers.size === 1 && !wasMulti) {
          const dx = e.clientX - lastX;
          lastX = e.clientX;
          movedDist = Math.max(movedDist, Math.hypot(e.clientX - downX, e.clientY - downY));
          if (movedDist > 10 && cakraPivot) {
            cakraPivot.rotation.y += dx * 0.014;
          }
        } else if (pointers.size >= 2 && cakraPivot) {
          const pts = [...pointers.values()];
          const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
          cakraScale = Math.max(0.45, Math.min(2.6, startScale * (dist / startPinchDist)));
          cakraPivot.scale.setScalar(cakraScale);
        }
      };

      const onUp = (e) => {
        const hadPtr = pointers.has(e.pointerId);
        pointers.delete(e.pointerId);
        if (hadPtr && pointers.size === 0 && !wasMulti && movedDist < 12 && (Date.now() - downTime) < 340) {
          placeAtScreenPoint(e.clientX, e.clientY);
        }
      };

      canvas.addEventListener("pointerdown", onDown, { passive: false });
      canvas.addEventListener("pointermove", onMove, { passive: false });
      canvas.addEventListener("pointerup", onUp);
      canvas.addEventListener("pointercancel", onUp);

      return () => {
        canvas.removeEventListener("pointerdown", onDown);
        canvas.removeEventListener("pointermove", onMove);
        canvas.removeEventListener("pointerup", onUp);
        canvas.removeEventListener("pointercancel", onUp);
      };
    }

    let started = false;
    let startResolve = null;
    let startReject = null;
    const startGate = new Promise((res, rej) => {
      startResolve = res;
      startReject = rej;
    });

    const cakraWorldModule = {
      name: "um-cakra-slam-world",
      onAttach: () => {
        syncCanvasSize();
      },
      onStart: ({ canvasWidth, canvasHeight }) => {
        try {
          const xrSceneObj = XR8.Threejs.xrScene();
          const { scene, camera, renderer } = xrSceneObj;
          activeCamera = camera;
          activeRenderer = renderer;

          renderer.outputColorSpace = THREE.SRGBColorSpace;
          renderer.toneMapping = THREE.ACESFilmicToneMapping;
          renderer.toneMappingExposure = 1.04;
          renderer.shadowMap.enabled = true;
          renderer.shadowMap.type = THREE.PCFSoftShadowMap;
          if (canvasWidth && canvasHeight) {
            renderer.setPixelRatio(1);
            renderer.setSize(canvasWidth, canvasHeight, false);
          }
          canvas.style.width = "100%";
          canvas.style.height = "100%";

          /* Pencahayaan PBR + RoomEnvironment agar mahkota & bintang emas Cakra berkilau alami */
          try {
            pmrem = new THREE.PMREMGenerator(renderer);
            envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
            scene.environment = envRT.texture;
          } catch (e) {}

          const hemi = new THREE.HemisphereLight(0xffffff, 0x3b4d71, 1.28);
          scene.add(hemi);

          dirLight = new THREE.DirectionalLight(0xfff8eb, 1.5);
          dirLight.position.set(1.1, 3.8, 1.4);
          dirLight.castShadow = true;
          dirLight.shadow.mapSize.width = 1024;
          dirLight.shadow.mapSize.height = 1024;
          dirLight.shadow.camera.near = 0.5;
          dirLight.shadow.camera.far = 14;
          dirLight.shadow.camera.left = -2.0;
          dirLight.shadow.camera.right = 2.0;
          dirLight.shadow.camera.top = 2.0;
          dirLight.shadow.camera.bottom = -2.0;
          dirLight.shadow.bias = -0.0004;
          dirLight.shadow.normalBias = 0.012;
          dirLight.shadow.radius = 3;
          scene.add(dirLight);
          scene.add(dirLight.target);

          const rimLight = new THREE.DirectionalLight(0xd4e6ff, 0.42);
          rimLight.position.set(-2.2, 2.0, -2.0);
          scene.add(rimLight);

          /* Bidang penerima bayangan arah di permukaan dunia nyata (y = surfaceY) */
          const gGeo = new THREE.PlaneGeometry(16, 16);
          gGeo.rotateX(-Math.PI / 2);
          const gMat = new THREE.ShadowMaterial({ opacity: 0.42 });
          groundMesh = new THREE.Mesh(gGeo, gMat);
          groundMesh.receiveShadow = true;
          scene.add(groundMesh);

          /* Posisi awal kamera 1.15m di atas bidang lantai y = 0 dengan orientasi netral */
          camera.position.set(0, 1.15, 0);
          camera.quaternion.set(0, 0, 0, 1);
          XR8.XrController.updateCameraProjectionMatrix({
            origin: camera.position,
            facing: camera.quaternion,
          });

          /* Pivot Cakra 3D di permukaan nyata (tanpa cincin ijo/kuning — murni bayangan kontak alami) */
          cakraPivot = new THREE.Group();
          cakraPivot.position.set(0, 0, -1.45);
          cakraPivot.scale.setScalar(cakraScale);
          cakraPivot.visible = false;
          scene.add(cakraPivot);
          needsAutoPlace = true;
          autoPlaceAfterFrame = 4;
          updateLightTarget();

          const loader = new GLTFLoader();
          loader.load(
            modelUrl,
            (gltf) => {
              if (!running || !cakraPivot) return;
              const root = gltf.scene;
              root.traverse((obj) => {
                if (obj.isMesh) {
                  obj.castShadow = true;
                  obj.receiveShadow = false;
                }
              });
              cakraPivot.add(root);

              /* Tambahkan bayangan kontak AO lembut tepat di bawah kedua sepatu emas Cakra */
              try {
                const localBox = new THREE.Box3().setFromObject(root);
                const bSize = localBox.getSize(new THREE.Vector3());
                const bCenter = localBox.getCenter(new THREE.Vector3());
                aoTex = createContactAoTexture(THREE);
                const aoW = Math.max(0.22, bSize.x * 0.94);
                const aoD = Math.max(0.18, bSize.z * 1.45);
                const aoGeo = new THREE.PlaneGeometry(aoW, aoD);
                aoGeo.rotateX(-Math.PI / 2);
                const aoMat = new THREE.MeshBasicMaterial({
                  map: aoTex,
                  transparent: true,
                  depthWrite: false,
                  polygonOffset: true,
                  polygonOffsetFactor: -1,
                });
                const aoMesh = new THREE.Mesh(aoGeo, aoMat);
                aoMesh.position.set(bCenter.x, 0.0012, bCenter.z + 0.006);
                cakraPivot.add(aoMesh);
              } catch (e) {}

              needsAutoPlace = true;
              updateLightTarget();
              if (onStatus) {
                onStatus("AR 6-DoF aktif! Ketuk lantai/meja untuk mengunci Cakra · Geser 1 jari putar · Cubit 2 jari ubah ukuran");
              }
            },
            undefined,
            (err) => {
              if (onError) onError(err);
            }
          );

          detachGestures = attachGestures();
          resizeHandler = () => syncCanvasSize();
          window.addEventListener("resize", resizeHandler);
          window.addEventListener("orientationchange", resizeHandler);

          started = true;
          if (startResolve) startResolve();
        } catch (err) {
          if (startReject) startReject(err);
        }
      },
      onUpdate: ({ processCpuResult }) => {
        const reality = processCpuResult && processCpuResult.reality;
        if (reality && reality.intrinsics) {
          hasRealityPose = true;
          realityFrames += 1;

          /* Adaptasi pencahayaan Cakra mengikuti tingkat terang-gelap ruangan asli */
          if (activeRenderer && reality.lighting && Number.isFinite(reality.lighting.exposure)) {
            const targetExp = Math.max(0.80, Math.min(1.22, 1.04 + reality.lighting.exposure * 0.22));
            activeRenderer.toneMappingExposure += (targetExp - activeRenderer.toneMappingExposure) * 0.08;
          }
        }

        if (
          needsAutoPlace &&
          hasRealityPose &&
          realityFrames >= autoPlaceAfterFrame &&
          cakraPivot &&
          activeCamera &&
          cakraPivot.children.length > 0
        ) {
          needsAutoPlace = false;
          placeInFrontOfCamera(1.45);
        } else if (
          !needsAutoPlace &&
          !userHasPlaced &&
          !hasLockedRealSurface &&
          hasRealityPose &&
          reality &&
          reality.trackingStatus === "NORMAL" &&
          realityFrames % 6 === 0 &&
          cakraPivot &&
          cakraPivot.visible
        ) {
          /* Begitu SLAM mengunci permukaan nyata (DETECTED_SURFACE / FEATURE_POINT), rapatkan posisi Cakra mulus */
          const realHit = querySlamSurfaceHit(0.5, 0.58, true);
          if (realHit) {
            hasLockedRealSurface = true;
            applyPlacement(realHit.position.x, realHit.position.y, realHit.position.z, { smooth: true });
          }
        }

        /* Interpolasi halus saat Cakra merapat ke permukaan nyata atau efek mendarat ringan saat diketuk */
        if (smoothTargetPos && cakraPivot) {
          cakraPivot.position.lerp(smoothTargetPos, 0.22);
          if (cakraPivot.position.distanceTo(smoothTargetPos) < 0.004) {
            cakraPivot.position.copy(smoothTargetPos);
            smoothTargetPos = null;
          }
          updateLightTarget();
        }
        if (settlePop < 0.999 && cakraPivot) {
          settlePop += (1 - settlePop) * 0.28;
          if (settlePop > 0.998) settlePop = 1;
          cakraPivot.scale.setScalar(cakraScale * settlePop);
        }
      },
      onCanvasSizeChange: ({ canvasWidth, canvasHeight }) => {
        try {
          const { renderer } = XR8.Threejs.xrScene();
          if (renderer && canvasWidth && canvasHeight) {
            renderer.setPixelRatio(1);
            renderer.setSize(canvasWidth, canvasHeight, false);
          }
          canvas.style.width = "100%";
          canvas.style.height = "100%";
        } catch (e) {}
      },
      onCameraStatusChange: ({ status }) => {
        if (status === "failed" && !started && startReject) {
          startReject(new Error("CAMERA_FAILED"));
        }
      },
      onException: (err) => {
        if (!started && startReject) startReject(err || new Error("XR8_EXCEPTION"));
        else if (onError) onError(err);
      },
    };

    try {
      XR8.stop();
    } catch (e) {}
    try {
      XR8.clearCameraPipelineModules();
    } catch (e) {}

    XR8.XrController.configure({
      scale: "responsive",
      disableWorldTracking: false,
      enableLighting: true,
    });

    const threeStateSyncModule = {
      name: "um-three-state-sync",
      onRender: () => {
        try {
          const xrSc = XR8.Threejs.xrScene();
          if (xrSc && xrSc.renderer && typeof xrSc.renderer.resetState === "function") {
            xrSc.renderer.resetState();
          }
        } catch (e) {}
      },
    };

    XR8.addCameraPipelineModules([
      XR8.GlTextureRenderer.pipelineModule(),
      threeStateSyncModule,
      XR8.Threejs.pipelineModule(),
      XR8.XrController.pipelineModule(),
      XR8.CanvasScreenshot.pipelineModule(),
      cakraWorldModule,
    ]);

    syncCanvasSize();
    XR8.run({
      canvas,
      cameraConfig: { direction: XR8.XrConfig.camera().BACK },
      allowedDevices: XR8.XrConfig.device().ANY,
    });

    /* Timeout guard 9 detik jika kamera/SLAM gagal inisialisasi pada perangkat ekstrem */
    const timeoutId = setTimeout(() => {
      if (!started && startReject) startReject(new Error("SLAM_INIT_TIMEOUT"));
    }, 9000);

    try {
      await startGate;
    } catch (err) {
      clearTimeout(timeoutId);
      running = false;
      try { XR8.stop(); } catch (e) {}
      try { XR8.clearCameraPipelineModules(); } catch (e) {}
      throw err;
    }
    clearTimeout(timeoutId);

    return {
      recenter() {
        try { XR8.XrController.recenter(); } catch (e) {}
        cakraScale = 1.45;
        surfaceY = 0;
        groundPlane.constant = 0;
        userHasPlaced = false;
        hasLockedRealSurface = false;
        smoothTargetPos = null;
        settlePop = 1;
        if (cakraPivot) {
          cakraPivot.scale.setScalar(cakraScale);
        }
        autoPlaceAfterFrame = realityFrames + 2;
        needsAutoPlace = true;
        if (onStatus) onStatus("Posisi Cakra diatur ulang di depan kamera!");
      },
      resetScale() {
        cakraScale = 1.45;
        settlePop = 1;
        if (cakraPivot) {
          cakraPivot.scale.setScalar(cakraScale);
        }
      },
      async takePhotoBlob() {
        const base64 = await XR8.CanvasScreenshot.takeScreenshot();
        const res = await fetch(`data:image/jpeg;base64,${base64}`);
        return await res.blob();
      },
      stop() {
        running = false;
        if (detachGestures) { detachGestures(); detachGestures = null; }
        if (resizeHandler) {
          window.removeEventListener("resize", resizeHandler);
          window.removeEventListener("orientationchange", resizeHandler);
          resizeHandler = null;
        }
        try { XR8.stop(); } catch (e) {}
        try { XR8.clearCameraPipelineModules(); } catch (e) {}
        if (aoTex) { try { aoTex.dispose(); } catch (e) {} aoTex = null; }
        if (envRT) { try { envRT.dispose(); } catch (e) {} envRT = null; }
        if (pmrem) { try { pmrem.dispose(); } catch (e) {} pmrem = null; }
        activeCamera = null;
        activeRenderer = null;
        cakraPivot = null;
      },
    };
  }

  window.UMSlamAR = { preload, startSlamSession };
})();
