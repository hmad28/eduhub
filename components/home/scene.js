/*
 * Buku pop-up di halaman depan. Dibuka lewat import() supaya halaman lain tidak ikut mengunduh three.js.
 * Semuanya digerakkan satu angka p (0 sampai 5), satu angka per bab. Isi tiap bab ada di BAB.
 */
import * as T from "three";

var ATLAS = {"W":4096,"H":2048,"s":{"candi":[8,8,490,572,3.5],"gunung":[514,8,868,502,6.2],"rimba":[1398,8,1204,422,8.6],"penggaris":[2618,8,87,406,0.62],"pensil":[2721,8,77,392,0.55],"busur":[2814,8,700,369,5],"pohon2":[3530,8,266,355,1.9],"sekolah":[8,596,518,349,3.7],"palem":[542,596,217,322,1.55],"r_lompat":[775,596,280,322,2.0],"r_teropong":[1071,596,280,322,2.0],"r_ajar":[1367,596,280,322,2.0],"r_tulis":[1663,596,280,322,2.0],"r_jalan":[1959,596,280,322,2.0],"r_baca":[2255,596,280,322,2.0],"r_joget":[2551,596,280,322,2.0],"pohon1":[2847,596,238,318,1.7],"candi2":[3101,596,266,311,1.9],"kuas":[3383,596,87,302,0.62],"balon":[3486,596,224,299,1.6],"cemara1":[3726,596,175,285,1.25],"pohon3":[8,961,210,280,1.5],"matahari":[234,961,266,266,1.9],"kartu":[516,961,350,252,2.5],"cemara2":[882,961,154,251,1.1],"asap":[1052,961,238,238,1.7],"bendera":[1306,961,105,204,0.75],"rumah":[1427,961,210,203,1.5],"tanya":[1653,961,133,161,0.95],"awan1":[1802,961,266,158,1.9],"pi":[2084,961,147,147,1.05],"akar":[2247,961,140,147,1],"elang":[2403,961,245,146,1.75],"tujuh":[2664,961,112,144,0.8],"stupa":[2792,961,119,142,0.85],"tambah":[2927,961,112,136,0.8],"awan3":[3055,961,224,133,1.6],"paku1":[3295,961,210,129,1.5],"awan2":[3521,961,210,125,1.5],"jamur":[3747,961,133,122,0.95],"bunga":[3896,961,77,106,0.55],"katak":[8,1257,133,103,0.95],"paku2":[157,1257,154,94,1.1],"semak":[327,1257,175,83,1.25],"pesawat":[518,1257,133,76,0.95],"kupu":[667,1257,87,72,0.62],"bintang":[770,1257,59,59,0.42],"permata":[845,1257,51,51,0.36]}};
var W = 5, D = 6.6, SEG = 40;
var clamp = function (x, a, b) { return Math.min(b === undefined ? 1 : b, Math.max(a || 0, x)); };
var lerp = function (a, b, t) { return a + (b - a) * t; };
var sm = function (a, b, x) { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
var back = function (t) { var c = 1.35; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
// tinggi permukaan halaman: naik cepat dari lipatan, lalu landai ke tepi
var tinggi = function (x) { x = Math.abs(x); return 0.12 + 0.5 * (1 - Math.exp(-x * 3)) * (1 - 0.42 * Math.pow(x / W, 1.6)); };

// [gambar, x, z, skala, tunda, pilihan]
var BAB = [
  { cam: [0, 0, 1], bg: ["#2B1C74", "#4A35B4", "#8B74F0"], fg: 0, isi: [
    ["sekolah", 0.1, -1.55, 1, 0.1], ["gunung", -2.5, -2.75, 0.5, 0], ["cemara2", 2.55, -2.3, 1, 0.1], ["cemara1", 3.5, -1.75, 1.1, 0.2], ["pohon1", -2.55, -1.1, 1, 0.25],
    ["candi2", -3.7, -0.55, 0.8, 0.3], ["pohon3", 2.65, -0.75, 1, 0.3], ["pohon2", 4.1, -0.3, 0.75, 0.42], ["rumah", 3.35, 0.35, 0.8, 0.4], ["semak", -1.75, 0.35, 0.9, 0.46], ["r_lompat", 0.15, 1.15, 1.02, 0.55, { goyang: 1 }],
    ["bunga", 1.55, 1.35, 0.9, 0.6], ["bendera", 2.2, 0.6, 1, 0.55], ["semak", -3.6, 1.1, 0.7, 0.6], ["bunga", -2.6, 1.5, 1, 0.65],
    ["awan1", -3.3, -2.2, 0.9, 0.3, { gantung: 3.5 }], ["awan2", 3.0, -1.9, 1, 0.4, { gantung: 3.6 }], ["matahari", 1.75, -2.6, 0.85, 0.35, { gantung: 3.7, putar: 1 }], ["balon", -1.75, -0.7, 0.85, 0.5, { gantung: 2.7 }], ["pesawat", 0, 0, 0.8, 0.5, { terbang: 1 }]] },
  { cam: [0.16, -0.1, 0.95], bg: ["#07413A", "#0F6F5C", "#38B98C"], fg: 0, isi: [
    ["rimba", 0, -2.7, 1.05, 0], ["pohon2", -3.7, -1.9, 1.15, 0.12], ["cemara1", 3.75, -1.85, 1.25, 0.12], ["pohon1", 2.1, -1.8, 1.2, 0.2], ["cemara2", -2.2, -1.7, 1.1, 0.22], ["pohon3", -0.4, -1.75, 0.9, 0.28],
    ["pohon1", -3.9, 0.15, 0.95, 0.35], ["paku1", -2.3, -0.35, 1, 0.4], ["paku1", 3.7, 0.55, 1.05, 0.42], ["jamur", 1.75, 0.45, 1, 0.5], ["paku2", 0.35, -0.75, 0.9, 0.45], ["katak", -0.95, 1.75, 0.95, 0.6, { goyang: 1 }],
    ["r_teropong", 2.7, 1.2, 1, 0.55, { goyang: 1 }], ["bunga", -3.3, 1.35, 1, 0.6], ["paku2", -2.4, 2.1, 0.75, 0.66], ["semak", 1.1, 2.15, 0.7, 0.66],
    ["elang", 0.6, -0.9, 1, 0.45, { gantung: 3.5, kepak: 1 }], ["kupu", -1.7, 0.6, 1, 0.6, { gantung: 1.75, kepak: 2 }], ["kupu", 3.9, 1.9, 0.75, 0.7, { gantung: 1.5, kepak: 2 }], ["awan1", -3, -2.2, 0.8, 0.3, { gantung: 4 }]] },
  { cam: [-0.07, -0.06, 0.97], bg: ["#7E2318", "#B93F24", "#F58A4B"], fg: 0, isi: [
    ["gunung", -1.9, -2.85, 0.92, 0], ["asap", -1.85, -2.7, 1, 0.3, { gantung: 3.55, diam: 1 }], ["matahari", 2.5, -2.95, 1.1, 0.1, { gantung: 3, putar: 1 }], ["candi", 0.35, -1.15, 1.05, 0.15], ["candi2", 3.35, -1.35, 0.95, 0.25], ["candi2", -2.9, -0.95, 0.75, 0.28],
    ["palem", -4.1, -0.2, 1, 0.35], ["palem", 4.25, 0.15, 0.95, 0.4], ["stupa", -1.7, 0.6, 1, 0.45], ["stupa", 2.05, 0.6, 1, 0.45], ["stupa", -2.6, 1.15, 0.85, 0.52], ["stupa", 2.95, 1.15, 0.85, 0.52],
    ["r_ajar", -0.75, 1.75, 1, 0.58, { goyang: 1 }], ["paku2", 3.9, 1.75, 0.8, 0.6], ["paku2", -3.9, 1.6, 0.9, 0.6], ["awan2", -3.7, -1.7, 1, 0.4, { gantung: 3.7 }], ["awan2", 1.2, -2.2, 0.8, 0.45, { gantung: 4.6 }]] },
  { cam: [0.24, 0.05, 0.95], bg: ["#0E2A8F", "#1F52E0", "#54A0FF"], fg: 0, isi: [
    ["busur", 0, -2.8, 1.45, 0], ["penggaris", -4.2, -1.6, 1.05, 0.2], ["pensil", 4.3, -1.5, 1, 0.2], ["pi", -1.75, 1.2, 0.95, 0.5, { goyang: 1 }], ["r_baca", 1.35, 1.75, 1, 0.55, { goyang: 1 }], ["tujuh", 3.45, 1.25, 1, 0.55], ["akar", -3.5, 0.95, 0.95, 0.5],
    ["tambah", -0.2, 0.4, 1, 0.6, { gantung: 3.7 }], ["bintang", 2.2, -0.4, 1.2, 0.6, { gantung: 3.6 }], ["awan3", -3.1, -1.9, 1, 0.4, { gantung: 4 }], ["awan3", 3.2, -2, 0.9, 0.45, { gantung: 4.2 }], ["pesawat", 0, 0, 0.9, 0.5, { terbang: 1 }]],
    ruang: [["kubus", -2.4, -1.0, [1.15, 2.4, 1.15], "#FF5C7A", 0.15], ["kubus", -1.0, -1.35, [1.1, 3.2, 1.1], "#FFC94D", 0.2], ["tabung", 0.55, -1.2, [0.62, 2.6], "#35D0BA", 0.25], ["prisma", 0.55, -1.2, [0.82, 0.95, 2.6], "#FF8A5B", 0.4], ["kubus", 2.0, -1.15, [1.3, 1.9, 1.2], "#8E78EC", 0.3], ["limas", 2.0, -1.15, [1.12, 1.05, 1.9], "#FFF1D0", 0.45], ["kubus", 3.3, -0.55, [0.95, 1.25, 0.95], "#FF8A5B", 0.35], ["limas", -3.4, -0.35, [0.85, 1.3, 0], "#35D0BA", 0.35], ["kubus", 0.05, 0.35, [0.72, 0.72, 0.72], "#FF5C7A", 0.45], ["tabung", 2.75, 0.65, [0.4, 0.6], "#FFC94D", 0.5]] },
  { cam: [-0.05, 0.12, 0.95], bg: ["#1C1033", "#38205C", "#6A3E8C"], fg: 0, emas: 1, isi: [
    ["kartu", -2.35, -1.55, 1.2, 0.1], ["tanya", 0.35, -2.1, 1.3, 0.2, { goyang: 1 }], ["tanya", 1.55, -2.5, 0.85, 0.3], ["r_tulis", 1.95, 1.0, 1.05, 0.4, { goyang: 1 }], ["kuas", 3.3, 0.35, 1, 0.45, { goyang: 1 }],
    ["permata", -3.6, 0.95, 1, 0.5, { gantung: 1.3 }], ["permata", -1.6, 0.3, 1.2, 0.55, { gantung: 1.5 }], ["permata", 0.4, -0.4, 1, 0.6, { gantung: 1.6 }], ["permata", 3.1, -1.6, 1.3, 0.65, { gantung: 1.8 }], ["bintang", -0.5, -0.9, 0.9, 0.6, { gantung: 2.9 }], ["bintang", 4.0, -1.9, 1, 0.6, { gantung: 3 }], ["awan3", 3.3, -2.5, 1, 0.3, { gantung: 3.7 }]] },
  { cam: [0.06, -0.02, 0.98], bg: ["#F2872F", "#FFB23F", "#FFE08A"], fg: 1, materi: 1, isi: [
    ["rumah", -1.2, -1.5, 1.25, 0.45], ["pohon1", -2.75, -1.3, 1.05, 0.5], ["cemara1", 1.0, -1.9, 1.1, 0.5], ["pohon3", 2.3, -1.45, 1.05, 0.55], ["balon", 3.3, -1.5, 1, 0.6, { gantung: 2.4 }], ["semak", 0.4, -0.55, 1, 0.6],
    ["r_joget", 0.35, 1.5, 1.08, 0.7, { goyang: 1 }], ["bendera", 3.35, 0.4, 1.15, 0.7], ["semak", -3.6, 0.2, 0.85, 0.65], ["bunga", 2.0, 1.55, 1, 0.75], ["bunga", -1.4, 1.7, 1, 0.75], ["jamur", -2.6, 1.1, 0.8, 0.72], ["awan1", -3.4, -2.1, 1, 0.55, { gantung: 3.4 }], ["awan1", 1.4, -2.6, 0.9, 0.6, { gantung: 3.9 }]] }
];

var WAJAH = {"W":2048,"H":2048,"s":{"r_jalan_a":[15,15,368,423,2.0],"r_jalan_b":[413,15,368,423,2.0],"r_baca_a":[811,15,368,423,2.0],"r_baca_b":[1209,15,368,423,2.0],"r_lompat_a":[1607,15,368,423,2.0],"r_lompat_b":[15,468,368,423,2.0],"r_teropong_a":[413,468,368,423,2.0],"r_teropong_b":[811,468,368,423,2.0],"r_ajar_a":[1209,468,368,423,2.0],"r_ajar_b":[1607,468,368,423,2.0],"r_joget_a":[15,921,368,423,2.0],"r_joget_b":[413,921,368,423,2.0],"r_tulis_a":[811,921,368,423,2.0],"r_tulis_b":[1209,921,368,423,2.0],"katak_a":[1607,921,320,247,0.95],"katak_b":[15,1374,320,247,0.95],"cacing_a":[365,1374,320,246,1],"cacing_b":[715,1374,320,246,1]}};
export function openBook(o) {
  var kanvas = o.kanvas, hp = false, mati = false, kalem = !!o.kalem;
  var R = new T.WebGLRenderer({ canvas: kanvas, antialias: true, powerPreference: "high-performance" });
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.outputColorSpace = T.SRGBColorSpace;
  var S = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.5, 80);
  var warna = function (h) { return new T.Color(h); };

  // ---- latar: lingkaran kertas berlapis ----
  var U = { a: { value: warna("#2B1C74") }, b: { value: warna("#4A35B4") }, c: { value: warna("#8B74F0") }, t: { value: 0 }, r: { value: 1 }, m: { value: new T.Vector2(0.5, 0.5) }, k: { value: 1 } };
  var latar = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false,
    vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: "varying vec2 v;uniform vec3 a,b,c;uniform float t,r,k;uniform vec2 m;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}void main(){vec2 p=(v-m)*vec2(r,1.);float d=length(p*vec2(.82,1.));float g=atan(p.y,p.x);vec3 w=a;for(int i=0;i<5;i++){float f=float(i);float R=(1.02-f*.185)*k;R+=.02*sin(g*5.+f*2.1+t*.12)+.014*sin(g*9.-f*1.7-t*.09);vec3 q=f<2.5?mix(a,b,(f+1.)/3.):mix(b,c,(f-2.)/2.6);float s=smoothstep(R+.075,R-.01,length((p+vec2(.008,.02))*vec2(.82,1.)));w*=1.-.26*s*step(R,d);w=mix(w,q,smoothstep(R+.0018,R-.0018,d));}w+=(h(floor(gl_FragCoord.xy/1.5))-.5)*.022;gl_FragColor=vec4(w,1.);\n#include <colorspace_fragment>\n}" }));
  latar.frustumCulled = false; latar.renderOrder = -10; S.add(latar);

  // ---- cahaya ----
  var langit = new T.HemisphereLight(0xffffff, 0xd9c8f0, 1.75), kunci = new T.DirectionalLight(0xfff0d6, 2.15), isi = new T.DirectionalLight(0xffffff, 1.35), sinar = new T.PointLight(0xffc860, 0, 12, 1.4);
  kunci.position.set(-5.5, 9, 9); kunci.castShadow = true; isi.position.set(4, 2.5, 12); sinar.position.set(0, 1.2, 0);
  var sc = kunci.shadow.camera; sc.left = -7.5; sc.right = 7.5; sc.top = 7; sc.bottom = -6; sc.near = 2; sc.far = 24; kunci.shadow.bias = -0.0008; kunci.shadow.normalBias = 0.02; kunci.shadow.radius = 5;
  S.add(langit, kunci, isi, sinar);

  var muat = new T.TextureLoader(), aniso = Math.min(8, R.capabilities.getMaxAnisotropy()), sisa = 6;
  var tex = function (u) { var x = muat.load(u, function () { sisa--; if (!sisa) siap(); }, undefined, function () { gagal(); }); x.colorSpace = T.SRGBColorSpace; x.anisotropy = aniso; return x; };
  var A = o.atlas || ATLAS, tA = tex(o.gambar.atlas), tH = tex(o.gambar.halaman), tE = tex(o.gambar.emas), tS = tex(o.gambar.sampul), tM = tex(o.gambar.materi), tW = tex(o.gambar.wajah);

  var dunia = new T.Group(); S.add(dunia);
  var lantai = new T.Mesh(new T.PlaneGeometry(60, 40), new T.ShadowMaterial({ opacity: 0.3 })); lantai.rotation.x = -Math.PI / 2; lantai.position.y = -0.12; lantai.receiveShadow = true; dunia.add(lantai);

  // ---- badan buku ----
  var garis = document.createElement("canvas"); garis.width = 8; garis.height = 64; var g2 = garis.getContext("2d"); g2.fillStyle = "#FFF3DA"; g2.fillRect(0, 0, 8, 64); g2.fillStyle = "#D9C5A6"; for (var i = 0; i < 64; i += 6) g2.fillRect(0, i, 8, 1.6);
  var tG = new T.CanvasTexture(garis); tG.colorSpace = T.SRGBColorSpace; tG.wrapS = tG.wrapT = T.RepeatWrapping;
  var mTepi = new T.MeshLambertMaterial({ map: tG, side: T.DoubleSide });
  function uvHalaman(geo, bab, kanan) { // tulis uv ke lembar 2 x 3
    var kol = bab % 2, bar = Math.floor(bab / 2), uv = geo.attributes.uv, x0 = kol * 0.5 + (kanan ? 0.25 : 0), y0 = 1 - (bar + 1) / 3, n = 0;
    for (var j = 0; j <= 1; j++) for (var i = 0; i <= SEG; i++, n++) uv.setXY(n, x0 + 0.25 * (i / SEG), y0 + (1 - j) / 3);
    uv.needsUpdate = true;
  }
  function lembar(kanan) { // permukaan halaman, x dari kiri ke kanan
    var g = new T.PlaneGeometry(1, 1, SEG, 1), p = g.attributes.position, n = 0;
    for (var j = 0; j <= 1; j++) for (var i = 0; i <= SEG; i++, n++) { var x = kanan ? (i / SEG) * W : -W + (i / SEG) * W; p.setXYZ(n, x, tinggi(x), (j ? 1 : -1) * D / 2); }
    g.computeVertexNormals(); return g;
  }
  function tepi(kanan) { // sisi depan, belakang, dan luar tumpukan kertas
    var v = [], uv = [], s = kanan ? 1 : -1, z, i, x1, x2;
    var q = function (a, b, c, d, u1, u2, h1, h2) { v.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2]); uv.push(u1, 0, u2, 0, u2, h2, u1, 0, u2, h2, u1, h1); };
    for (var k = -1; k <= 1; k += 2) { z = k * D / 2; for (i = 0; i < SEG; i++) { x1 = s * W * i / SEG; x2 = s * W * (i + 1) / SEG; q([x1, 0, z], [x2, 0, z], [x2, tinggi(x2) - 0.004, z], [x1, tinggi(x1) - 0.004, z], x1, x2, tinggi(x1) * 1.6, tinggi(x2) * 1.6); } }
    x1 = s * W; q([x1, 0, -D / 2], [x1, 0, D / 2], [x1, tinggi(W), D / 2], [x1, tinggi(W), -D / 2], 0, D, tinggi(W) * 1.6, tinggi(W) * 1.6);
    var g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(v, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
  }
  var mHal = new T.MeshLambertMaterial({ map: tH, color: "#FBF8F6" }), mKulit = new T.MeshLambertMaterial({ color: "#5136C2" }), mSampul = new T.MeshLambertMaterial({ map: tS });
  var paruh = function (kanan) {
    var g = new T.Group(), a = new T.Mesh(lembar(kanan), mHal), b = new T.Mesh(tepi(kanan), mTepi), c = new T.Mesh(new T.BoxGeometry(W + 0.22, 0.1, D + 0.4), mKulit);
    c.position.set((kanan ? 1 : -1) * (W / 2 + 0.11), -0.05, 0); a.receiveShadow = b.receiveShadow = true; b.castShadow = c.castShadow = c.receiveShadow = true;
    g.add(a, b, c); g.hal = a; return g;
  };
  var kanan = paruh(true), kiri = paruh(false), engsel = new T.Group(); // paruh kiri menutup di atas paruh kanan
  engsel.position.y = 0.62; kiri.position.y = -0.62; engsel.add(kiri); dunia.add(kanan, engsel);
  var kulit = new T.Mesh(new T.PlaneGeometry(W + 0.2, D + 0.36), mSampul); kulit.rotation.set(Math.PI / 2, 0, Math.PI); kulit.material.side = T.DoubleSide; kulit.position.set(-W / 2 - 0.11, -0.103, 0); kiri.add(kulit);
  var punggung = new T.Mesh(new T.CylinderGeometry(0.34, 0.34, D + 0.4, 20, 1, false, 0, Math.PI), mKulit); punggung.rotation.set(Math.PI / 2, 0, 0); punggung.castShadow = true; dunia.add(punggung);

  // ---- halaman yang dibalik ----
  var gD = new T.PlaneGeometry(1, 1, SEG, 1), gB = new T.PlaneGeometry(1, 1, SEG, 1);
  var bD = new T.Mesh(gD, new T.MeshLambertMaterial({ map: tH, color: "#FBF8F6", side: T.FrontSide })), bB = new T.Mesh(gB, new T.MeshLambertMaterial({ map: tH, color: "#FBF8F6", side: T.BackSide }));
  [bD, bB].forEach(function (m) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; dunia.add(m); });
  function balik(t) {
    var th = t * Math.PI, lk = Math.sin(th) * 1.5, x = 0, y = 0, ds = W / SEG, xs = [0], ys = [0];
    for (var i = 1; i <= SEG; i++) { var s = (i - 0.5) / SEG, a = clamp(th + lk * (0.32 - s), 0, Math.PI); x += Math.cos(a) * ds; y += Math.sin(a) * ds; xs.push(x); ys.push(y); }
    var A0 = 1 - sm(0, 0.12, t), A1 = sm(0.88, 1, t), pd = gD.attributes.position, pb = gB.attributes.position;
    for (var j = 0; j <= 1; j++) for (i = 0; i <= SEG; i++) {
      var X = xs[i], Y = 0.13 + ys[i] + 0.02, d = i / SEG * W, dasar = tinggi(X) + 0.012; Y = Math.max(Y, dasar);
      X = lerp(lerp(X, d, A0), -d, A1); Y = lerp(lerp(Y, tinggi(d) + 0.012, A0), tinggi(d) + 0.012, A1);
      var n = j * (SEG + 1) + i, z = (j ? 1 : -1) * D / 2; pd.setXYZ(n, X, Y, z); pb.setXYZ(n, X, Y, z);
    }
    pd.needsUpdate = pb.needsUpdate = true; gD.computeVertexNormals(); gB.computeVertexNormals();
  }
  function uvBalik(bab) { uvHalaman(gD, bab, true); uvHalaman(gB, bab + 1, false); var u = gB.attributes.uv, n = SEG + 1; // sisi belakang dicerminkan
    for (var j = 0; j <= 1; j++) for (var i = 0; i < n / 2; i++) { var a = j * n + i, b = j * n + SEG - i, x = u.getX(a), x2 = u.getX(b); u.setX(a, x2); u.setX(b, x); } u.needsUpdate = true; }

  // ---- emas yang menambal sobekan ----
  var uE = { p: { value: 0 }, map: { value: tE }, t: { value: 0 } }, gE = new T.PlaneGeometry(1, 1, SEG * 2, 1), pE = gE.attributes.position;
  for (i = 0; i <= SEG * 2; i++) for (var j = 0; j <= 1; j++) { var xe = -W + i / SEG * W; pE.setXYZ(j * (SEG * 2 + 1) + i, xe, tinggi(xe) + 0.02, (j ? 1 : -1) * D / 2); }
  var emas = new T.Mesh(gE, new T.ShaderMaterial({ uniforms: uE, transparent: true, depthWrite: false, vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 v;uniform sampler2D map;uniform float p,t;void main(){vec4 c=texture2D(map,v);float a=smoothstep(p+.004,p-.004,v.x);float u=smoothstep(.05,0.,abs(v.x-p))*step(.001,p)*step(p,.999);float k=smoothstep(.06,0.,abs(fract(v.x*.8-v.y*.3-t*.16)-.5));gl_FragColor=vec4(c.rgb*(1.06+u*1.2+k*.75),c.a*a);\n#include <colorspace_fragment>\n}" }));
  emas.visible = false; dunia.add(emas);

  // ---- potongan kertas ----
  var mP = new T.MeshLambertMaterial({ map: tA, alphaTest: 0.5, side: T.DoubleSide, alphaToCoverage: true }), mD = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: tA, alphaTest: 0.5, side: T.DoubleSide });
  var mW = new T.MeshLambertMaterial({ map: tW, alphaTest: 0.5, side: T.DoubleSide, alphaToCoverage: true }), mDW = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: tW, alphaTest: 0.5, side: T.DoubleSide });
  function uvPotong(u, l, s, m) { var x0 = (s[0] - m) / l.W, x1 = (s[0] + s[2] + m) / l.W, y0 = 1 - (s[1] - m) / l.H, y1 = 1 - (s[1] + s[3] + m) / l.H; u.setXY(0, x0, y0); u.setXY(1, x1, y0); u.setXY(2, x0, y1); u.setXY(3, x1, y1); u.needsUpdate = true; }
  function wajah(it, w) { // "" biasa, "a" senang, "b" berbinar
    if (it.w === w || !WAJAH.s[it.n + "_a"]) return; it.w = w; var q = it.q, u = q.geometry.attributes.uv, s0 = A.s[it.n], s1 = w ? WAJAH.s[it.n + "_" + w] : s0;
    uvPotong(u, w ? WAJAH : A, s1, 7 * s1[2] / s0[2]); q.material = w ? mW : mP; q.customDepthMaterial = w ? mDW : mD;
  }
  var mT = new T.LineBasicMaterial({ color: "#FFF6E3", transparent: true, opacity: 0.55 });
  function potong(n) {
    var s = A.s[n], w = s[4], h = w * s[3] / s[2], g = new T.PlaneGeometry(w, h), u = g.attributes.uv, m = 7, x0 = (s[0] - m) / A.W, x1 = (s[0] + s[2] + m) / A.W, y0 = 1 - (s[1] - m) / A.H, y1 = 1 - (s[1] + s[3] + m) / A.H, f = (s[2] + 2 * m) / s[2];
    u.setXY(0, x0, y0); u.setXY(1, x1, y0); u.setXY(2, x0, y1); u.setXY(3, x1, y1); g.scale(f, f, 1); g.translate(0, h / 2 - 0.05, 0);
    var q = new T.Mesh(g, mP); q.customDepthMaterial = mD; q.castShadow = q.receiveShadow = true; q.tinggi = h; return q;
  }
  BAB.forEach(function (b) {
    b.g = new T.Group(); dunia.add(b.g);
    b.isi = b.isi.map(function (a) {
      var k = a[5] || {}, e = new T.Group(), q = potong(a[0]); e.add(q); q.scale.setScalar(a[3]); b.g.add(e);
      var it = { n: a[0], w: "", h: 0, t0: -9, kl: 0, e: e, q: q, x: a[1], z: a[2], s: a[3], d: a[4], k: k, f: a[1] * 1.7 + a[2] * 2.3 };
      if (k.gantung) { var tl = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(0, q.tinggi * a[3] - 0.08, -0.02), new T.Vector3(0, 12, -0.02)]), mT); e.add(tl); it.tl = tl; }
      return it;
    });
    b.ruang = (b.ruang || []).map(function (a) {
      var g, u = a[3], w = new T.Color(a[4]), dasar = 0;
      if (a[0] === "kubus") { g = new T.BoxGeometry(u[0], u[1], u[2]); g.translate(0, u[1] / 2, 0); }
      else if (a[0] === "tabung") { g = new T.CylinderGeometry(u[0], u[0], u[1], 40); g.translate(0, u[1] / 2, 0); }
      else { g = new T.ConeGeometry(u[0], u[1], a[0] === "limas" ? 4 : 40); if (a[0] === "limas") g.rotateY(Math.PI / 4); g.translate(0, u[1] / 2, 0); dasar = u[2] || 0; }
      var m = new T.Mesh(g, new T.MeshLambertMaterial({ color: w })), ln = new T.LineSegments(new T.EdgesGeometry(g, 30), new T.LineBasicMaterial({ color: "#FFF9EC" })); m.add(ln); m.castShadow = m.receiveShadow = true; b.g.add(m);
      return { n: a[0], ruang: 1, h: 0, t0: -9, kl: 0, m: m, x: a[1], z: a[2], d: a[5], y: dasar };
    });
  });

  // ---- lembar materi yang jatuh ----
  var gM = new T.PlaneGeometry(1.8, 2.4, 14, 1), materi = new T.Mesh(gM, new T.MeshLambertMaterial({ map: tM, side: T.DoubleSide })); materi.castShadow = true; dunia.add(materi);
  // ---- serpihan kertas ----
  var NS = 90, serp = new T.InstancedMesh(new T.PlaneGeometry(0.075, 0.055), new T.MeshLambertMaterial({ side: T.DoubleSide }), NS), sd = [], ws = ["#FFC94D", "#FF7D92", "#7ADBC4", "#FFF6E3", "#B9A9FF"], dm = new T.Object3D();
  for (i = 0; i < NS; i++) { sd.push([Math.random() * 11 - 5.5, Math.random() * 6, Math.random() * 7 - 3.5, Math.random() * 6, 0.12 + Math.random() * 0.22]); serp.setColorAt(i, warna(ws[i % 5])); } dunia.add(serp);

  var masukT = 0, masukK = 0, L = 1, H = 1, target = 0, p = 0, buka = kalem ? 1 : 0, mx = 0, my = 0, px = 0, py = 0, jam = new T.Clock(), wk = 0, babKini = -1, babBalik = -1, terlihat = true, jalan = 0, sudah = false;
  var ca = warna("#000"), cb = warna("#000"), v3 = new T.Vector3(), v4 = new T.Vector3();
  function ukur() {
    var r = kanvas.parentElement.getBoundingClientRect(); L = Math.max(1, r.width); H = Math.max(1, r.height); hp = L < 760;
    var ms = hp ? 1024 : 2048; if (kunci.shadow.mapSize.x !== ms) { kunci.shadow.mapSize.set(ms, ms); if (kunci.shadow.map) { kunci.shadow.map.dispose(); kunci.shadow.map = null; } }
    R.setPixelRatio(Math.min(window.devicePixelRatio || 1, hp ? 1.6 : 1.75)); R.setSize(L, H, false); cam.aspect = L / H; U.r.value = L / H; if (kalem || !jalan) gambar();
  }
  function kamera(c0, c1, f, bk) {
    var yaw = lerp(c0[0], c1[0], f) * (hp ? 1 : 0.7) + px * 0.09, pit = lerp(c0[1], c1[1], f) * 0.35 + (hp ? 0.46 : 0.4) - py * 0.05, j = lerp(c0[2], c1[2], f);
    var lebar = L / H, jr = (hp ? 21 : 14.2) * j; if (!hp && lebar < 1.6) jr *= Math.min(1.25, 1.6 / lebar);
    if (hp) jr *= Math.min(1.25, Math.max(1, 0.62 / (lebar / 0.46) + 0.4)); jr *= lerp(hp ? 1.3 : 1.6, 1, bk);
    var mk = masukK * masukK * (3 - 2 * masukK); jr *= lerp(1, 0.36, mk); pit = lerp(pit, 1.15, mk); pit = lerp(0.95, pit, bk); yaw = lerp(-0.25, yaw, bk);
    v3.set(lerp(2.2, 0, bk), lerp(0.2, 1.3, bk), 0); cam.position.set(v3.x + Math.sin(yaw) * Math.cos(pit) * jr, v3.y + Math.sin(pit) * jr, Math.cos(yaw) * Math.cos(pit) * jr); cam.lookAt(v3);
    // buku digeser: di tengah bawah saat pembuka, ke kanan saat bab
    var g = 1, ox = 0, oy = -(hp ? 0.2 : 0.2) * H; oy *= 1 - mk;
    cam.setViewOffset(L, H, ox, oy, L, H); cam.updateProjectionMatrix();
    U.m.value.set(0.5 - ox / L, 0.5 + oy / H + 0.06); U.k.value = hp ? 0.92 : lerp(1.02, 0.98, g);
  }
  // ---- reaksi saat disentuh ----
  var sorot = null, sinarP = new T.Raycaster(), tP = new T.Vector2(), HEWAN = /^(r_|katak|elang|kupu)/;
  function reaksi(it) {
    var q = it.ruang ? it.m : it.q, c = wk - it.t0, hw = HEWAN.test(it.n), l = 0, v = 0;
    it.h += ((sorot === it ? 1 : 0) - it.h) * (kalem ? 1 : 0.16);
    if (!it.ruang) { var idle = !kalem && (wk + it.f * 3 + 60) % 6.5 < 1; wajah(it, c >= 0 && c < 1.7 ? "b" : sorot === it || idle ? "a" : ""); }
    if (kalem) return;
    if (c >= 0 && c < 1.15) { var k = c / 1.15, r = 1 - k; l = Math.abs(Math.sin(k * Math.PI * 2)) * r * (hw ? 1.25 : 0.6); v = Math.sin(k * Math.PI * 6) * r; }
    var sk = 1 + it.h * 0.09;
    if (it.ruang) { it.m.position.y += l; it.m.scale.multiplyScalar(sk); it.m.scale.y *= 1 - v * 0.12; it.m.rotation.y += it.h * 0.35 + (c >= 0 && c < 1.15 ? sm(0, 1, c / 1.15) * Math.PI * 2 : 0); return; }
    it.e.scale.set(sk * (1 + v * 0.07), sk * (1 - v * 0.09), sk); q.position.y = l; q.rotation.z += Math.sin(wk * 8) * 0.055 * it.h + v * (hw ? 0.08 : 0.2);
    q.rotation.y = (it.ry0 || 0) + (hw && it.kl % 2 === 0 && c >= 0 && c < 0.9 ? sm(0, 1, c / 0.9) * Math.PI * 2 : 0);
  }
  function cari(e) {
    if (!sudah || buka < 0.95 || masukK > 0.05) return null; var r = kanvas.getBoundingClientRect(), m = [], pilih = null;
    tP.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); sinarP.setFromCamera(tP, cam);
    BAB.forEach(function (b) { if (b.g.visible) { b.isi.forEach(function (it) { if (it.e.visible && it.n !== "rimba") { it.q.it = it; m.push(it.q); } }); b.ruang.forEach(function (it) { it.m.it = it; m.push(it.m); }); } });
    var h = sinarP.intersectObjects(m, false); h.forEach(function (x) { if (!pilih || HEWAN.test(x.object.it.n) && !HEWAN.test(pilih.n)) pilih = x.object.it; }); return pilih;
  }
  var sorotkan = function (e) { var x = e.target === kanvas && e.pointerType === "mouse" ? cari(e) : null; if (x !== sorot) { sorot = x; kanvas.style.cursor = x ? "pointer" : ""; if (kalem && sudah) gambar(); } };
  var tekan = function (e) {
    var x = cari(e); if (!x) return; x.t0 = wk; x.kl++; v4.set(0, x.ruang ? 2.2 : x.q.tinggi * x.s + (HEWAN.test(x.n) ? 0.95 : 0.3), 0); (x.ruang ? x.m : x.e).localToWorld(v4); v4.project(cam);
    if (o.sapa) o.sapa(x.n, (v4.x + 1) / 2 * L, (1 - v4.y) / 2 * H);
    if (kalem) { gambar(); setTimeout(function () { x.t0 = -9; if (!mati) gambar(); }, 1500); }
  };
  kanvas.addEventListener("click", tekan);
  function gambar() {
    var n = Math.min(4, Math.floor(p)), f = p - n, a = BAB[n], b = BAB[n + 1], t = wk, bk = buka < 1 ? (1 - Math.pow(1 - clamp(buka / 0.62), 3)) : 1;
    if (buka < 1) { var e = clamp(buka / 0.62); bk = e < 0.5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2; }
    // warna
    var fw = sm(0.36, 0.66, f);
    [["a", 0], ["b", 1], ["c", 2]].forEach(function (z) { ca.set(a.bg[z[1]]); cb.set(b.bg[z[1]]); U[z[0]].value.copy(ca.lerp(cb, fw)); }); U.t.value = kalem ? 0 : t;
    kamera(a.cam, b.cam, sm(0.2, 0.9, f), bk);
    engsel.rotation.z = -(1 - bk) * Math.PI * 0.998; kiri.hal.visible = bk > 0.02; punggung.position.set(0, lerp(0.3, 0.02, bk), 0); punggung.rotation.y = lerp(Math.PI, Math.PI / 2, bk) + Math.PI / 2; punggung.visible = bk < 0.98;
    // halaman
    var tb = clamp((f - 0.36) / 0.34), hk = tb > 0 ? n + 1 : n, hl = tb >= 1 ? n + 1 : n, kd = hk * 10 + hl;
    if (kd !== babKini) { babKini = kd; uvHalaman(kanan.hal.geometry, hk, true); uvHalaman(kiri.hal.geometry, hl, false); }
    bD.visible = bB.visible = tb > 0 && tb < 1; if (bD.visible) { if (babBalik !== n) { babBalik = n; uvBalik(n); } balik(tb * tb * (3 - 2 * tb)); }
    // tiap bab berdiri atau melipat
    BAB.forEach(function (bb, i) {
      var s = p - i, naik, turun = 0;
      if (i === 0) naik = buka < 1 ? clamp((buka - 0.42) / 0.58) * 1.7 : 1.7; else naik = clamp((s + 0.36) / 0.36) * 1.7;
      if (s > 0.16) { turun = clamp((s - 0.16) / 0.24) * 1.35; }
      if (i === 5 && masukK > 0) turun = Math.max(turun, clamp(masukK / 0.6) * 1.34);
      var tampak = naik > 0 && turun < 1.35; bb.g.visible = tampak; if (!tampak) return;
      bb.isi.forEach(function (it) {
        var u = clamp((naik - it.d) / 0.85), w = clamp((turun - (0.75 - it.d) * 0.4) / 0.95), k = it.k, q = it.q, e = it.e, g = kalem ? 0 : 1, sk = it.s, ix = hp && k.goyang ? it.x * 0.62 : it.x, gt = k.gantung, hx = it.x; if (gt > 2.2 && !k.diam) { if (hp) gt *= 0.8; else { hx = (it.x < 0 ? -1 : 1) * (4.1 + Math.abs(it.x) * 0.5); gt = 2.1 + (gt - 2.2) * 0.35; } }
        if (k.gantung) { var y0 = lerp(9, gt, back(u)); y0 += w * w * 9; e.position.set(hx, y0 + g * Math.sin(t * 0.8 + it.f) * 0.07, it.z); q.rotation.set(0, k.kepak ? 0 : g * Math.sin(t * 0.5 + it.f) * 0.22, g * Math.sin(t * 0.7 + it.f) * 0.05); if (k.kepak) { q.scale.x = sk * (1 - g * 0.32 * Math.abs(Math.sin(t * (k.kepak === 2 ? 5 : 2.2) + it.f))); q.rotation.x = -0.25; } if (k.putar) q.rotation.set(0, 0, 0); e.visible = u > 0 && w < 1 && !(hp && k.putar && i === 0); return; }
        if (k.terbang) { var c = kalem ? 0.6 : t * 0.42 + it.f, rx = 4.9, rz = 2.7; e.position.set(Math.cos(c) * rx, 2.5 + Math.sin(c * 2) * 0.45 + (1 - u) * 6 + w * 6, Math.sin(c) * rz); q.rotation.set(0, 0, 0); e.rotation.set(0.1, 0, Math.sin(c * 2) * 0.18); q.scale.x = sk * (Math.sin(c) > 0 ? -1 : 1) * Math.max(0.35, Math.abs(Math.sin(c))); e.visible = u > 0 && w < 1; return; }
        var r = back(u) * (1 - w * w); e.position.set(ix, tinggi(ix), it.z); e.rotation.x = -Math.PI / 2 * (1 - r) - 0.03; q.scale.set(sk, sk * Math.max(0.001, 1 - sm(0.72, 1, w)), sk); q.rotation.z = k.goyang ? g * Math.sin(t * 2.1 + it.f) * 0.045 * r : g * Math.sin(t * 1.1 + it.f) * 0.008; e.visible = u > 0.001 && w < 1;
      });
      bb.ruang.forEach(function (it) { var u = clamp((naik - it.d) / 0.8), w = clamp((turun - (0.75 - it.d) * 0.4) / 0.95), r = Math.max(0.001, back(u) * (1 - w * w)); it.m.position.set(it.x, tinggi(it.x) - 0.03 + it.y * r, it.z); it.m.scale.set(lerp(0.7, 1, r), r, lerp(0.7, 1, r)); it.m.rotation.y = (1 - r) * 0.8 + 0.18; it.m.visible = u > 0.001 && w < 1; });
      bb.isi.forEach(reaksi); bb.ruang.forEach(reaksi);
    });
    // emas
    var em = p - 4; uE.p.value = kalem ? sm(-0.05, 0, em) : clamp((em + 0.05) / 0.17); uE.t.value = kalem ? 0 : t; emas.visible = em > -0.06 && em < 0.36;
    sinar.intensity = (buka < 1 ? Math.sin(clamp(buka / 0.75) * Math.PI) * 60 : 0) + (emas.visible ? 14 * sm(-0.05, 0.1, em) * (1 - sm(0.2, 0.36, em)) : 0); sinar.position.set(emas.visible ? lerp(-4, 3, uE.p.value) : 0, 1.3, emas.visible ? lerp(2, -1.5, uE.p.value) : 0);
    // materi jatuh, lalu rebah di halaman
    var mt = clamp((p - 4.62) / 0.24); materi.visible = mt > 0 && p < 4.93; if (materi.visible) { var z = 1 - mt, k2 = sm(0.8, 1, mt), pm = gM.attributes.position; materi.position.set(-0.1 + Math.sin(mt * 7) * 1.1 * z, tinggi(0.6) + 0.1 + z * 7.5, 0.4 + z * 2.2); materi.rotation.set(-Math.PI / 2 + (1 - mt * mt * mt) * 1.35, z * 0.7 * Math.sin(mt * 9), 0.1 + z * 0.7); materi.scale.setScalar(lerp(1.5, 0.02, sm(4.86, 4.93, p))); for (i = 0; i < pm.count; i++) pm.setZ(i, 0.35 * (1 - k2) * Math.sin(pm.getX(i) * 2 + mt * 9)); pm.needsUpdate = true; }
    // serpihan
    var naikS = buka < 1 ? clamp((buka - 0.25) / 0.5) : 1; for (i = 0; i < NS; i++) { var q = sd[i], yy = ((q[1] - (kalem ? 0 : t * q[4])) % 6 + 6) % 6; dm.position.set(q[0] * naikS + Math.sin(t * 0.6 + q[3]) * 0.2, 0.6 + yy * naikS, q[2]); dm.rotation.set(t * q[4] * 6 + q[3], q[3] * 2 + t, 0); dm.scale.setScalar(naikS * (hp ? 1.2 : 1)); dm.updateMatrix(); serp.setMatrixAt(i, dm.matrix); } serp.instanceMatrix.needsUpdate = true;
    R.render(S, cam);
  }
  function putar() {
    jalan = 0; if (mati) return; var d = Math.min(0.05, jam.getDelta()); wk += d;
    if (buka < 1 && sudah) buka = Math.min(1, buka + d / 3.1);
    if (p > 0.3 && buka < 1) buka = 1;
    p += (target - p) * (1 - Math.exp(-d * 7)); if (Math.abs(target - p) < 0.0004) p = target; masukK += (masukT - masukK) * (1 - Math.exp(-d * 9)); if (Math.abs(masukT - masukK) < 0.001) masukK = masukT; px += (mx - px) * 0.06; py += (my - py) * 0.06;
    gambar(); if (terlihat && !kalem) jalan = requestAnimationFrame(putar);
  }
  function siap() { if (mati) return; sudah = true; jam.getDelta(); ukur(); if (o.siap) o.siap(); if (kalem) gambar(); else if (!jalan) jalan = requestAnimationFrame(putar); }
  function gagal() { if (!mati && o.gagal) o.gagal(); }
  var gerak = function (e) { mx = (e.clientX / window.innerWidth - 0.5) * 2; my = (e.clientY / window.innerHeight - 0.5) * 2; };
  window.addEventListener("resize", ukur); window.addEventListener("pointermove", gerak, { passive: true }); window.addEventListener("pointermove", sorotkan, { passive: true });
  var RO = window.ResizeObserver ? new ResizeObserver(ukur) : null; if (RO) RO.observe(kanvas.parentElement);
  var IO = new IntersectionObserver(function (e) { terlihat = e[0].isIntersecting; if (terlihat && sudah && !jalan && !kalem) { jam.getDelta(); jalan = requestAnimationFrame(putar); } }); IO.observe(kanvas);
  kanvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); gagal(); });
  ukur();
  return {
    ke: function (x) { target = clamp(x, 0, 5); if (kalem && sudah) { p = target; gambar(); } },
    masuk: function (x) { masukT = clamp(x); if (kalem && sudah && masukK !== masukT) { masukK = masukT; gambar(); } },
    kalem: function (y) { kalem = y; if (y) { buka = 1; p = target; if (sudah) gambar(); } else if (sudah && !jalan) { jam.getDelta(); jalan = requestAnimationFrame(putar); } },
    potret: function (x, b, w) { kalem = true; p = target = x; buka = b === undefined ? 1 : b; wk = w || 1.3; gambar(); },
    selesai: function () { mati = true; cancelAnimationFrame(jalan); window.removeEventListener("resize", ukur); window.removeEventListener("pointermove", gerak); window.removeEventListener("pointermove", sorotkan); kanvas.removeEventListener("click", tekan); IO.disconnect(); if (RO) RO.disconnect(); S.traverse(function (x) { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); }); [tW, tA, tH, tE, tS, tM, tG].forEach(function (x) { x.dispose(); }); R.dispose(); }
  };
}
