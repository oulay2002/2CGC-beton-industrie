"use client";

// src/components/Bloc3DWebGL.tsx — Rendu 3D WebGL temps réel (PBR + SDF Raymarching)
// d'un agglo béton 2CGC avec vraies alvéoles creusées en 3D, arêtes chanfreinées,
// micro-grain de béton vibré, ombres portées douces et éclairage « Heure bleue » + or.

import { useEffect, useRef, useState } from "react";

export interface Bloc3DState {
  longueurMm: number;
  hauteurMm: number;
  epaisseurMm: number;
  /** 0 = plein, 1 = creux (3 alvéoles), 2 = double alvéoles (3x2) */
  rangees: number;
  alveoles: number;
  /** Couleur RGB normalisée [0..1] de la matière béton */
  rgb: [number, number, number];
  /** Caméra en radians */
  yaw: number;
  pitch: number;
}

interface Bloc3DWebGLProps {
  stateRef: React.MutableRefObject<Bloc3DState>;
  activeRef: React.MutableRefObject<boolean>;
  fallbackImage: string;
  alt: string;
}

const VERT_SRC = `#version 300 es
precision highp float;
const vec2 POS[3] = vec2[3](
  vec2(-1.0, -1.0),
  vec2( 3.0, -1.0),
  vec2(-1.0,  3.0)
);
void main() {
  gl_Position = vec4(POS[gl_VertexID], 0.0, 1.0);
}
`;

