import * as THREE from "three";

export type FaceUniforms = {
  uOpen: { value: number };
  uWidth: { value: number };
  uTeeth: { value: number };
  uBlink: { value: number };
};

export const createFaceUniforms = (): FaceUniforms => ({
  uOpen: { value: 0 },
  uWidth: { value: 1 },
  uTeeth: { value: 0 },
  uBlink: { value: 0 },
});

/**
 * The scanned face has no eyelids or mouth cavity, so both are painted in the
 * fragment shader using model-space (bind pose) coordinates measured on this model.
 */
const FRAGMENT = /* glsl */ `
#include <map_fragment>
if (vRest.z > 0.066 && vRest.y > 0.99 && vRest.y < 1.064) {
  // mouth opening
  float h = 0.00265 * uOpen;
  if (h > 0.00012) {
    float mx = (vRest.x - 0.0097) / (0.0148 * uWidth);
    float my = (vRest.y - (1.00872 - h * 0.5)) / (h * 0.62);
    float d = mx * mx + my * my;
    float inside = (1.0 - smoothstep(0.65, 1.15, d)) * smoothstep(0.00012, 0.0007, h);
    vec3 cavity = vec3(0.045, 0.008, 0.007);
    float teeth = uTeeth * smoothstep(0.05, 0.35, my) * (1.0 - smoothstep(0.35, 0.75, abs(mx)));
    cavity = mix(cavity, vec3(0.50, 0.43, 0.37), teeth);
    diffuseColor.rgb = mix(diffuseColor.rgb, cavity, inside);
  }
  // eyelids
  if (uBlink > 0.01) {
    bool left = vRest.x < 0.008;
    vec2 c = left ? vec2(-0.0152, 1.0546) : vec2(0.0318, 1.0551);
    vec2 lidUv = left ? vec2(0.5033, 0.0668) : vec2(0.8436, 0.1141);
    float ex = (vRest.x - c.x) / 0.0112;
    float ey = (vRest.y - c.y) / 0.0037;
    float e = ex * ex + ey * ey;
    if (e < 1.25 && vRest.y < 1.0580) {
      float arc = sqrt(max(0.0, 1.0 - ex * ex));
      float edge = mix(1.15 * arc, -0.85 * arc, uBlink);
      float cover = smoothstep(edge - 0.12, edge + 0.12, ey) * (1.0 - smoothstep(0.85, 1.25, e));
      vec3 lid = texture2D(map, lidUv).rgb * 0.9;
      float lash = (1.0 - smoothstep(0.0, 0.3, abs(ey - edge))) * smoothstep(0.3, 0.8, uBlink) * (1.0 - smoothstep(0.7, 1.0, e));
      diffuseColor.rgb = mix(diffuseColor.rgb, lid, cover);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.02, 0.015), lash * 0.85);
    }
  }
}
`;

export function applyFaceShader(material: THREE.MeshStandardMaterial, uniforms: FaceUniforms) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vRest;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRest = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vRest;\nuniform float uOpen;\nuniform float uWidth;\nuniform float uTeeth;\nuniform float uBlink;")
      .replace("#include <map_fragment>", FRAGMENT);
  };
  material.customProgramCacheKey = () => "host-face";
  material.needsUpdate = true;
}
