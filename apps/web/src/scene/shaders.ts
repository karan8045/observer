export const voidFloorVertexShader = /* glsl */ `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const voidFloorFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec3 uPlayerPos;
  uniform float uStability;
  uniform float uFractured;
  varying vec3 vWorldPos;

  void main() {
    float dist = length(vWorldPos.xz - uPlayerPos.xz);
    float revealRadius = 10.0 + uStability * 38.0;
    float reveal = 1.0 - smoothstep(revealRadius * 0.45, revealRadius, dist);

    // Fine and coarse architectural grid
    vec2 g1 = abs(fract(vWorldPos.xz * 0.5 - 0.5) - 0.5) / fwidth(vWorldPos.xz * 0.5);
    float line1 = 1.0 - min(min(g1.x, g1.y), 1.0);

    vec2 g2 = abs(fract(vWorldPos.xz * 0.125 - 0.5) - 0.5) / fwidth(vWorldPos.xz * 0.125);
    float line2 = 1.0 - min(min(g2.x, g2.y), 1.0);

    float pulse = 0.5 + 0.5 * sin(dist * 0.45 - uTime * 1.4);

    vec3 baseColor = vec3(0.025, 0.032, 0.055);
    vec3 gridCyan = vec3(0.133, 0.827, 0.933);
    vec3 gridWhite = vec3(0.88, 0.92, 0.96);
    vec3 gridRed = vec3(0.937, 0.267, 0.267);

    vec3 accent = mix(gridCyan, gridRed, uFractured * (0.45 + 0.45 * sin(uTime * 3.0 + dist)));
    vec3 color = baseColor;
    color += gridWhite * line1 * 0.11 * reveal;
    color += accent * line2 * (0.28 + 0.24 * pulse) * reveal;

    // Subtle distance fog blending into #020204
    float fog = smoothstep(14.0, 48.0, dist);
    color = mix(color, vec3(0.008, 0.008, 0.016), fog);

    gl_FragColor = vec4(color, 1.0);
  }
`;

export const probabilityCloudVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uEntropy;
  varying vec3 vNormal;
  varying vec3 vPos;

  void main() {
    vNormal = normalize(normalMatrix * normal);
    float wave = sin(position.x * 3.8 + uTime * 2.2) * cos(position.y * 3.4 - uTime * 1.9) * sin(position.z * 3.6 + uTime * 1.6);
    vec3 displaced = position + normal * wave * (0.04 + 0.14 * uEntropy);
    vPos = displaced;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
  }
`;

export const probabilityCloudFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uEntropy;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  varying vec3 vNormal;
  varying vec3 vPos;

  void main() {
    float fresnel = pow(1.0 - abs(vNormal.z), 2.1);
    float bands = 0.5 + 0.5 * sin(vPos.y * 12.0 + uTime * 3.2 + vPos.x * 6.0);
    vec3 color = mix(uColorA, uColorB, bands);
    float alpha = clamp(fresnel * (0.22 + 0.38 * uEntropy), 0.05, 0.65);
    gl_FragColor = vec4(color, alpha);
  }
`;

export const fracturePortalVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const fracturePortalFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec3 uPrimary;
  uniform vec3 uSecondary;
  varying vec2 vUv;

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    float angle = atan(p.y, p.x);
    float swirl = sin(r * 14.0 - uTime * 2.8 + angle * 3.0);
    float ring = smoothstep(0.95, 0.35, r);
    float crack = smoothstep(0.08, 0.0, abs(sin(angle * 5.0 + sin(r * 6.0 - uTime))));

    vec3 col = mix(uPrimary, uSecondary, 0.5 + 0.5 * swirl);
    col += vec3(0.95, 0.96, 1.0) * crack * 0.45 * ring;
    float coreDark = smoothstep(0.12, 0.45, r);
    col *= (0.45 + 0.65 * coreDark);

    float alpha = ring * 0.88;
    gl_FragColor = vec4(col, alpha);
  }
`;