const FRAG_SRC = `#version 300 es
precision highp float;

out vec4 fragColor;

uniform vec2 u_res;
uniform vec3 u_dims;      // (L, H, EP) normalises en metres (ex: 0.45, 0.20, 0.15)
uniform vec3 u_color;     // teinte beton [0..1]
uniform float u_rangees;  // 0.0 (plein), 1.0 (creux), 2.0 (double)
uniform vec2 u_cam;       // (yaw, pitch) en radians

// ─── Bruit 3D procedural (granulats, pores et vibrage beton) ─────────────────
float hash31(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

float noise3(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);

  float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
  float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
  float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
  float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
  float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
  float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
  float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
  float n111 = hash31(i + vec3(1.0, 1.0, 1.0));

  float nx00 = mix(n000, n100, f.x);
  float nx10 = mix(n010, n110, f.x);
  float nx01 = mix(n001, n101, f.x);
  float nx11 = mix(n011, n111, f.x);
  float nxy0 = mix(nx00, nx10, f.y);
  float nxy1 = mix(nx01, nx11, f.y);
  return mix(nxy0, nxy1, f.z);
}

float concreteFbm(vec3 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise3(p);
    p = p * 2.13 + vec3(17.1, 31.7, 11.3);
    a *= 0.5;
  }
  return v;
}

// ─── Primitives SDF ──────────────────────────────────────────────────────────
float sdRoundBox(vec3 p, vec3 b, float r) {
  vec3 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
}

float opSmoothSub(float d1, float d2, float k) {
  float h = clamp(0.5 - 0.5 * (d2 + d1) / k, 0.0, 1.0);
  return mix(d2, -d1, h) + k * h * (1.0 - h);
}

// ─── Geometrie exacte de l'agglo 2CGC (pose sur le sol y = 0) ────────────────
float sdAgglo(vec3 p) {
  vec3 halfDims = u_dims * 0.5;
  // Centre du bloc a y = halfDims.y (pose sur y = 0)
  vec3 q = p - vec3(0.0, halfDims.y, 0.0);

  // Corps principal avec chanfrein industriel realiste (4.5 mm)
  float d = sdRoundBox(q, halfDims, 0.0045);

  // Deux petites rainures verticales de jointement sur les bouts (x = +-L/2)
  vec3 rg = vec3(abs(q.x) - halfDims.x, q.y, abs(q.z) - halfDims.z * 0.36);
  float groove = sdRoundBox(rg, vec3(0.0055, halfDims.y + 0.02, 0.009), 0.003);
  d = opSmoothSub(groove, d, 0.003);

  // Alveoles creusees en 3D (traversantes depuis le dessus jusqu'au fond)
  if (u_rangees > 0.05) {
    float wall = 0.022; // epaisseur de paroi beton (~22 mm)
    float innerL = max(0.04, u_dims.x - wall * 4.0);
    float cellW = innerL / 3.0;
    float pitchX = cellW + wall;

    // 3 colonnes d'alveoles reparties sur la longueur
    vec3 qc = q;
    qc.x = q.x - pitchX * clamp(round(q.x / pitchX), -1.0, 1.0);

    // Profondeur d'alveole : 84% de la hauteur (fond ferme comme en presse)
    float depth = u_dims.y * 0.84;
    float yOff = halfDims.y - depth * 0.5 + 0.015;

    if (u_rangees < 1.5) {
      // 1 rangee de 3 alveoles (agglo creux)
      float cellZ = max(0.024, u_dims.z - wall * 2.1);
      float scale = smoothstep(0.05, 0.95, u_rangees);
      float cav = sdRoundBox(
        vec3(qc.x, qc.y - yOff, qc.z),
        vec3(cellW * 0.5 * scale, depth * 0.5 + 0.015, cellZ * 0.5 * scale),
        0.008
      );
      d = opSmoothSub(cav, d, 0.004);
    } else {
      // 2 rangees de 3 alveoles (agglo double alveoles)
      float zWall = 0.017;
      float cellZ = max(0.014, (u_dims.z - zWall * 3.0) * 0.5);
      float pitchZ = cellZ + zWall;
      float qz = abs(qc.z) - pitchZ * 0.5;
      float cav = sdRoundBox(
        vec3(qc.x, qc.y - yOff, qz),
        vec3(cellW * 0.5, depth * 0.5 + 0.015, cellZ * 0.5),
        0.0055
      );
      d = opSmoothSub(cav, d, 0.0035);
    }
  }

  return d;
}

// Scene complete : retourne (distance, materialId: 1.0 = beton, 2.0 = sol)
vec2 mapScene(vec3 p) {
  float dBlock = sdAgglo(p);
  float dGround = p.y;
  if (dBlock < dGround) return vec2(dBlock, 1.0);
  return vec2(dGround, 2.0);
}

// Normale analytique + micro-relief beton 3D (pores & granulats)
vec3 calcNormal(vec3 p, float matId) {
  vec2 e = vec2(0.0008, -0.0008);
  vec3 n = normalize(
    e.xyy * mapScene(p + e.xyy).x +
    e.yyx * mapScene(p + e.yyx).x +
    e.yxy * mapScene(p + e.yxy).x +
    e.xxx * mapScene(p + e.xxx).x
  );
  if (matId < 1.5) {
    // Micro-bump beton haute frequence en espace 3D (sans couture)
    float s = 68.0;
    float eps = 0.0018;
    float b0 = concreteFbm(p * s);
    float bx = concreteFbm((p + vec3(eps, 0.0, 0.0)) * s) - b0;
    float by = concreteFbm((p + vec3(0.0, eps, 0.0)) * s) - b0;
    float bz = concreteFbm((p + vec3(0.0, 0.0, eps)) * s) - b0;
    // Pores plus marques
    float pore = smoothstep(0.68, 0.86, noise3(p * 140.0)) * 0.35;
    vec3 bump = vec3(bx, by, bz) * (1.35 + pore);
    n = normalize(n - bump * 0.42);
  }
  return n;
}

// Ombre portee douce raymarchee
float softShadow(vec3 ro, vec3 rd, float mint, float maxt, float k) {
  float res = 1.0;
  float t = mint;
  for (int i = 0; i < 36; i++) {
    float h = sdAgglo(ro + rd * t);
    if (h < 0.0004) return 0.0;
    res = min(res, k * h / t);
    t += clamp(h, 0.006, 0.06);
    if (t > maxt) break;
  }
  return clamp(res, 0.0, 1.0);
}

// Occlusion ambiante (assombrit l'interieur des alveoles et le contact au sol)
float calcAO(vec3 pos, vec3 nor) {
  float occ = 0.0;
  float sca = 1.0;
  for (int i = 0; i < 5; i++) {
    float h = 0.006 + 0.022 * float(i);
    float d = mapScene(pos + h * nor).x;
    occ += (h - d) * sca;
    sca *= 0.72;
  }
  return clamp(1.0 - 3.6 * occ, 0.0, 1.0);
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / min(u_res.x, u_res.y);

  // Camera orbitale autour du centre du bloc
  vec3 target = vec3(0.0, u_dims.y * 0.46, 0.0);
  float dist = 0.88;
  float yaw = u_cam.x;
  float pitch = u_cam.y;

  vec3 ro = target + dist * vec3(
    sin(yaw) * cos(pitch),
    sin(pitch),
    cos(yaw) * cos(pitch)
  );

  vec3 fw = normalize(target - ro);
  vec3 ri = normalize(cross(fw, vec3(0.0, 1.0, 0.0)));
  vec3 up = cross(ri, fw);
  vec3 rd = normalize(fw * 1.65 + ri * uv.x + up * uv.y);

  // Raymarching
  float t = 0.0;
  float matId = 0.0;
  bool hit = false;
  for (int i = 0; i < 96; i++) {
    vec3 p = ro + rd * t;
    vec2 res = mapScene(p);
    if (res.x < 0.0005) {
      hit = true;
      matId = res.y;
      break;
    }
    t += res.x;
    if (t > 4.2) break;
  }

  if (!hit) {
    fragColor = vec4(0.0);
    return;
  }

  vec3 p = ro + rd * t;
  vec3 n = calcNormal(p, matId);
  vec3 v = -rd;

  // Lumieres « La cour de l'usine a l'heure bleue »
  vec3 keyDir = normalize(vec3(-0.62, 0.82, 0.56));   // Projecteur chantier or chaud
  vec3 rimDir = normalize(vec3(0.75, 0.42, -0.68));   // Rim-light bleu nuit
  vec3 fillDir = normalize(vec3(0.3, 0.9, 0.2));

  float ao = calcAO(p, n);

  if (matId > 1.5) {
    // ─── Sol transparent avec ombre portee realiste et halo projecteur or ───
    float r = length(p.xz);
    float fade = smoothstep(0.68, 0.14, r);
    if (fade < 0.002) {
      fragColor = vec4(0.0);
      return;
    }
    float sh = softShadow(p + vec3(0.0, 0.002, 0.0), keyDir, 0.008, 1.2, 7.5);
    float shadowMask = (1.0 - sh) * 0.78 + (1.0 - ao) * 0.55;
    shadowMask = clamp(shadowMask, 0.0, 0.92);

    // Subtil halo de lumiere chaude sur le gravier autour du bloc
    float warmPool = smoothstep(0.55, 0.06, r) * sh * 0.24;
    vec3 groundCol = mix(vec3(0.01, 0.03, 0.07), vec3(0.72, 0.58, 0.34), warmPool);
    float alpha = clamp(max(shadowMask, warmPool * 0.75) * fade, 0.0, 0.92);
    fragColor = vec4(groundCol * alpha, alpha);
    return;
  }

  // ─── Materiau Beton Vibre PBR ───
  float macro = concreteFbm(p * 18.0);
  float grain = noise3(p * 115.0);
  float micro = noise3(p * 260.0);
  float pores = smoothstep(0.74, 0.9, noise3(p * 150.0));

  // Variation naturelle de teinte du ciment + petits granulats + pores sombres
  vec3 albedo = u_color * (0.86 + 0.24 * macro);
  albedo = mix(albedo, albedo * 1.18, smoothstep(0.72, 0.92, grain) * 0.4);
  albedo *= (1.0 - pores * 0.36);

  // Legere humidite/poussiere sombre pres de la base du bloc
  float baseDirt = smoothstep(0.07, 0.0, p.y);
  albedo *= (1.0 - baseDirt * 0.2);

  // Eclairage diffus + ombres douces
  float shKey = softShadow(p + n * 0.0025, keyDir, 0.006, 0.9, 10.0);
  float ndlKey = max(dot(n, keyDir), 0.0);
  float ndlRim = max(dot(n, rimDir), 0.0);
  float ndlFill = max(dot(n, fillDir), 0.0);

  // Speculaire micro-granulats (beton mat rugueux : roughness ~0.82)
  vec3 hKey = normalize(keyDir + v);
  float spec = pow(max(dot(n, hKey), 0.0), 26.0) * (0.14 + 0.2 * micro) * shKey;

  // Fresnel subtil sur les aretes chanfreinees
  float fresnel = pow(1.0 - max(dot(n, v), 0.0), 3.2);

  vec3 keyLight = vec3(1.18, 1.07, 0.86) * ndlKey * shKey * 1.12;
  vec3 rimLight = vec3(0.24, 0.48, 0.88) * ndlRim * 0.42;
  vec3 skyAmbient = mix(vec3(0.06, 0.11, 0.2), vec3(0.16, 0.24, 0.38), n.y * 0.5 + 0.5) * 0.52;
  vec3 bounceWarm = vec3(0.28, 0.22, 0.14) * max(-n.y, 0.0) * 0.35;
  vec3 fillLight = vec3(0.22, 0.24, 0.28) * ndlFill * 0.18;

  vec3 col = albedo * (keyLight + rimLight + fillLight + (skyAmbient + bounceWarm) * ao);
  col += vec3(1.0, 0.92, 0.72) * spec * ao;
  col += vec3(0.32, 0.52, 0.85) * fresnel * 0.14 * ao;

  // Tone mapping ACES filmique + gamma sRGB
  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
  col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));

  fragColor = vec4(col, 1.0);
}
`;

