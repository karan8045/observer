'use client';

import type { WorldObject } from '@observer/simulation';
import { Line, Text } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import {
  fracturePortalFragmentShader,
  fracturePortalVertexShader,
  probabilityCloudFragmentShader,
  probabilityCloudVertexShader,
} from './shaders';

const STATE_COLORS: Record<string, string> = {
  red: '#EF4444',
  red_door: '#EF4444',
  blue: '#22D3EE',
  blue_door: '#3B82F6',
  cyan: '#22D3EE',
  violet: '#8B5CF6',
  amber: '#F59E0B',
  white: '#F1F5F9',
  slate: '#64748B',
  portal: '#8B5CF6',
  empty_wall: '#334155',
  solid_bridge: '#F1F5F9',
  dissolved_gap: '#1E293B',
  open: '#22D3EE',
  closed: '#94A3B8',
  present: '#F1F5F9',
  absent: '#334155',
  default: '#94A3B8',
};

function resolveObjectColor(obj: WorldObject): string {
  const propOrder = ['color', 'state', 'existence', 'harmonic', 'destination', 'threshold'];
  for (const key of propOrder) {
    const val = obj.properties[key]?.observedState;
    if (val && STATE_COLORS[val]) return STATE_COLORS[val];
  }
  if (obj.anchored) return '#F59E0B';
  if (obj.entropy > 0.7) return '#22D3EE';
  return '#CBD5E1';
}

interface SingleObjectProps {
  obj: WorldObject;
  isTargeted: boolean;
  dimensionalLens: boolean;
  observedClockTime: number;
  unwatchedClockTime: number;
  devMode: boolean;
}

