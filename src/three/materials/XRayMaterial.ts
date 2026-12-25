import * as THREE from 'three';

/**
 * Custom GLSL X-Ray Fresnel + Longitudinal Scanline Sweep material.
 * Used on outer body shell in Anatomy X-Ray mode so internal color-coded systems read vividly.
 */
export function createXRayMaterial(hexColor = '#2E89FF'): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(hexColor) },
      uScanColor: { value: new THREE.Color('#66C2FF') },
      uTime: { value: 0 },
      uOpacity: { value: 0.24 },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vWorldPos;
      varying vec3 vViewDir;

      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform vec3 uScanColor;
      uniform float uTime;
      uniform float uOpacity;

      varying vec3 vNormal;
      varying vec3 vWorldPos;
      varying vec3 vViewDir;

      void main() {
        float fresnel = pow(1.0 - max(0.0, abs(dot(vNormal, vViewDir))), 2.2);

        // Moving longitudinal scan wave front-to-back along Z
        float scanPos = sin(uTime * 1.1) * 2.6;
        float scanBand = smoothstep(0.32, 0.0, abs(vWorldPos.z - scanPos));

        // Crisp subtle blueprint horizontal scan lines
        float gridLine = smoothstep(0.92, 1.0, abs(sin(vWorldPos.z * 28.0))) * 0.25;
        float hLine = smoothstep(0.94, 1.0, abs(sin(vWorldPos.y * 32.0))) * 0.2;

        vec3 col = uColor * (0.35 + fresnel * 1.55) + uScanColor * (scanBand * 1.6 + gridLine + hLine);
        float alpha = clamp(uOpacity * 0.5 + fresnel * 0.65 + scanBand * 0.55 + gridLine * 0.35, 0.04, 0.92);

        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
}
