// ============================================================
//  ลูกโลก "พัง" (ผู้ใช้สั่ง 2026-12-04 — ใช้กับทุกลูกโลกก่อนเข้าเกม: launcher · หน้าเลือกโหมด · ฉากเปิดแมตช์)
//  - ผิวโลกด้านหนึ่งแตกเป็นรู (ขอบหยัก · บุบลง · รอยร้าวเรืองแสงลามออก) เห็นแกนพลังงานข้างใน
//  - เศษเปลือกโลก (ลายแผนที่จริงของจุดนั้น) ลอยออกจากรู · ลำแสงพลังงานรั่วพุ่งออก (ส้ม/ฟ้า มี glitch)
//  - ฉากหลัง: รอยร้าวในอวกาศ + รอยฉีกมิติ + เศษมิติลอย + แสงรั่ว (ติดกล้อง = ไม่ขยับตามโลก)
//  ประสิทธิภาพ: ทุกอย่างสร้างครั้งเดียว · ต่อเฟรมแค่อัปเดต uniform เวลา + ตำแหน่งเศษ 12 ชิ้น
//   shader ของรอยแตกบนผิวโลกคำนวณเฉพาะพิกเซลที่อยู่ใกล้รู (ไกลกว่านั้นข้ามทันที)
//  ธีม: อ่าน <html data-ui="dark"> (MutationObserver) — สว่าง = รอยร้าวแกนกรมท่าขอบส้ม/ฟ้า · มืด = แกนเรืองแสง
//  สีในวง shader เป็นค่า linear (three แปลงเป็น sRGB ตอนท้าย): ส้ม #ff7a1a · ฟ้า #2bb8ff · กรมท่า #0b1a2e
// ============================================================

// จุดแตกบนผิวโลก [lon, lat, รัศมี (เรเดียน)] — เลี่ยงหมุดโหมด/ภูมิภาค (ดู REGION_GEO · ModeVote MODE_GEO)
//  รูใหญ่อยู่ใกล้ขั้วเหนือ (โลกก้มหัวเข้าหากล้องเสมอ) → เห็นรอยแตกด้านบนได้ทุกมุมหมุน รวมหน้าเลือกโหมดที่หันหมุดเข้ากล้อง
export const DAMAGE = [
  [20, 64, 0.34],
  [-112, -50, 0.12],
];

const GLSL_COL = `
const vec3 cO = vec3(1.0, 0.195, 0.010);
const vec3 cB = vec3(0.024, 0.479, 1.0);
const vec3 cN = vec3(0.0033, 0.010, 0.027);
const vec3 cW = vec3(1.0, 0.92, 0.80);
`;
const GLSL_NOISE = `
float dh(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float dn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(dh(i), dh(i + vec3(1,0,0)), f.x), mix(dh(i + vec3(0,1,0)), dh(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(dh(i + vec3(0,0,1)), dh(i + vec3(1,0,1)), f.x), mix(dh(i + vec3(0,1,1)), dh(i + vec3(1,1,1)), f.x), f.y), f.z); }
`;
const GLSL_VOR = `
vec2 dvor(vec3 x){ vec3 i = floor(x), f = fract(x); float f1 = 8.0, f2 = 8.0;
  for (int k = -1; k <= 1; k++) for (int j = -1; j <= 1; j++) for (int l = -1; l <= 1; l++) {
    vec3 g = vec3(float(l), float(j), float(k));
    vec3 r = g + vec3(dh(i + g), dh(i + g + 19.1), dh(i + g + 47.3)) - f;
    float d = dot(r, r);
    if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
  }
  return vec2(sqrt(f1), sqrt(f2)); }
`;
const GLSL_HASH1 = "float h1(float x){ return fract(sin(x * 127.1 + uSeed * 31.7) * 43758.5453); }\nfloat n1(float x){ float i = floor(x), f = fract(x); return mix(h1(i), h1(i + 1.0), f * f * (3.0 - 2.0 * f)); }\n";

