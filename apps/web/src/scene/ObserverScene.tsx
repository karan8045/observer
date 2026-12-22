'use client';

import { Line } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useObserverStore } from '@/store/useObserverStore';
import { voidFloorFragmentShader, voidFloorVertexShader } from './shaders';
import { WorldObjects3D } from './WorldObjects3D';

function VoidFloor() {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const snapshot = useObserverStore((s) => s.snapshot);
  const playerPos = useObserverStore((s) => s.playerPos);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPlayerPos: { value: new THREE.Vector3(0, 0, 0) },
      uStability: { value: 0 },
      uFractured: { value: 0 },
    }),
    []
  );

  useFrame(({ clock }) => {
    if (!matRef.current) return;
    matRef.current.uniforms.uTime.value = clock.elapsedTime;
    matRef.current.uniforms.uPlayerPos.value.set(playerPos.x, 0, playerPos.z);
    matRef.current.uniforms.uStability.value = snapshot.globalStability;
    matRef.current.uniforms.uFractured.value = snapshot.timelines.length > 1 ? 1.0 : 0.0;
  });

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -12]} receiveShadow>
      <planeGeometry args={[120, 120, 1, 1]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={voidFloorVertexShader}
        fragmentShader={voidFloorFragmentShader}
        uniforms={uniforms}
      />
    </mesh>
  );
}

function CosmicParticles({ count = 900 }: { count?: number }) {
  const ptsRef = useRef<THREE.Points>(null);

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 68;
      arr[i * 3 + 1] = Math.random() * 14 + 0.4;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 70 - 12;
    }
    return arr;
  }, [count]);

  useFrame(({ clock }) => {
    if (!ptsRef.current) return;
    ptsRef.current.rotation.y = clock.elapsedTime * 0.008;
  });

  return (
    <points ref={ptsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.075}
        color="#22D3EE"
        transparent
        opacity={0.55}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}

function BrutalistArchitecture() {
  return (
    <group>
      {/* White Laboratory subtle floor pad */}
      <mesh position={[0, 0.015, -14.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[14, 13]} />
        <meshStandardMaterial color="#0F172A" roughness={0.85} metalness={0.15} />
      </mesh>

      {/* Monumental minimalist framing pillars flanking the lab */}
      {[
        [-6.6, 3.8, -8.2],
        [6.6, 3.8, -8.2],
        [-6.6, 3.8, -20.8],
        [6.6, 3.8, -20.8],
        [-4.5, 4.8, -26],
        [4.5, 4.8, -26],
        [11.5, 3.4, -11.5],
        [11.5, 3.4, -16.5],
        [-11.5, 3.4, -11.5],
        [-11.5, 3.4, -16.5],
      ].map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]} castShadow receiveShadow>
          <boxGeometry args={[0.75, y * 2, 0.75]} />
          <meshStandardMaterial color="#0E1320" metalness={0.4} roughness={0.6} />
        </mesh>
      ))}

      {/* Overhead light beams over White Laboratory */}
      {[-10.5, -14.5, -18.5].map((z, i) => (
        <group key={i} position={[0, 7.2, z]}>
          <mesh>
            <boxGeometry args={[11.2, 0.14, 0.28]} />
            <meshBasicMaterial color="#F1F5F9" />
          </mesh>
          <pointLight color="#E2E8F0" intensity={10} distance={22} decay={1.6} />
        </group>
      ))}

      {/* Fracture chamber ambient crimson light */}
      <pointLight position={[-14, 4.5, -14]} color="#EF4444" intensity={12} distance={20} decay={1.5} />

      {/* Archive / Final Room ambient violet light */}
      <pointLight position={[0, 5.2, -28.5]} color="#8B5CF6" intensity={12} distance={22} decay={1.5} />

      {/* Corridor directional cyan marker */}
      <pointLight position={[14, 4.2, -14]} color="#22D3EE" intensity={10} distance={18} decay={1.5} />
    </group>
  );
}