function SimulationObjectMesh({
  obj,
  isTargeted,
  dimensionalLens,
  observedClockTime,
  unwatchedClockTime,
  devMode,
}: SingleObjectProps) {
  const meshRef = useRef<THREE.Group>(null);
  const cloudMatRef = useRef<THREE.ShaderMaterial>(null);
  const portalMatRef = useRef<THREE.ShaderMaterial>(null);

  const cloudUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uEntropy: { value: obj.entropy },
      uColorA: { value: new THREE.Color('#22D3EE') },
      uColorB: { value: new THREE.Color('#8B5CF6') },
    }),
    []
  );

  const portalUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPrimary: { value: new THREE.Color(obj.kind === 'FRACTURE_NODE' ? '#EF4444' : '#8B5CF6') },
      uSecondary: { value: new THREE.Color(obj.kind === 'FRACTURE_NODE' ? '#F59E0B' : '#22D3EE') },
    }),
    [obj.kind]
  );

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    if (cloudMatRef.current) {
      cloudMatRef.current.uniforms.uTime.value = t;
      cloudMatRef.current.uniforms.uEntropy.value = Math.min(2, obj.entropy);
    }
    if (portalMatRef.current) {
      portalMatRef.current.uniforms.uTime.value = t;
    }
    if (meshRef.current) {
      if (obj.kind === 'SPHERE' && obj.id !== 'sphere_on_chair') {
        meshRef.current.rotation.y += delta * (obj.entropy > 0.4 ? 0.65 : 0.18);
      }
      if (obj.kind === 'FRACTURE_NODE') {
        meshRef.current.rotation.y += delta * 0.45;
      }
    }
  });

  const color = resolveObjectColor(obj);
  const isUnresolved = obj.entropy > 0.35;
  const emissiveIntensity = isTargeted ? 0.55 : obj.anchored ? 0.32 : isUnresolved ? 0.25 : 0.1;

  const isDoor = obj.kind === 'DOOR';
  const isPortal = obj.kind === 'PORTAL' || obj.kind === 'FRACTURE_NODE';
  const isClock = obj.kind === 'CLOCK';
  const isMirror = obj.kind === 'MIRROR';
  const isChair = obj.kind === 'CHAIR';
  const isBridge = obj.kind === 'BRIDGE';
  const isBox = obj.kind === 'BOX';
  const isTerminal = obj.kind === 'TERMINAL';

  const bridgeDissolved = isBridge && obj.properties.existence?.observedState === 'dissolved_gap';
  const boxOpened = isBox && obj.properties.seal?.observedState === 'open';
  const isAbsent = obj.properties.existence?.observedState === 'absent';

  const observedAngle = -observedClockTime * 0.7;
  const unwatchedAngle = -unwatchedClockTime * 0.7;

  return (
    <group
      position={[obj.position.x, obj.position.y, obj.position.z]}
      name={`sim-object-${obj.id}`}
      userData={{ objectId: obj.id }}
    >
      <group ref={meshRef}>
        {isDoor && (
          <group>
            {/* Outer brutalist frame */}
            <mesh position={[-1.08, 0, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.22, 3.6, 0.48]} />
              <meshStandardMaterial color="#1E293B" metalness={0.5} roughness={0.45} />
            </mesh>
            <mesh position={[1.08, 0, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.22, 3.6, 0.48]} />
              <meshStandardMaterial color="#1E293B" metalness={0.5} roughness={0.45} />
            </mesh>
            <mesh position={[0, 1.72, 0]} castShadow receiveShadow>
              <boxGeometry args={[2.38, 0.24, 0.5]} />
              <meshStandardMaterial color="#1E293B" metalness={0.5} roughness={0.45} />
            </mesh>
            {/* Door slab / glowing void */}
            <mesh castShadow receiveShadow>
              <boxGeometry args={[1.92, 3.22, 0.16]} />
              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={obj.id === 'door_origin' ? 0.52 : emissiveIntensity}
                roughness={0.22}
                metalness={0.35}
                transparent={isUnresolved}
                opacity={isUnresolved ? 0.72 : 1}
              />
            </mesh>
            {obj.id === 'door_origin' && (
              <pointLight position={[0, 0.4, -1.2]} color={color} intensity={5} distance={10} />
            )}
          </group>
        )}

        {isPortal && (
          <group>
            <mesh>
              <torusGeometry args={[1.55, 0.11, 16, 48]} />
              <meshStandardMaterial
                color={obj.kind === 'FRACTURE_NODE' ? '#EF4444' : '#8B5CF6'}
                emissive={obj.kind === 'FRACTURE_NODE' ? '#EF4444' : '#8B5CF6'}
                emissiveIntensity={0.9}
              />
            </mesh>
            <mesh>
              <circleGeometry args={[1.48, 48]} />
              <shaderMaterial
                ref={portalMatRef}
                vertexShader={fracturePortalVertexShader}
                fragmentShader={fracturePortalFragmentShader}
                uniforms={portalUniforms}
                transparent
                side={THREE.DoubleSide}
              />
            </mesh>
            <pointLight
              position={[0, 0, 1.2]}
              color={obj.kind === 'FRACTURE_NODE' ? '#EF4444' : '#8B5CF6'}
              intensity={6}
              distance={14}
            />
          </group>
        )}

        {isClock && (
          <group>
            <mesh castShadow>
              <cylinderGeometry args={[0.85, 0.85, 0.24, 36]} />
              <meshStandardMaterial color="#0F172A" metalness={0.7} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0, 0.13]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.84, 0.04, 12, 48]} />
              <meshStandardMaterial color="#22D3EE" emissive="#22D3EE" emissiveIntensity={0.7} />
            </mesh>
            {/* Observed hand (white) */}
            <group position={[0, 0, 0.15]} rotation={[0, 0, observedAngle]}>
              <mesh position={[0, 0.28, 0]}>
                <boxGeometry args={[0.045, 0.56, 0.03]} />
                <meshStandardMaterial color="#F1F5F9" emissive="#F1F5F9" emissiveIntensity={0.8} />
              </mesh>
            </group>
            {/* Unwatched anomalous hand (amber) */}
            <group position={[0, 0, 0.17]} rotation={[0, 0, unwatchedAngle]}>
              <mesh position={[0, 0.32, 0]}>
                <boxGeometry args={[0.035, 0.64, 0.03]} />
                <meshStandardMaterial color="#F59E0B" emissive="#F59E0B" emissiveIntensity={0.95} />
              </mesh>
            </group>
          </group>
        )}

        {isMirror && (
          <group>
            <mesh castShadow>
              <boxGeometry args={[obj.dimensions.x, obj.dimensions.y, 0.1]} />
              <meshStandardMaterial color="#1E293B" metalness={0.8} roughness={0.2} />
            </mesh>
            <mesh position={[0, 0, 0.07]}>
              <planeGeometry args={[obj.dimensions.x - 0.2, obj.dimensions.y - 0.2]} />
              <meshStandardMaterial
                color="#94A3B8"
                metalness={1.0}
                roughness={0.04}
                emissive="#22D3EE"
                emissiveIntensity={0.14}
              />
            </mesh>
          </group>
        )}

        {isChair && (
          <group>
            {/* Seat */}
            <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.92, 0.12, 0.92]} />
              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={emissiveIntensity}
                transparent={isAbsent || isUnresolved}
                opacity={isAbsent ? 0.18 : isUnresolved ? 0.68 : 1}
              />
            </mesh>
            {/* Backrest */}
            <mesh position={[0, 0.55, -0.4]} castShadow receiveShadow>
              <boxGeometry args={[0.92, 0.95, 0.1]} />
              <meshStandardMaterial
                color={color}
                transparent={isAbsent || isUnresolved}
                opacity={isAbsent ? 0.18 : isUnresolved ? 0.68 : 1}
              />
            </mesh>
            {/* Legs */}
            {[
              [-0.38, -0.35, -0.38],
              [0.38, -0.35, -0.38],
              [-0.38, -0.35, 0.38],
              [0.38, -0.35, 0.38],
            ].map(([lx, ly, lz], i) => (
              <mesh key={i} position={[lx, ly, lz]} castShadow>
                <boxGeometry args={[0.09, 0.72, 0.09]} />
                <meshStandardMaterial color="#334155" />
              </mesh>
            ))}
          </group>
        )}

        {isBox && (
          <group>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[1.15, 0.95, 1.15]} />
              <meshStandardMaterial
                color={boxOpened ? '#0F172A' : '#334155'}
                metalness={0.55}
                roughness={0.35}
                wireframe={boxOpened}
              />
            </mesh>
            {/* Inner glowing state visible when opened or scanned */}
            <mesh position={[0, boxOpened ? 0.38 : 0, 0]}>
              <octahedronGeometry args={[0.32, 0]} />
              <meshStandardMaterial
                color={boxOpened ? '#22D3EE' : '#8B5CF6'}
                emissive={boxOpened ? '#22D3EE' : '#8B5CF6'}
                emissiveIntensity={boxOpened ? 1.1 : 0.45}
              />
            </mesh>
          </group>
        )}

        {isTerminal && (
          <group>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[1.35, 2.0, 0.48]} />
              <meshStandardMaterial color="#0F172A" metalness={0.75} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.25, 0.26]}>
              <planeGeometry args={[1.05, 1.25]} />
              <meshStandardMaterial
                color="#020617"
                emissive="#22D3EE"
                emissiveIntensity={0.48}
              />
            </mesh>
            <Text
              position={[0, 0.3, 0.28]}
              fontSize={0.11}
              color="#22D3EE"
              anchorX="center"
              anchorY="middle"
              maxWidth={0.95}
              textAlign="center"
            >
              {'SELF-OBS\nRECURSION\nDEPTH = 2\n[E] INSPECT'}
            </Text>
          </group>
        )}

        {isBridge && (
          <mesh castShadow receiveShadow>
            <boxGeometry args={[obj.dimensions.x, obj.dimensions.y, obj.dimensions.z]} />
            <meshStandardMaterial
              color={color}
              emissive={bridgeDissolved ? '#EF4444' : '#22D3EE'}
              emissiveIntensity={bridgeDissolved ? 0.25 : 0.16}
              wireframe={bridgeDissolved}
              transparent
              opacity={bridgeDissolved ? 0.28 : 0.92}
            />
          </mesh>
        )}

        {!isDoor && !isPortal && !isClock && !isMirror && !isChair && !isBox && !isTerminal && !isBridge && (
          <mesh castShadow receiveShadow>
            {obj.kind === 'SPHERE' ? (
              <sphereGeometry args={[obj.dimensions.x * 0.5, 32, 32]} />
            ) : (
              <boxGeometry args={[obj.dimensions.x, obj.dimensions.y, obj.dimensions.z]} />
            )}
            <meshStandardMaterial
              color={color}
              emissive={color}
              emissiveIntensity={emissiveIntensity}
              roughness={0.28}
              metalness={0.35}
              transparent={isUnresolved || isAbsent}
              opacity={isAbsent ? 0.15 : isUnresolved ? 0.72 : 1}
            />
          </mesh>
        )}
      </group>

      {/* Probability cloud halo for unresolved entropy */}
      {isUnresolved && (
        <mesh>
          <icosahedronGeometry
            args={[Math.max(obj.dimensions.x, obj.dimensions.y) * 0.62, 2]}
          />
          <shaderMaterial
            ref={cloudMatRef}
            vertexShader={probabilityCloudVertexShader}
            fragmentShader={probabilityCloudFragmentShader}
            uniforms={cloudUniforms}
            transparent
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Golden Anchor ring */}
      {obj.anchored && (
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -obj.dimensions.y * 0.48 + 0.08, 0]}>
          <ringGeometry args={[0.92, 1.04, 36]} />
          <meshBasicMaterial color="#F59E0B" side={THREE.DoubleSide} transparent opacity={0.85} />
        </mesh>
      )}

      {/* Dimensional Lens ghost overlapping state */}
      {(dimensionalLens || obj.kind === 'FRACTURE_NODE') && (
        <mesh position={[0.38, 0.12, -0.28]}>
          <boxGeometry args={[obj.dimensions.x * 0.88, obj.dimensions.y * 0.88, obj.dimensions.z * 0.88]} />
          <meshBasicMaterial color="#8B5CF6" wireframe transparent opacity={0.42} />
        </mesh>
      )}

      {/* Targeted scientific bracket ring */}
      {isTargeted && (
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -obj.dimensions.y * 0.5 + 0.05, 0]}>
          <ringGeometry args={[1.15, 1.24, 32]} />
          <meshBasicMaterial color="#22D3EE" side={THREE.DoubleSide} transparent opacity={0.9} />
        </mesh>
      )}

      {/* Developer telemetry floating label */}
      {(devMode || isTargeted) && (
        <Text
          position={[0, obj.dimensions.y * 0.5 + 0.45, 0]}
          fontSize={isTargeted ? 0.12 : 0.085}
          color={obj.anchored ? '#F59E0B' : isTargeted ? '#22D3EE' : '#94A3B8'}
          anchorX="center"
          anchorY="bottom"
        >
          {`${obj.label}\nH=${obj.entropy.toFixed(2)}b · S=${Math.round(obj.stability * 100)}%`}
        </Text>
      )}
    </group>
  );
}

interface WorldObjects3DProps {
  objects: WorldObject[];
  targetedObjectId: string | null;
  dimensionalLens: boolean;
  observedClockTime: number;
  unwatchedClockTime: number;
  devMode: boolean;
}

export function WorldObjects3D({
  objects,
  targetedObjectId,
  dimensionalLens,
  observedClockTime,
  unwatchedClockTime,
  devMode,
}: WorldObjects3DProps) {
  return (
    <group>
      {objects.map((obj) => (
        <SimulationObjectMesh
          key={obj.id}
          obj={obj}
          isTargeted={obj.id === targetedObjectId}
          dimensionalLens={dimensionalLens}
          observedClockTime={observedClockTime}
          unwatchedClockTime={unwatchedClockTime}
          devMode={devMode}
        />
      ))}
    </group>
  );
}