function rng(seed) { // mulberry32 — ลายเดิมทุกครั้งที่เปิด
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---------------- ผิวโลก: รู + บุบ + รอยร้าว (แพตช์ shader ของ MeshLambertMaterial) ----------------
function patchGlobeMaterial(mat, uni) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = "uniform vec4 uDmg[2];\nvarying vec3 vDmgP;\n" + sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      vDmgP = normalize(position);
      { float dent = 0.0;
        for (int i = 0; i < 2; i++) {
          float d = acos(clamp(dot(vDmgP, uDmg[i].xyz), -1.0, 1.0));
          dent = max(dent, (1.0 - smoothstep(uDmg[i].w * 0.6, uDmg[i].w * 2.6, d)) * uDmg[i].w);
        }
        transformed *= 1.0 - 0.2 * dent; }`);
    sh.fragmentShader = "uniform vec4 uDmg[2];\nuniform float uT;\nvarying vec3 vDmgP;\n" + GLSL_COL + GLSL_NOISE + GLSL_VOR
      + sh.fragmentShader
        .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
      float dRim = 0.0, dHot = 0.0, dDark = 0.0, dScorch = 0.0;
      for (int i = 0; i < 2; i++) {
        float R = uDmg[i].w;
        float d = acos(clamp(dot(vDmgP, uDmg[i].xyz), -1.0, 1.0));
        if (d > R * 3.4) continue;
        float jag = dn(vDmgP * 9.0 + float(i) * 7.0) * 0.55 + dn(vDmgP * 26.0) * 0.28;
        float rr = R * (0.5 + jag);
        if (d < rr) discard;
        dRim = max(dRim, 1.0 - smoothstep(0.0, 0.03, d - rr));
        dScorch = max(dScorch, (1.0 - smoothstep(rr, R * 1.6, d)));
        // รอยแตกเป็นเหลี่ยมใกล้ขอบรู (voronoi) + รอยร้าวยาวพุ่งออกเป็นแฉก
        float near = 1.0 - smoothstep(rr, R * 1.55, d);
        if (near > 0.0) {
          vec2 v = dvor(vDmgP * (2.6 / R));
          float e = v.y - v.x;
          dDark = max(dDark, (1.0 - smoothstep(0.02, 0.06, e)) * near);
          dHot = max(dHot, (1.0 - smoothstep(0.0, 0.022, e)) * near);
        }
        vec3 c = uDmg[i].xyz;
        vec3 tu = normalize(cross(c, abs(c.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0)));
        vec3 tv = cross(c, tu);
        float ang = atan(dot(vDmgP, tv), dot(vDmgP, tu));
        float k = ang * 9.0 / 6.2832 + (dn(vDmgP * 7.0 + float(i) * 3.0) - 0.5) * 0.9 + (dn(vDmgP * 31.0) - 0.5) * 0.12;
        float id = floor(k);
        float len = R * (1.5 + 2.0 * fract(sin(id * 37.1 + float(i) * 11.0) * 4375.5));
        float lineW = 0.008 / max(sin(d), 0.02) * (1.0 - smoothstep(rr, len, d) * 0.6);
        float ln = abs(fract(k) - 0.5);
        float lm = (1.0 - smoothstep(rr, len, d)) * step(0.25, fract(sin(id * 13.7) * 917.3));
        dDark = max(dDark, (1.0 - smoothstep(lineW * 9.0, lineW * 22.0, 0.5 - ln)) * lm);
        dHot = max(dHot, (1.0 - smoothstep(lineW * 2.0, lineW * 7.0, 0.5 - ln)) * lm);
      }`)
        .replace("#include <opaque_fragment>", `#include <opaque_fragment>
      if (dRim + dHot + dDark + dScorch > 0.0) {
        float swp = step(0.5, dn(vDmgP * 7.0 + floor(uT * 2.5)));
        vec3 hot = mix(cO, cB, swp);
        float pulse = 0.7 + 0.3 * sin(uT * 4.0 + dn(vDmgP * 14.0) * 6.2832);
        gl_FragColor.rgb *= 1.0 - dScorch * 0.35;
        gl_FragColor.rgb = mix(gl_FragColor.rgb, cN, dDark * 0.85);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, hot * 1.3, dHot * pulse);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(hot, cW, 0.45) * 1.4, dRim);
      }`);
  };
  mat.customProgramCacheKey = () => "echo-broken-globe";
  mat.needsUpdate = true;
}