function ArtificialObserversAndGhosts() {
  const snapshot = useObserverStore((s) => s.snapshot);
  const dimensionalLens = useObserverStore((s) => s.dimensionalLens);
  const instrument = useObserverStore((s) => s.instrument);

  const nonPlayerObservers = snapshot.observers.filter((o) => o.kind !== 'PLAYER' && o.active);
  const showCausal = instrument === 'CAUSALITY_TRACKER' || dimensionalLens;

  return (
    <group>
      {nonPlayerObservers.map((obs) => {
        const end = [
          obs.position.x + obs.forward.x * 4.5,
          obs.position.y + obs.forward.y * 4.5,
          obs.position.z + obs.forward.z * 4.5,
        ] as [number, number, number];
        return (
          <group key={obs.id} position={[obs.position.x, obs.position.y, obs.position.z]}>
            <mesh castShadow>
              {obs.kind === 'DRONE' ? (
                <octahedronGeometry args={[0.28, 0]} />
              ) : obs.kind === 'REMOTE_PLAYER' ? (
                <capsuleGeometry args={[0.25, 0.9, 6, 12]} />
              ) : (
                <boxGeometry args={[0.38, 0.38, 0.56]} />
              )}
              <meshStandardMaterial
                color={obs.color}
                emissive={obs.color}
                emissiveIntensity={0.65}
              />
            </mesh>
            {/* Sightline laser */}
            <Line
              points={[[0, 0, 0], [end[0] - obs.position.x, end[1] - obs.position.y, end[2] - obs.position.z]]}
              color={obs.color}
              transparent
              opacity={0.45}
              lineWidth={1}
            />
          </group>
        );
      })}

      {/* Causal dependency links */}
      {showCausal &&
        snapshot.dependencies.map((dep) => {
          const a = snapshot.objects.find((o) => o.id === dep.sourceObjectId);
          const b = snapshot.objects.find((o) => o.id === dep.targetObjectId);
          if (!a || !b) return null;
          return (
            <Line
              key={dep.id}
              points={[
                [a.position.x, a.position.y, a.position.z],
                [b.position.x, b.position.y, b.position.z],
              ]}
              color={dep.kind === 'SUPPORTS' ? '#F59E0B' : dep.kind === 'ENTANGLES' ? '#EF4444' : '#22D3EE'}
              lineWidth={1.5}
              dashed
              dashSize={0.35}
              gapSize={0.2}
            />
          );
        })}

      {/* Historical player movement echo trail (actual history) */}
      {(dimensionalLens || instrument === 'TEMPORAL_RECORDER') &&
        snapshot.playerGhostPaths.map((gp) => (
          <Line
            key={gp.id}
            points={gp.points.map((p) => [p.position.x, p.position.y - 0.85, p.position.z] as [number, number, number])}
            color="#8B5CF6"
            transparent
            opacity={0.55}
            lineWidth={1.2}
          />
        ))}
    </group>
  );
}

