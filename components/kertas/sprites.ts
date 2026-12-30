// Letak tiap guntingan di lembar gambarnya: [x, y, lebar, tinggi]. Gambarnya ada di public/kertas.
type Box = readonly [number, number, number, number];
interface Sheet {
  width: number;
  height: number;
  at: Record<string, Box>;
}

export const SHEETS = {
  cutouts: {
    width: 4096,
    height: 3767,
    at: {
      r_ajar: [32, 32, 680, 781],
      r_joget: [776, 32, 640, 735],
      pulauH: [1480, 32, 1240, 731],
      pensil: [2784, 32, 130, 662],
      r_lompat: [2978, 32, 560, 643],
      r_teropong: [32, 877, 560, 643],
      r_tulis: [656, 877, 560, 643],
      matahari: [1280, 877, 620, 620],
      balon: [1964, 877, 420, 560],
      balonT: [2448, 877, 420, 560],
      balonU: [2932, 877, 420, 560],
      cemara1: [3416, 877, 340, 553],
      pulauU: [32, 1584, 900, 530],
      r_baca: [996, 1584, 460, 528],
      kartu: [1520, 1584, 720, 517],
      sekolah: [2304, 1584, 760, 511],
      pohon1: [3128, 1584, 380, 507],
      candi2: [3572, 1584, 420, 490],
      cemara2: [32, 2178, 300, 488],
      r_jalan: [396, 2178, 400, 459],
      pohon3: [860, 2178, 340, 454],
      peti: [1264, 2178, 460, 417],
      pulauP: [1788, 2178, 700, 413],
      pulauT: [2552, 2178, 700, 413],
      bendera: [3316, 2178, 200, 389],
      pulauK: [32, 2730, 640, 377],
      labu: [736, 2730, 300, 375],
      merahputih: [1100, 2730, 320, 366],
      rumah: [1484, 2730, 360, 348],
      gunung: [1908, 2730, 600, 347],
      awan1: [2572, 2730, 560, 333],
      magnet: [3196, 2730, 320, 320],
      koin: [3580, 2730, 320, 320],
      bola: [32, 3171, 320, 320],
      bulan: [416, 3171, 300, 300],
      hai: [780, 3171, 340, 295],
      palet: [1184, 3171, 340, 287],
      buku: [1588, 3171, 360, 282],
      fosil: [2012, 3171, 300, 277],
      katak: [2376, 3171, 360, 277],
      cacing: [2800, 3171, 340, 261],
      jamur: [3204, 3171, 230, 211],
      pesawat: [3498, 3171, 360, 204],
      bunga: [3922, 3171, 140, 193],
      permata: [32, 3555, 180, 180],
      busur: [276, 3555, 340, 179],
      tulang: [680, 3555, 320, 160],
      semak: [1064, 3555, 300, 141],
      bintang: [1428, 3555, 110, 110],
    },
  },
  faces: {
    width: 2048,
    height: 2048,
    at: {
      r_jalan_a: [15, 15, 368, 423],
      r_jalan_b: [413, 15, 368, 423],
      r_baca_a: [811, 15, 368, 423],
      r_baca_b: [1209, 15, 368, 423],
      r_lompat_a: [1607, 15, 368, 423],
      r_lompat_b: [15, 468, 368, 423],
      r_teropong_a: [413, 468, 368, 423],
      r_teropong_b: [811, 468, 368, 423],
      r_ajar_a: [1209, 468, 368, 423],
      r_ajar_b: [1607, 468, 368, 423],
      r_joget_a: [15, 921, 368, 423],
      r_joget_b: [413, 921, 368, 423],
      r_tulis_a: [811, 921, 368, 423],
      r_tulis_b: [1209, 921, 368, 423],
      katak_a: [1607, 921, 320, 247],
      katak_b: [15, 1374, 320, 247],
      cacing_a: [365, 1374, 320, 246],
      cacing_b: [715, 1374, 320, 246],
    },
  },
  items: {
    width: 2048,
    height: 1959,
    at: {
      tegakH: [22, 22, 330, 435],
      tegakM: [396, 22, 330, 435],
      tegakU: [770, 22, 330, 435],
      tegakB: [1144, 22, 330, 435],
      tegakK: [1518, 22, 330, 435],
      tegakO: [22, 501, 330, 435],
      kasRp: [396, 501, 420, 378],
      md_bintang: [860, 501, 300, 369],
      md_api: [1204, 501, 300, 369],
      md_pulau: [1548, 501, 300, 369],
      md_buku: [22, 980, 300, 369],
      sobek: [366, 980, 420, 336],
      av_beruang: [830, 980, 300, 300],
      av_kelinci: [1174, 980, 300, 300],
      av_burung: [1518, 980, 300, 300],
      av_kucing: [22, 1393, 300, 300],
      av_panda: [366, 1393, 300, 300],
      av_ayam: [710, 1393, 300, 300],
      av_kodok: [1054, 1393, 300, 300],
      bintangB: [1398, 1393, 300, 300],
      petir: [1742, 1393, 150, 200],
      api: [22, 1737, 160, 200],
    },
  },
} as const satisfies Record<string, Sheet>;

export type CutoutName = keyof typeof SHEETS.cutouts.at;
export type ItemName = keyof typeof SHEETS.items.at;
export type SpriteName = CutoutName | ItemName;

const has = <T extends object>(object: T, key: PropertyKey): key is keyof T => key in object;

export function findSprite(name: SpriteName): { sheet: "cutouts" | "items"; box: Box } {
  return has(SHEETS.cutouts.at, name) ? { sheet: "cutouts", box: SHEETS.cutouts.at[name] } : { sheet: "items", box: SHEETS.items.at[name as ItemName] };
}

/** Ekspresi rubah, katak, dan cacing: _a waktu disorot, _b waktu diklik. */
export function findFace(name: string, mood: "a" | "b"): Box | null {
  const key = `${name}_${mood}`;
  return has(SHEETS.faces.at, key) ? SHEETS.faces.at[key] : null;
}

/** Potongan lembar gambar dalam persen, jadi ukurannya bebas mengikuti wadah. */
export function crop(sheet: keyof typeof SHEETS, [x, y, w, h]: Box) {
  const { width, height } = SHEETS[sheet];
  return {
    backgroundImage: `var(--${sheet})`,
    backgroundSize: `${((width / w) * 100).toFixed(2)}% ${((height / h) * 100).toFixed(2)}%`,
    backgroundPosition: `${((x / (width - w)) * 100).toFixed(3)}% ${((y / (height - h)) * 100).toFixed(3)}%`,
  };
}

/** Benda yang mewakili tiap mapel. */
export const SUBJECT_ART: Record<string, CutoutName> = {
  "matematika": "busur",
  "ipa": "pohon1",
  "ips": "rumah",
  "fisika": "magnet",
  "kimia": "labu",
  "biologi": "katak",
  "sejarah": "candi2",
  "geografi": "gunung",
  "ekonomi": "koin",
  "sosiologi": "sekolah",
  "bahasa-indonesia": "buku",
  "bahasa-inggris": "hai",
  "pkn": "merahputih",
  "seni-budaya": "palet",
  "pjok": "bola",
};