// ---------------- แกนพลังงานในโลก (เห็นผ่านรู) ----------------
function makeCore(THREE, uni) {
  const mat = new THREE.ShaderMaterial({
    uniforms: uni,
    vertexShader: "varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
    fragmentShader: "uniform float uT; varying vec3 vP; varying vec3 vN; varying vec3 vV;\n" + GLSL_COL + GLSL_NOISE + `
      void main(){
        float n = dn(vP * 4.0 + vec3(0.0, uT * 0.25, uT * 0.1));
        float n2 = dn(vP * 12.0 - vec3(uT * 0.5));
        vec3 col = mix(cN, cO * 0.9, smoothstep(0.42, 0.85, n));
        col = mix(col, cB, smoothstep(0.72, 0.95, n2) * 0.85);
        float face = pow(max(dot(vN, vV), 0.0), 2.0);
        col += mix(cO, cW, 0.55) * face * (0.55 + 0.35 * sin(uT * 3.0));
        float row = floor(gl_FragCoord.y / 5.0);
        float g = fract(sin(row * 91.7 + floor(uT * 10.0)) * 4375.5453);
        col = mix(col, g > 0.965 ? cB : cO, step(0.93, g) * 0.8);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.9, 48, 32), mat);
  m.renderOrder = 1; // วาดหลังเปลือกโลก → โดนเปลือกบังเกือบทั้งหมด (early-z) เหลือแค่ตรงรู
  return m;
}

// ---------------- เศษเปลือกโลกลอยออกจากรู ----------------
function makeShards(THREE, tex, dirFromLonLat, [lon, lat, R], rand) {
  const mat = new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide });
  const list = [];
  const D2R = Math.PI / 180, spread = (R * 1.2) / D2R;
  for (let i = 0; i < 12; i++) {
    const slon = lon + (rand() - 0.5) * 2 * spread, slat = lat + (rand() - 0.5) * 2 * spread;
    const s = 0.05 + rand() * 0.08;
    const phi0 = slon * D2R - s / 2, th0 = (90 - slat) * D2R - s * 0.4;
    const geo = new THREE.SphereGeometry(1, 3, 2, phi0, s, th0, s * 0.8);
    // UV ให้ตรงกับแผนที่จริงของตำแหน่งนั้น (SphereGeometry ให้ 0..1 ของแผ่นเล็ก)
    const uv = geo.attributes.uv, TAU = Math.PI * 2;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, ((phi0 + uv.getX(k) * s) / TAU) % 1, 1 - (th0 + (1 - uv.getY(k)) * s * 0.8) / Math.PI);
    // ขอบไม่เรียบ
    const p = geo.attributes.position;
    for (let k = 0; k < p.count; k++) p.setXYZ(k, p.getX(k) + (rand() - 0.5) * s * 0.35, p.getY(k) + (rand() - 0.5) * s * 0.35, p.getZ(k) + (rand() - 0.5) * s * 0.35);
    const c = dirFromLonLat(slon, slat);
    geo.translate(-c.x, -c.y, -c.z);
    const mesh = new THREE.Mesh(geo, mat);
    const axis = new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize();
    list.push({ mesh, c, out: 1.05 + rand() * 0.42, ph: rand() * 6.28, axis, spinV: (rand() - 0.5) * 0.9, tilt0: rand() * 6.28 });
  }
  return { list, mat };
}

// ---------------- ลำแสงพลังงานรั่วจากรู ----------------
function makeBeams(THREE, uniT, uniDark, c, rand, dark) {
  const out = [];
  const up = new THREE.Vector3(0, 1, 0);
  const specs = [[0.17, 1.15, 0], [0.11, 0.85, 1], [0.08, 0.7, 0]];
  for (let i = 0; i < specs.length; i++) {
    const [rTop, len, blue] = specs[i];
    const geo = new THREE.CylinderGeometry(rTop, 0.03, len, 20, 1, true);
    geo.translate(0, len / 2, 0);
    const mat = new THREE.ShaderMaterial({
      uniforms: { uT: uniT, uDark: uniDark, uSeed: { value: 1.3 + i * 2.7 }, uBlue: { value: blue } },
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      blending: dark ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: "varying vec2 vUv; varying float vF; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vF = abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }",
      fragmentShader: "uniform float uT; uniform float uDark; uniform float uSeed; uniform float uBlue; varying vec2 vUv; varying float vF;\n" + GLSL_COL + `
        void main(){
          float along = 1.0 - vUv.y;
          float fade = pow(1.0 - along, 1.7) * smoothstep(0.0, 0.08, along);
          float streak = 0.7 + 0.3 * sin(vUv.x * 6.2832 * 6.0 + uSeed * 3.0) * sin(along * 32.0 - uT * 9.0 + uSeed);
          float hr = fract(sin(dot(vec2(floor(along * 20.0), floor(uT * 12.0)), vec2(12.9898, 78.233)) + uSeed) * 43758.5453);
          float flick = 0.75 + 0.25 * step(0.5, fract(sin(floor(uT * 9.0 + uSeed) * 91.3) * 437.5));
          float a = fade * pow(vF, 2.4) * streak * step(0.12, hr) * flick;
          vec3 col = mix(mix(cO, cB, uBlue), cW, pow(1.0 - along, 5.0) * 0.45);
          gl_FragColor = vec4(col, a * (0.8 - uDark * 0.15));
          #include <colorspace_fragment>
        }`,
    });
    const m = new THREE.Mesh(geo, mat);
    const dir = c.clone().add(new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(0.55)).normalize();
    m.quaternion.setFromUnitVectors(up, dir);
    m.position.copy(c).multiplyScalar(0.9);
    m.renderOrder = 4;
    out.push(m);
  }
  return out;
}

// ---------------- รอยฉีกมิติ (อยู่ในฉากหลังอวกาศ — ผู้ใช้สั่ง 2026-12-04 ย้ายจากข้างลูกโลกไปพื้นหลัง + เพิ่มหลายรอย) ----------------
//  ข้างในรอย: โหมดสว่าง = ดำกรมท่า · โหมดมืด = ฟ้า (ผู้ใช้สั่ง)
function makeRift(THREE, uniT, uniDark, seed, [x, y, w, h, rot]) {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uT: uniT, uDark: uniDark, uSeed: { value: seed } },
    transparent: true, depthWrite: false,
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform float uT; uniform float uDark; uniform float uSeed; varying vec2 vUv;\n" + GLSL_COL + GLSL_HASH1 + `
      void main(){
        vec2 uv = vUv;
        float row = floor(uv.y * 46.0);
        float burst = step(0.7, h1(floor(uT * 1.3) + 0.37));
        uv.x += step(0.82 - burst * 0.2, h1(row + floor(uT * 9.0) * 7.0)) * (h1(row * 3.1 + floor(uT * 13.0)) - 0.5) * (0.05 + burst * 0.08);
        float y = uv.y;
        float zig = (n1(y * 7.0) - 0.5) * 0.16 + (n1(y * 23.0) - 0.5) * 0.08 + (abs(fract(y * 9.0) - 0.5) - 0.25) * 0.07;
        float xc = 0.5 + zig;
        float env = pow(max(sin(3.14159 * y), 0.0), 0.85);
        float w = env * (0.15 + 0.06 * n1(y * 13.0 + uT * 0.7)) * (0.92 + 0.08 * sin(uT * 2.1));
        float dx = uv.x - xc, ad = abs(dx);
        float inside = 1.0 - smoothstep(w - 0.008, w, ad);
        float glow = exp(-max(ad - w, 0.0) * (uDark > 0.5 ? 18.0 : 24.0)) * env;
        float rim = exp(-abs(ad - w) * 160.0) * step(0.001, w);
        vec3 side = dx < 0.0 ? cO : cB;
        vec2 cell = floor(uv * vec2(70.0, 120.0));
        float star = step(0.985, h1(cell.x * 3.1 + cell.y * 17.7));
        float blk = step(0.9, h1(floor(uv.y * 34.0) * 5.0 + floor(uv.x * 14.0) + floor(uT * 8.0) * 3.0));
        vec3 voidC = mix(cN * 0.5, cB * (0.55 + 0.25 * n1(uv.y * 9.0 - uT * 0.8)) + vec3(0.0, 0.02, 0.08), uDark) + star * vec3(0.7, 0.8, 1.0) + blk * (h1(cell.y) > 0.5 ? cO : cB) * 0.7;
        voidC += side * pow(clamp(ad / max(w, 0.001), 0.0, 1.0), 5.0) * 0.9;
        vec3 col = mix(side, voidC, inside);
        col = mix(col, cW, rim * (1.0 - inside) * 0.8);
        float a = max(inside, max(rim, glow * 0.7));
        a *= smoothstep(0.0, 0.05, y) * smoothstep(1.0, 0.95, y);
        a *= 0.85 + 0.15 * step(0.4, h1(floor(uT * 11.0)));
        gl_FragColor = vec4(col, a);
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(x, y, 0);
  m.rotation.z = rot;
  m.renderOrder = -9;
  m.frustumCulled = false;
  return m;
}

// ---------------- ฉากหลัง: อวกาศแตก (ติดกล้อง) ----------------
// รอยร้าว = เส้นหยักแตกกิ่ง สร้างเป็นแถบสามเหลี่ยม (เรนเดอร์เฉพาะตรงรอย ไม่ใช่ shader เต็มจอ)
function buildCracks(rand) {
  const lines = [];
  const walk = (x, y, ang, n, len, w, depth) => {
    const pts = [[x, y, w]];
    for (let i = 0; i < n; i++) {
      ang += (rand() - 0.5) * 0.9;
      const l = len * (0.6 + rand() * 0.8);
      x += Math.cos(ang) * l; y += Math.sin(ang) * l;
      pts.push([x, y, w * (1 - (i + 1) / (n + 1.5))]);
      if (depth < 1 && i > 1 && rand() < 0.2) walk(x, y, ang + (rand() < 0.5 ? -1 : 1) * (0.5 + rand() * 0.7), Math.max(3, Math.floor(n * 0.55)), len * 0.8, pts[pts.length - 1][2] * 0.8, depth + 1);
    }
    lines.push(pts);
  };
  // จุดเริ่มจากขอบ/มุมจอ พุ่งเข้าใน (หน่วย: สูงครึ่งจอ = 1)
  walk(-2.0, 1.05, -0.55, 8, 0.13, 1, 0);
  walk(2.0, -0.35, 2.9, 7, 0.12, 0.95, 0);
  walk(-0.6, -1.08, 1.25, 6, 0.11, 0.8, 0);
  return lines;
}

function makeBackdrop(THREE, uniT, uniDark, rand, dark) {
  const group = new THREE.Group();
  const blend = dark ? THREE.AdditiveBlending : THREE.NormalBlending;

  // --- รอยร้าว ---
  const pos = [], att = [], idx = [];
  let along0 = 0;
  for (const pts of buildCracks(rand)) {
    let s = along0, base = pos.length / 3;
    for (let i = 0; i < pts.length; i++) {
      const [x, y, w] = pts[i];
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      let tx = b[0] - a[0], ty = b[1] - a[1];
      const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
      const hw = 0.012 + 0.03 * w;
      if (i > 0) s += Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1]);
      pos.push(x - ty * hw, y + tx * hw, 0, x + ty * hw, y - tx * hw, 0);
      att.push(-1, s, w, 1, s, w);
      if (i > 0) { const v = base + (i - 1) * 2; idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); }
    }
    along0 = s + 3.7;
  }
  const cg = new THREE.BufferGeometry();
  cg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  cg.setAttribute("aC", new THREE.Float32BufferAttribute(att, 3));
  cg.setIndex(idx);
  const crackMat = new THREE.ShaderMaterial({
    uniforms: { uT: uniT, uDark: uniDark },
    transparent: true, depthWrite: false, blending: blend,
    vertexShader: "attribute vec3 aC; varying vec3 vC; void main(){ vC = aC; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform float uT; uniform float uDark; varying vec3 vC;\n" + GLSL_COL + `
      float hh(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        float x = abs(vC.x), s = vC.y;
        float core = 1.0 - smoothstep(0.0, 0.22 + 0.1 * vC.z, x);
        float glow = pow(1.0 - x, 2.2);
        float pulse = 0.45 + 0.55 * pow(0.5 + 0.5 * sin(s * 9.0 - uT * 2.6), 3.0);
        vec3 c = mix(cO, cB, step(0.5, hh(vec2(floor(s * 4.0), 1.7))));
        float drop = step(0.07, hh(vec2(floor(s * 12.0), floor(uT * 7.0))));
        vec3 col; float a;
        if (uDark > 0.5) { col = mix(c, cW, core * 0.75); a = core * 0.95 + glow * 0.55 * pulse; }
        else { col = mix(c, cN, core * 0.92); a = core * 0.9 + glow * 0.42 * pulse; }
        gl_FragColor = vec4(col, a * drop * (0.55 + 0.45 * vC.z + 0.25));
        #include <colorspace_fragment>
      }`,
  });
  const cracks = new THREE.Mesh(cg, crackMat);
  cracks.frustumCulled = false;
  // เส้นแตกร้าวฉากหลัง: ผู้ใช้สั่งเอาออก 2026-12-04 (เหลือรอยฉีก + เศษมิติ) — โค้ดเก็บไว้ ไม่ใส่ลงฉาก

  // --- เศษมิติลอย (ชิ้นหลายเหลี่ยม ขยับใน vertex shader = ไม่มีงาน CPU ต่อเฟรม) ---
  const sp = [], sc = [], sl = [], se = [], si = [];
  const spots = [[-1.55, 0.7], [-1.25, 0.45], [1.6, -0.15], [1.25, 0.05], [-0.3, -0.85], [0.1, -0.7], [1.0, 0.85], [1.45, 0.6], [-1.7, -0.45], [-1.05, -0.25], [0.55, 0.92], [-0.8, 0.95], [1.75, -0.7], [-0.05, 0.98]];
  for (const [cx, cy] of spots) {
    const k = sp.length / 3, seed = rand(), n = 3 + Math.floor(rand() * 3), r = 0.025 + rand() * 0.05;
    sp.push(0, 0, 0); sc.push(cx, cy, seed); sl.push(0, 0); se.push(0);
    for (let j = 0; j < n; j++) {
      const a = (j / n) * Math.PI * 2 + rand() * 0.8, rr = r * (0.55 + rand() * 0.75);
      sp.push(0, 0, 0); sc.push(cx, cy, seed); sl.push(Math.cos(a) * rr, Math.sin(a) * rr); se.push(1);
    }
    for (let j = 0; j < n; j++) si.push(k, k + 1 + j, k + 1 + ((j + 1) % n));
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
  sg.setAttribute("aCenter", new THREE.Float32BufferAttribute(sc, 3));
  sg.setAttribute("aLocal", new THREE.Float32BufferAttribute(sl, 2));
  sg.setAttribute("aEdge", new THREE.Float32BufferAttribute(se, 1));
  sg.setIndex(si);
  const shardMat = new THREE.ShaderMaterial({
    uniforms: { uT: uniT, uDark: uniDark },
    transparent: true, depthWrite: false,
    vertexShader: `attribute vec3 aCenter; attribute vec2 aLocal; attribute float aEdge; uniform float uT; varying float vE; varying float vS; varying vec2 vL;
      void main(){
        float sd = aCenter.z, an = sd * 6.2832 + uT * (sd - 0.5) * 0.35;
        mat2 R = mat2(cos(an), -sin(an), sin(an), cos(an));
        vec2 p = aCenter.xy + R * aLocal + vec2(sin(uT * 0.31 + sd * 19.0), cos(uT * 0.27 + sd * 11.0)) * 0.025;
        vE = aEdge; vS = sd; vL = aLocal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 0.0, 1.0);
      }`,
    fragmentShader: "uniform float uT; uniform float uDark; varying float vE; varying float vS; varying vec2 vL;\n" + GLSL_COL + `
      void main(){
        vec3 side = vS > 0.5 ? cO : cB;
        float edge = smoothstep(0.72, 0.95, vE);
        float scan = 0.75 + 0.25 * sin(gl_FragCoord.y * 1.4 + uT * 6.0);
        vec3 fill = uDark > 0.5 ? mix(cN * 2.0, side * 0.35, vE) : mix(cN, side * 0.5, vE * 0.6);
        vec3 col = mix(fill * scan, mix(side, cW, uDark * 0.3), edge);
        float fl = 0.8 + 0.2 * step(0.5, fract(sin(floor(uT * 6.0) + vS * 91.0) * 437.5));
        gl_FragColor = vec4(col, (0.78 + edge * 0.22) * fl);
        #include <colorspace_fragment>
      }`,
  });
  const shards = new THREE.Mesh(sg, shardMat);
  shards.frustumCulled = false;
  group.add(shards);

  // --- แสงรั่วตรงต้นรอยร้าว ---
  const leakMat = new THREE.ShaderMaterial({
    uniforms: { uT: uniT, uDark: uniDark },
    transparent: true, depthWrite: false, blending: blend,
    vertexShader: "attribute vec2 aInfo; varying vec2 vUv; varying vec2 vI; void main(){ vUv = uv; vI = aInfo; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform float uT; uniform float uDark; varying vec2 vUv; varying vec2 vI;\n" + GLSL_COL + `
      void main(){
        vec2 q = vUv * 2.0 - 1.0;
        float r = length(q);
        float a = pow(max(1.0 - r, 0.0), 2.4) * (0.55 + 0.45 * sin(uT * 1.7 + vI.y * 5.0));
        a *= 0.85 + 0.15 * step(0.3, fract(sin(floor(uT * 8.0) + vI.y) * 437.5));
        vec3 col = mix(cO, cB, vI.x);
        gl_FragColor = vec4(mix(col, cW, pow(max(1.0 - r * 2.2, 0.0), 2.0) * uDark), a * (uDark > 0.5 ? 0.55 : 0.32));
        #include <colorspace_fragment>
      }`,
  });
  const leaks = [[-1.75, 0.92, 0.55, 0], [1.8, -0.38, 0.5, 1], [-0.62, -0.98, 0.4, 0], [1.3, 0.98, 0.35, 1], [-1.85, -0.6, 0.32, 1]];
  const lp = [], lu = [], li = [], lx = [];
  leaks.forEach(([x, y, r, b], i) => {
    const k = lp.length / 3;
    lp.push(x - r, y - r, 0, x + r, y - r, 0, x + r, y + r, 0, x - r, y + r, 0);
    lu.push(0, 0, 1, 0, 1, 1, 0, 1);
    for (let j = 0; j < 4; j++) li.push(b, i);
    lx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  });
  const lg = new THREE.BufferGeometry();
  lg.setAttribute("position", new THREE.Float32BufferAttribute(lp, 3));
  lg.setAttribute("uv", new THREE.Float32BufferAttribute(lu, 2));
  lg.setAttribute("aInfo", new THREE.Float32BufferAttribute(li, 2));
  lg.setIndex(lx);
  const leakMesh = new THREE.Mesh(lg, leakMat);
  leakMesh.frustumCulled = false; // แสงรั่วต้นรอยร้าว — เอาออกพร้อมเส้นแตกร้าว (2026-12-04)

  leakMesh.renderOrder = -12; cracks.renderOrder = -11; shards.renderOrder = -10;
  // รอยฉีก [x, y, กว้าง, สูง, เอียง] (หน่วย: สูงครึ่งจอ = 1) — เลี่ยงหัวข้อมุมซ้ายบน/เมนู launcher ฝั่งซ้ายกลาง
  [[1.5, 0.5, 0.42, 0.95, -0.42], [-1.55, -0.62, 0.34, 0.75, 0.38], [0.95, -0.82, 0.22, 0.48, 1.05], [-0.35, 0.9, 0.18, 0.4, -1.2]]
    .forEach((r, i) => group.add(makeRift(THREE, uniT, uniDark, 4.2 + i * 2.3, r)));
  return { group, blendMats: [crackMat, leakMat] };
}

/**
 * ติดตั้งลูกโลกพังลงในฉากของ createGlobe
 * @returns {{ update(t:number):void, dispose():void }}
 */
export function createBrokenGlobe(THREE, { scene, camera, world, spin, globe, tex, dirFromLonLat }) {
  const rand = rng(0xec40);
  const isDark = () => typeof document !== "undefined" && document.documentElement.dataset.ui === "dark";
  let dark = isDark();
  const uniT = { value: 0 }, uniDark = { value: dark ? 1 : 0 };
  const dmg = DAMAGE.map(([lon, lat, r]) => { const d = dirFromLonLat(lon, lat); return new THREE.Vector4(d.x, d.y, d.z, r); });
  patchGlobeMaterial(globe.material, { uDmg: { value: dmg }, uT: uniT });

  spin.add(makeCore(THREE, { uT: uniT }));
  const main = DAMAGE[0], c = dirFromLonLat(main[0], main[1]);
  const { list: shards } = makeShards(THREE, tex, dirFromLonLat, main, rand);
  shards.forEach((s) => spin.add(s.mesh));
  // ลำแสงพุ่งออกจากรู: ผู้ใช้สั่งเอาออก 2026-12-04 — ยังสร้าง (ให้ลำดับสุ่มของชิ้นอื่นเหมือนเดิม) แต่ไม่ใส่ลงฉาก
  const beams = makeBeams(THREE, uniT, uniDark, c, rand, dark);

  const back = makeBackdrop(THREE, uniT, uniDark, rand, dark);
  back.group.position.z = -60;
  camera.add(back.group);
  if (!camera.parent) scene.add(camera);

  const applyTheme = () => {
    dark = isDark();
    uniDark.value = dark ? 1 : 0;
    const b = dark ? THREE.AdditiveBlending : THREE.NormalBlending;
    beams.forEach((m) => { m.material.blending = b; });
    back.blendMats.forEach((m) => { m.blending = b; });
  };
  const mo = typeof MutationObserver === "function" ? new MutationObserver(applyTheme) : null;
  mo?.observe(document.documentElement, { attributes: true, attributeFilter: ["data-ui"] });

  const q = new THREE.Quaternion();
  return {
    update(t) {
      uniT.value = t;
      // ฉากหลังเต็มกรอบกล้องเสมอ (fov เปลี่ยนตอนฉากดิ่งลงโลก)
      back.group.scale.setScalar(60 * Math.tan((camera.fov * Math.PI) / 360));
      for (const s of shards) {
        const bob = Math.sin(t * 0.6 + s.ph) * 0.025;
        s.mesh.position.copy(s.c).multiplyScalar(s.out + bob);
        q.setFromAxisAngle(s.axis, s.tilt0 + t * s.spinV);
        s.mesh.quaternion.copy(q);
      }
    },
    dispose() { mo?.disconnect(); },
  };
}
