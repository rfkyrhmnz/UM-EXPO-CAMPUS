/* ============================================================================
   ar-slam.js — 6-DoF World-Tracking SLAM AR untuk HP Android tanpa ARCore
   Menggunakan 8th Wall Distributed Engine Binary (@8thwall/engine-binary@1, gratis/Rp0)
   + Three.js r165 + RoomEnvironment + ShadowMaterial.
   - Dimuat secara LAZY hanya di Android non-WebXR (0 KB untuk iPhone/Desktop/ARCore Chrome).
   - Cakra 3D menempel nyata di bidang lantai/meja (y = 0) dengan 6-DoF SLAM:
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

  function preload() {
    loadXR8().catch(() => {});
    loadThreeDeps().catch(() => {});
  }

  async function startSlamSession({ canvas, modelUrl, onStatus, onError }) {
    const [XR8, deps] = await Promise.all([loadXR8(), loadThreeDeps()]);
    const { THREE, GLTFLoader, RoomEnvironment } = deps;

    let running = true;
    let cakraPivot = null;
    let cakraScale = 1.45; /* ~48 cm tinggi di bidang y=0 agar terlihat jelas di lantai/meja */
    let needsAutoPlace = true;
    let hasRealityPose = false;
    let realityFrames = 0;
    let autoPlaceAfterFrame = 4;
    let dirLight = null;
    let groundMesh = null;
    let reticleMesh = null;
    let pmrem = null;
    let envRT = null;
    let resizeHandler = null;
    let detachGestures = null;
    let activeCamera = null;
    let activeScene = null;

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
        cakraPivot.position.x + 1.2,
        cakraPivot.position.y + 4.2,
        cakraPivot.position.z + 1.6
      );
      dirLight.target.position.copy(cakraPivot.position);
      dirLight.target.updateMatrixWorld();
      if (groundMesh) {
        groundMesh.position.set(cakraPivot.position.x, 0, cakraPivot.position.z);
      }
      if (reticleMesh) {
        reticleMesh.position.set(cakraPivot.position.x, 0.004, cakraPivot.position.z);
      }
    }

    function syncCameraMatrices() {
      if (!activeCamera) return;
      activeCamera.updateMatrixWorld(true);
      /* XR8.Threejs mengisi camera.projectionMatrix langsung tanpa memperbarui projectionMatrixInverse */
      activeCamera.projectionMatrixInverse.copy(activeCamera.projectionMatrix).invert();
    }

    function placeInFrontOfCamera(distanceMeters = 1.45) {
      if (!cakraPivot || !activeCamera) return;
      syncCameraMatrices();
      /* Raycast dari sedikit di bawah tengah layar (NDC 0, -0.15) ke bidang lantai/meja y = 0 */
      ndc.set(0, -0.15);
      raycaster.setFromCamera(ndc, activeCamera);
      if (raycaster.ray.intersectPlane(groundPlane, hitPoint)) {
        const dx = hitPoint.x - activeCamera.position.x;
        const dz = hitPoint.z - activeCamera.position.z;
        const horizDist = Math.hypot(dx, dz);
        const totalDist = hitPoint.distanceTo(activeCamera.position);
        if (Number.isFinite(totalDist) && totalDist >= 0.45 && totalDist <= 6.0) {
          cakraPivot.position.set(hitPoint.x, 0, hitPoint.z);
          if (horizDist > 0.22) {
            cakraPivot.rotation.y = Math.atan2(
              activeCamera.position.x - cakraPivot.position.x,
              activeCamera.position.z - cakraPivot.position.z
            );
          } else {
            /* Saat kamera menghadap lurus ke bawah, hadapkan Cakra searah sisi bawah layar */
            const down = new THREE.Vector3(0, -1, 0).applyQuaternion(activeCamera.quaternion);
            cakraPivot.rotation.y = Math.atan2(down.x, down.z);
          }
          cakraPivot.visible = true;
          if (reticleMesh) reticleMesh.visible = true;
          updateLightTarget();
          return;
        }
      }
      /* Fallback bila kamera menghadap datar/ke atas: taruh di depan kamera pada y = 0 */
      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(activeCamera.quaternion);
      forward.y = 0;
      if (forward.lengthSq() < 1e-4) forward.set(0, 0, -1);
      forward.normalize();
      cakraPivot.position.set(
        activeCamera.position.x + forward.x * distanceMeters,
        0,
        activeCamera.position.z + forward.z * distanceMeters
      );
      cakraPivot.rotation.y = Math.atan2(
        activeCamera.position.x - cakraPivot.position.x,
        activeCamera.position.z - cakraPivot.position.z
      );
      cakraPivot.visible = true;
      if (reticleMesh) reticleMesh.visible = true;
      updateLightTarget();
    }

    function placeAtScreenPoint(clientX, clientY) {
      if (!cakraPivot || !activeCamera) return false;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return false;
      syncCameraMatrices();
      ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, activeCamera);
      if (!raycaster.ray.intersectPlane(groundPlane, hitPoint)) return false;

      const totalDist = hitPoint.distanceTo(activeCamera.position);
      if (!Number.isFinite(totalDist) || totalDist < 0.35) return false;
      const dx = hitPoint.x - activeCamera.position.x;
      const dz = hitPoint.z - activeCamera.position.z;
      const horizDist = Math.hypot(dx, dz);
      /* Batasi jarak horizontal maks 5.5m agar ketukan dekat cakrawala tidak melempar Cakra terlalu jauh */
      if (horizDist > 5.5) {
        const ratio = 5.5 / horizDist;
        cakraPivot.position.set(
          activeCamera.position.x + dx * ratio,
          0,
          activeCamera.position.z + dz * ratio
        );
      } else {
        cakraPivot.position.set(hitPoint.x, 0, hitPoint.z);
      }
      if (horizDist > 0.22) {
        cakraPivot.rotation.y = Math.atan2(
          activeCamera.position.x - cakraPivot.position.x,
          activeCamera.position.z - cakraPivot.position.z
        );
      } else {
        const down = new THREE.Vector3(0, -1, 0).applyQuaternion(activeCamera.quaternion);
        cakraPivot.rotation.y = Math.atan2(down.x, down.z);
      }
      cakraPivot.visible = true;
      if (reticleMesh) reticleMesh.visible = true;
      updateLightTarget();
      if (onStatus) onStatus("Cakra menempel di titik baru! Geser 1 jari untuk putar, cubit 2 jari untuk ubah ukuran.");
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
          if (reticleMesh) reticleMesh.scale.setScalar(cakraScale * 0.72);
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
          activeScene = scene;
          activeCamera = camera;

          renderer.outputColorSpace = THREE.SRGBColorSpace;
          renderer.toneMapping = THREE.ACESFilmicToneMapping;
          renderer.toneMappingExposure = 1.08;
          renderer.shadowMap.enabled = true;
          renderer.shadowMap.type = THREE.PCFSoftShadowMap;
          if (canvasWidth && canvasHeight) {
            renderer.setPixelRatio(1);
            renderer.setSize(canvasWidth, canvasHeight, false);
          }
          canvas.style.width = "100%";
          canvas.style.height = "100%";

          /* Pencahayaan PBR + RoomEnvironment agar mahkota & bintang emas Cakra berkilau tajam */
          try {
            pmrem = new THREE.PMREMGenerator(renderer);
            envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
            scene.environment = envRT.texture;
          } catch (e) {}

          const hemi = new THREE.HemisphereLight(0xffffff, 0x3b4d71, 1.3);
          scene.add(hemi);

          dirLight = new THREE.DirectionalLight(0xfff8eb, 1.45);
          dirLight.position.set(1.2, 4.2, 1.6);
          dirLight.castShadow = true;
          dirLight.shadow.mapSize.width = 1024;
          dirLight.shadow.mapSize.height = 1024;
          dirLight.shadow.camera.near = 0.5;
          dirLight.shadow.camera.far = 14;
          dirLight.shadow.camera.left = -2.0;
          dirLight.shadow.camera.right = 2.0;
          dirLight.shadow.camera.top = 2.0;
          dirLight.shadow.camera.bottom = -2.0;
          dirLight.shadow.bias = -0.0005;
          scene.add(dirLight);
          scene.add(dirLight.target);

          const rimLight = new THREE.DirectionalLight(0xd4e6ff, 0.45);
          rimLight.position.set(-2.2, 2.0, -2.0);
          scene.add(rimLight);

          /* Bidang penerima bayangan di lantai dunia nyata (y = 0) */
          const gGeo = new THREE.PlaneGeometry(14, 14);
          gGeo.rotateX(-Math.PI / 2);
          const gMat = new THREE.ShadowMaterial({ opacity: 0.36 });
          groundMesh = new THREE.Mesh(gGeo, gMat);
          groundMesh.receiveShadow = true;
          scene.add(groundMesh);

          /* Cincin halus penanda jangkar lantai (hilang halus saat foto) */
          const rGeo = new THREE.RingGeometry(0.18, 0.21, 40);
          rGeo.rotateX(-Math.PI / 2);
          const rMat = new THREE.MeshBasicMaterial({
            color: 0xffc83d,
            transparent: true,
            opacity: 0.45,
            depthWrite: false,
          });
          reticleMesh = new THREE.Mesh(rGeo, rMat);
          reticleMesh.position.set(0, 0.004, -1.45);
          reticleMesh.visible = false;
          scene.add(reticleMesh);

          /* Posisi awal kamera 1.15m di atas bidang lantai y = 0 dengan orientasi netral (identitas) */
          camera.position.set(0, 1.15, 0);
          camera.quaternion.set(0, 0, 0, 1);
          XR8.XrController.updateCameraProjectionMatrix({
            origin: camera.position,
            facing: camera.quaternion,
          });

          /* Pivot Cakra 3D di y = 0 (sepatu rata menyentuh lantai!) */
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
              needsAutoPlace = true;
              updateLightTarget();
              if (onStatus) {
                onStatus("AR 6-DoF aktif! Ketuk lantai/meja untuk menaruh Cakra · Geser 1 jari putar · Cubit 2 jari ubah ukuran");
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
      enableLighting: false,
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
        if (cakraPivot) {
          cakraPivot.scale.setScalar(cakraScale);
          if (reticleMesh) reticleMesh.scale.setScalar(cakraScale * 0.72);
        }
        autoPlaceAfterFrame = realityFrames + 2;
        needsAutoPlace = true;
        if (onStatus) onStatus("Posisi Cakra diatur ulang di depan kamera!");
      },
      resetScale() {
        cakraScale = 1.45;
        if (cakraPivot) {
          cakraPivot.scale.setScalar(cakraScale);
          if (reticleMesh) reticleMesh.scale.setScalar(cakraScale * 0.72);
        }
      },
      async takePhotoBlob() {
        if (reticleMesh) reticleMesh.visible = false;
        /* Tunggu 1 frame agar cincin kuning tidak ikut terfoto */
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        let base64 = null;
        try {
          base64 = await XR8.CanvasScreenshot.takeScreenshot();
        } finally {
          if (reticleMesh) reticleMesh.visible = true;
        }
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
        if (envRT) { try { envRT.dispose(); } catch (e) {} envRT = null; }
        if (pmrem) { try { pmrem.dispose(); } catch (e) {} pmrem = null; }
        activeCamera = null;
        activeScene = null;
        cakraPivot = null;
      },
    };
  }

  window.UMSlamAR = { preload, startSlamSession };
})();