function compileShader(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader | null {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    console.warn("[Bloc3DWebGL] shader compile error:", gl.getShaderInfoLog(s));
    gl.deleteShader(s);
    return null;
  }
  return s;
}

export default function Bloc3DWebGL({
  stateRef,
  activeRef,
  fallbackImage,
  alt,
}: Bloc3DWebGLProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [webglOk, setWebglOk] = useState(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
      premultipliedAlpha: true,
    });
    if (!gl) {
      const id = window.setTimeout(() => setWebglOk(false), 0);
      return () => window.clearTimeout(id);
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) {
      const id = window.setTimeout(() => setWebglOk(false), 0);
      return () => window.clearTimeout(id);
    }

    const prog = gl.createProgram();
    if (!prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn("[Bloc3DWebGL] link error:", gl.getProgramInfoLog(prog));
      const id = window.setTimeout(() => setWebglOk(false), 0);
      return () => window.clearTimeout(id);
    }

    const uRes = gl.getUniformLocation(prog, "u_res");
    const uDims = gl.getUniformLocation(prog, "u_dims");
    const uColor = gl.getUniformLocation(prog, "u_color");
    const uRangees = gl.getUniformLocation(prog, "u_rangees");
    const uCam = gl.getUniformLocation(prog, "u_cam");

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.useProgram(prog);

    let raf = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width * dpr));
      const h = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    };

    const draw = () => {
      raf = 0;
      if (!activeRef.current) {
        raf = requestAnimationFrame(draw);
        return;
      }
      resize();
      const st = stateRef.current;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform3f(
        uDims,
        st.longueurMm / 1000,
        st.hauteurMm / 1000,
        st.epaisseurMm / 1000,
      );
      gl.uniform3f(uColor, st.rgb[0], st.rgb[1], st.rgb[2]);
      gl.uniform1f(uRangees, st.rangees);
      gl.uniform2f(uCam, st.yaw, st.pitch);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      raf = requestAnimationFrame(draw);
    };

    resize();
    raf = requestAnimationFrame(draw);
    window.addEventListener("resize", resize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [stateRef, activeRef]);

  if (!webglOk) {
    return (
      <div className="flex h-full w-full items-center justify-center p-6">
        <img
          src={fallbackImage}
          alt={alt}
          className="max-h-72 max-w-[85%] object-contain drop-shadow-[0_24px_24px_rgba(0,0,0,0.65)]"
        />
      </div>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      className="h-full w-full block select-none"
      aria-label={alt}
    />
  );
}