function FirstPersonController() {
  const { camera, gl } = useThree();
  const keysRef = useRef<Set<string>>(new Set());
  const yawRef = useRef(0);
  const pitchRef = useRef(0);
  const draggingRef = useRef(false);
  const lastMouseRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const velYRef = useRef(0);
  const onGroundRef = useRef(true);
  const simAccumRef = useRef(0);
  const fpsFramesRef = useRef(0);
  const fpsTimerRef = useRef(0);
  const flashlightRef = useRef<THREE.SpotLight>(null);
  const flashTarget = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    camera.position.set(0, 1.65, 0);
    camera.rotation.order = 'YXZ';
    const scene = gl.domElement;

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const store = useObserverStore.getState();
      const k = e.code;

      if (k === 'Escape') {
        if (store.activeModal !== 'NONE') store.setModal('NONE');
        else if (store.phase === 'PLAYING') store.setModal('PAUSE');
        return;
      }

      if (store.phase !== 'PLAYING') return;

      if (k === 'KeyB') {
        store.setEyesOpen(false);
        return;
      }
      if (k === 'KeyF') store.toggleFlashlight();
      if (k === 'KeyQ') store.cycleInstrument();
      if (k === 'KeyE') store.performInteract();
      if (k === 'KeyR') store.performRecordOrAnchor(false);
      if (k === 'KeyC') store.performRecordOrAnchor(true);
      if (k === 'KeyV') store.toggleDimensionalLens();
      if (k === 'KeyN') store.setModal(store.activeModal === 'NOTEBOOK' ? 'NONE' : 'NOTEBOOK');
      if (k === 'KeyM') store.setModal(store.activeModal === 'MAP' ? 'NONE' : 'MAP');
      if (k === 'KeyT') store.setModal(store.activeModal === 'TIMELINE' ? 'NONE' : 'TIMELINE');
      if (k === 'KeyH') store.toggleHudMinimal();
      if (k === 'Tab') {
        e.preventDefault();
        store.setModal(store.activeModal === 'INVENTORY' ? 'NONE' : 'INVENTORY');
      }

      keysRef.current.add(k);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
      if (e.code === 'KeyB') {
        useObserverStore.getState().setEyesOpen(true);
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      const store = useObserverStore.getState();
      if (store.phase !== 'PLAYING' || store.activeModal !== 'NONE') return;

      if (document.pointerLockElement === scene) {
        yawRef.current -= e.movementX * 0.0022;
        pitchRef.current = Math.max(
          -1.35,
          Math.min(1.35, pitchRef.current - e.movementY * 0.0022)
        );
      } else if (draggingRef.current) {
        const dx = e.clientX - lastMouseRef.current.x;
        const dy = e.clientY - lastMouseRef.current.y;
        lastMouseRef.current = { x: e.clientX, y: e.clientY };
        yawRef.current -= dx * 0.004;
        pitchRef.current = Math.max(-1.35, Math.min(1.35, pitchRef.current - dy * 0.004));
      }
    };

    const onMouseDown = (e: MouseEvent) => {
      if (e.button === 0) {
        draggingRef.current = true;
        lastMouseRef.current = { x: e.clientX, y: e.clientY };
      }
    };

    const onMouseUp = () => {
      draggingRef.current = false;
    };

    const onDoubleClick = () => {
      const store = useObserverStore.getState();
      if (store.phase === 'PLAYING' && store.activeModal === 'NONE') {
        scene.requestPointerLock?.();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('mousemove', onMouseMove);
    scene.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    scene.addEventListener('dblclick', onDoubleClick);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousemove', onMouseMove);
      scene.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      scene.removeEventListener('dblclick', onDoubleClick);
    };
  }, [camera, gl]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    const store = useObserverStore.getState();

    // Handle teleports from Universe Map
    if (store.teleportTarget) {
      camera.position.set(store.teleportTarget.x, store.teleportTarget.y, store.teleportTarget.z);
      store.consumeTeleport();
    }

    // FPS tracking
    fpsFramesRef.current += 1;
    fpsTimerRef.current += dt;
    if (fpsTimerRef.current >= 0.6) {
      store.setFpsEstimate(Math.round(fpsFramesRef.current / fpsTimerRef.current));
      fpsFramesRef.current = 0;
      fpsTimerRef.current = 0;
    }

    if (store.phase === 'PLAYING' && store.activeModal === 'NONE') {
      camera.rotation.set(pitchRef.current, yawRef.current, 0, 'YXZ');

      const keys = keysRef.current;
      const forward = new THREE.Vector3(-Math.sin(yawRef.current), 0, -Math.cos(yawRef.current));
      const right = new THREE.Vector3(Math.cos(yawRef.current), 0, -Math.sin(yawRef.current));
      const move = new THREE.Vector3();

      if (keys.has('KeyW') || keys.has('ArrowUp')) move.add(forward);
      if (keys.has('KeyS') || keys.has('ArrowDown')) move.sub(forward);
      if (keys.has('KeyD') || keys.has('ArrowRight')) move.add(right);
      if (keys.has('KeyA') || keys.has('ArrowLeft')) move.sub(right);

      const sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
      const crouch = keys.has('ControlLeft') || keys.has('ControlRight');
      const speed = sprint ? 7.8 : crouch ? 2.6 : 4.8;

      if (move.lengthSq() > 0) {
        move.normalize().multiplyScalar(speed * dt);
        camera.position.add(move);
      }

      // Vertical jump / crouch kinematics
      const baseHeight = crouch ? 1.05 : 1.65;
      if (keys.has('Space') && onGroundRef.current) {
        velYRef.current = 5.4;
        onGroundRef.current = false;
      }
      velYRef.current -= 14 * dt;
      camera.position.y += velYRef.current * dt;
      if (camera.position.y <= baseHeight) {
        camera.position.y = baseHeight;
        velYRef.current = 0;
        onGroundRef.current = true;
      }

      // Keep within playable boundary
      camera.position.x = Math.max(-34, Math.min(34, camera.position.x));
      camera.position.z = Math.max(-38, Math.min(18, camera.position.z));
    } else if (store.phase === 'OPENING') {
      // Slow contemplative drift in void before [OBSERVE]
      yawRef.current += dt * 0.04;
      camera.rotation.set(0.05, yawRef.current, 0, 'YXZ');
    }

    // Determine gaze forward vector & closest targeted object under reticle
    const gazeDir = new THREE.Vector3();
    camera.getWorldDirection(gazeDir);

    if (flashlightRef.current) {
      flashlightRef.current.position.copy(camera.position);
      flashTarget.position.copy(camera.position).addScaledVector(gazeDir, 8);
      flashTarget.updateMatrixWorld();
    }

    let bestId: string | null = null;
    let bestDist = 14;
    for (const obj of store.snapshot.objects) {
      const toObj = new THREE.Vector3(
        obj.position.x - camera.position.x,
        obj.position.y - camera.position.y,
        obj.position.z - camera.position.z
      );
      const dist = toObj.length();
      if (dist > 14 || dist < 0.4) continue;
      toObj.normalize();
      const align = toObj.dot(gazeDir);
      if (align > 0.92 && dist < bestDist) {
        bestDist = dist;
        bestId = obj.id;
      }
    }
    if (bestId !== store.targetedObjectId) {
      store.setTargetedObjectId(bestId);
    }

    // Fixed simulation step (~10 Hz) for deterministic performance
    simAccumRef.current += dt;
    if (simAccumRef.current >= 0.12) {
      const stepDt = simAccumRef.current;
      simAccumRef.current = 0;
      store.updatePlayerPose(
        { x: camera.position.x, y: camera.position.y, z: camera.position.z },
        { x: gazeDir.x, y: gazeDir.y, z: gazeDir.z },
        yawRef.current,
        pitchRef.current
      );
      store.stepSimulation(stepDt);
    }
  });

  const flashlightOn = useObserverStore((s) => s.flashlightOn);
  const phase = useObserverStore((s) => s.phase);

  return (
    <>
      <primitive object={flashTarget} />
      <spotLight
        ref={flashlightRef}
        target={flashTarget}
        color="#F1F5F9"
        intensity={phase === 'PLAYING' && flashlightOn ? 18 : 0}
        angle={0.48}
        penumbra={0.65}
        distance={26}
        decay={1.4}
      />
    </>
  );
}

export function ObserverScene() {
  const snapshot = useObserverStore((s) => s.snapshot);
  const targetedObjectId = useObserverStore((s) => s.targetedObjectId);
  const dimensionalLens = useObserverStore((s) => s.dimensionalLens);
  const graphics = useObserverStore((s) => s.graphics);
  const devMode = useObserverStore((s) => s.devMode);
  const phase = useObserverStore((s) => s.phase);

  const particleCount =
    graphics === 'LOW' ? 280 : graphics === 'MEDIUM' ? 600 : graphics === 'CINEMATIC' ? 1600 : 950;

  return (
    <div className="fixed inset-0 z-0 bg-[#020204]">
      <Canvas
        shadows={graphics !== 'LOW'}
        dpr={graphics === 'LOW' ? 1 : graphics === 'CINEMATIC' ? [1, 2] : [1, 1.5]}
        camera={{ fov: 68, near: 0.1, far: 120, position: [0, 1.65, 0] }}
        gl={{ antialias: graphics !== 'LOW', powerPreference: 'high-performance' }}
      >
        <color attach="background" args={['#020204']} />
        <fog attach="fog" args={['#020204', 12, 48]} />

        <ambientLight intensity={phase === 'OPENING' ? 0.08 : 0.28} color="#CBD5E1" />
        <directionalLight
          position={[8, 18, 6]}
          intensity={phase === 'OPENING' ? 0.15 : 0.85}
          color="#F1F5F9"
          castShadow={graphics !== 'LOW'}
        />

        <VoidFloor />
        <CosmicParticles count={particleCount} />
        <BrutalistArchitecture />

        <WorldObjects3D
          objects={snapshot.objects}
          targetedObjectId={targetedObjectId}
          dimensionalLens={dimensionalLens}
          observedClockTime={snapshot.observedClockTime}
          unwatchedClockTime={snapshot.unwatchedClockTime}
          devMode={devMode}
        />

        <ArtificialObserversAndGhosts />
        <FirstPersonController />
      </Canvas>
    </div>
  );
}
