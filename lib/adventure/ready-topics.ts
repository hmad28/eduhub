// lib/adventure/ready-topics.ts
// Topik siap pakai: isinya sudah ditulis dan diperiksa, jadi langsung dibuka tanpa memanggil AI.
import type { TopicContent } from "@/lib/ai/adventure-pipeline";
import type { ContentItem, Outline } from "@/lib/adventure/schema";
import type { GenerateAdventureRequestDTO, LessonBlockDTO } from "@/types/eduhub";
import { READY_TOPIC_CARDS, type ReadyTopicCard } from "./ready-topic-cards";

export interface ReadyTopic extends ReadyTopicCard {
  outline: Outline;
  contents: TopicContent[];
}

const base = { sourceRefs: [] as string[] };
const say = (kind: LessonBlockDTO["kind"], text: string): LessonBlockDTO => ({ kind, text, ...base });
/** Jawaban tepat selalu ditulis pertama; urutannya diacak saat petualangan dibuat. */
const pick = (prompt: string, options: string[], explanation: string): ContentItem => ({
  kind: "mcq",
  prompt,
  options: options.map((text, i) => ({ id: "abcde"[i], text })),
  correctOptionId: "a",
  explanation,
  ...base,
});
const claim = (prompt: string, correct: boolean, explanation: string): ContentItem => ({ kind: "true_false", prompt, correct, explanation, ...base });
const match = (prompt: string, pairs: [string, string][], explanation: string): ContentItem => ({
  kind: "matching",
  prompt,
  left: pairs.map(([text], i) => ({ id: `l${i + 1}`, text })),
  right: pairs.map(([, text], i) => ({ id: `r${i + 1}`, text })),
  pairs: pairs.map((_, i) => ({ leftId: `l${i + 1}`, rightId: `r${i + 1}` })),
  explanation,
  ...base,
});

const ekosistem: Pick<ReadyTopic, "outline" | "contents"> = {
  outline: {
    title: "Ekosistem dan Rantai Makanan",
    topics: [
      { key: "komponen", title: "Komponen ekosistem", objective: "Membedakan komponen biotik dan abiotik.", prerequisites: [], ...base },
      { key: "produsen", title: "Produsen dan fotosintesis", objective: "Menjelaskan cara tumbuhan membuat makanannya.", prerequisites: ["komponen"], ...base },
      { key: "rantai", title: "Rantai makanan", objective: "Mengurutkan aliran energi pada rantai makanan.", prerequisites: ["produsen"], ...base },
      { key: "pengurai", title: "Pengurai dan keseimbangan", objective: "Menjelaskan peran pengurai dan akibat hilangnya satu makhluk hidup.", prerequisites: ["rantai"], ...base },
    ],
  },
  contents: [
    {
      key: "komponen",
      lesson: [
        say("paragraph", "Ekosistem adalah tempat makhluk hidup dan lingkungannya saling memengaruhi. Kolam, sawah, dan hutan adalah contohnya.\n\nIsinya ada dua kelompok. Komponen biotik adalah semua yang hidup, seperti ikan, rumput, dan jamur. Komponen abiotik adalah yang tidak hidup, seperti air, udara, tanah, dan cahaya matahari."),
        say("example", "Di sebuah kolam, ikan dan teratai termasuk biotik. Air, batu, dan cahaya matahari termasuk abiotik. Kalau airnya kering, ikan dan teratai ikut terganggu."),
        say("callout", "Biotik berarti hidup. Abiotik berarti tidak hidup. Keduanya saling membutuhkan."),
      ],
      practice: [
        pick("Mana yang termasuk komponen abiotik?", ["Cahaya matahari", "Rumput", "Belalang", "Jamur"], "Cahaya matahari tidak hidup, jadi termasuk abiotik. Rumput, belalang, dan jamur adalah makhluk hidup."),
        claim("Jamur termasuk komponen biotik.", true, "Jamur adalah makhluk hidup, jadi termasuk biotik."),
        match("Pasangkan benda di sawah dengan kelompoknya.", [["Padi", "Tumbuhan, termasuk biotik"], ["Katak", "Hewan, termasuk biotik"], ["Air irigasi", "Benda tak hidup, termasuk abiotik"]], "Padi dan katak hidup, sedangkan air tidak hidup."),
      ],
      challenge: [
        pick("Kolam mengering karena kemarau panjang, lalu ikannya mati. Apa yang ditunjukkan peristiwa ini?", ["Komponen abiotik memengaruhi komponen biotik", "Komponen biotik tidak butuh lingkungan", "Air termasuk komponen biotik", "Ikan termasuk komponen abiotik"], "Air adalah komponen abiotik. Saat air hilang, makhluk hidup yang bergantung padanya ikut terganggu."),
      ],
      recovery: [
        pick("Di kebun ada cacing, batu, bunga, dan kupu-kupu. Mana yang abiotik?", ["Batu", "Cacing", "Bunga", "Kupu-kupu"], "Batu tidak hidup. Cacing, bunga, dan kupu-kupu adalah makhluk hidup."),
        claim("Tanah dan udara termasuk komponen abiotik.", true, "Tanah dan udara bukan makhluk hidup, jadi termasuk abiotik."),
      ],
    },
    {
      key: "produsen",
      lesson: [
        say("paragraph", "Tumbuhan hijau disebut produsen karena bisa membuat makanannya sendiri. Caranya lewat fotosintesis.\n\nTumbuhan memakai cahaya matahari, air, dan karbon dioksida. Hasilnya glukosa sebagai makanan, dan oksigen yang dilepas ke udara."),
        say("example", "Daun mangga menangkap cahaya matahari, akarnya menyerap air, dan karbon dioksida masuk lewat pori-pori kecil di daun. Dari situ pohon mangga membuat glukosa untuk tumbuh."),
        say("callout", "Bahan fotosintesis: air dan karbon dioksida, dengan bantuan cahaya. Hasilnya: glukosa dan oksigen."),
      ],
      practice: [
        pick("Mengapa tumbuhan hijau disebut produsen?", ["Bisa membuat makanannya sendiri", "Memakan hewan kecil", "Menguraikan sisa makhluk hidup", "Hidupnya selalu di tanah"], "Produsen membuat makanannya sendiri lewat fotosintesis."),
        claim("Fotosintesis membutuhkan cahaya.", true, "Cahaya memberi energi untuk mengubah air dan karbon dioksida menjadi glukosa."),
        match("Pasangkan istilah dengan perannya dalam fotosintesis.", [["Air", "Bahan yang diserap akar"], ["Karbon dioksida", "Bahan yang diambil dari udara"], ["Glukosa", "Makanan yang dihasilkan"]], "Air dan karbon dioksida adalah bahan, sedangkan glukosa adalah hasilnya."),
      ],
      challenge: [
        pick("Sebuah tanaman disimpan di ruangan gelap selama berminggu-minggu. Apa yang paling mungkin terjadi?", ["Tanaman melemah karena tidak bisa berfotosintesis", "Tanaman tumbuh lebih subur", "Tanaman berubah menjadi konsumen", "Tanaman menghasilkan lebih banyak oksigen"], "Tanpa cahaya, fotosintesis berhenti dan persediaan makanan tanaman lama-lama habis."),
      ],
      recovery: [
        pick("Gas apa yang dilepas tumbuhan dari fotosintesis?", ["Oksigen", "Nitrogen", "Karbon monoksida", "Helium"], "Fotosintesis menghasilkan glukosa dan oksigen."),
        claim("Karbon dioksida adalah hasil fotosintesis.", false, "Karbon dioksida adalah bahannya. Hasilnya glukosa dan oksigen."),
      ],
    },
    {
      key: "rantai",
      lesson: [
        say("paragraph", "Rantai makanan menunjukkan perpindahan energi lewat proses makan dan dimakan. Arahnya selalu satu arah.\n\nUrutannya dimulai dari produsen, lalu konsumen tingkat I yang memakan tumbuhan, kemudian konsumen tingkat II dan seterusnya yang memakan hewan lain."),
        say("example", "Di sawah: padi dimakan tikus, tikus dimakan ular, lalu ular dimakan elang. Padi adalah produsen, tikus konsumen tingkat I, ular konsumen tingkat II, dan elang konsumen tingkat III."),
        say("callout", "Tanda panah pada rantai makanan berarti \"dimakan oleh\". Energi mengalir ke arah panah."),
      ],
      practice: [
        pick("Pada rantai padi, tikus, ular, elang, siapa konsumen tingkat I?", ["Tikus", "Padi", "Ular", "Elang"], "Konsumen tingkat I memakan produsen. Tikus memakan padi."),
        claim("Rantai makanan selalu dimulai dari produsen.", true, "Produsen membuat makanan pertama kali, jadi rantainya dimulai dari situ."),
        match("Pasangkan makhluk hidup dengan perannya. Rantainya: rumput, belalang, katak.", [["Rumput", "Produsen"], ["Belalang", "Konsumen tingkat I"], ["Katak", "Konsumen tingkat II"]], "Rumput membuat makanan, belalang memakan rumput, katak memakan belalang."),
      ],
      challenge: [
        pick("Di sawah, jumlah ular turun drastis. Apa yang paling mungkin terjadi lebih dulu?", ["Jumlah tikus bertambah", "Jumlah tikus langsung habis", "Padi menjadi konsumen", "Cahaya matahari berkurang"], "Ular memakan tikus. Saat ular berkurang, lebih banyak tikus yang selamat."),
        claim("Pada rantai makanan, energi berpindah dari elang kembali ke padi.", false, "Energi berpindah satu arah, dari produsen ke konsumen."),
      ],
      recovery: [
        pick("Pada rantai daun, ulat, burung, siapa konsumen tingkat II?", ["Burung", "Ulat", "Daun", "Tidak ada"], "Ulat memakan daun, jadi tingkat I. Burung memakan ulat, jadi tingkat II."),
        claim("Hewan yang memakan tumbuhan langsung disebut konsumen tingkat I.", true, "Konsumen tingkat I mendapat energinya langsung dari produsen."),
      ],
    },
    {
      key: "pengurai",
      lesson: [
        say("paragraph", "Pengurai, seperti bakteri dan jamur, memecah sisa makhluk hidup yang mati. Hasilnya zat hara yang kembali ke tanah dan dipakai tumbuhan lagi.\n\nSemua bagian ekosistem saling terhubung. Kalau satu jenis makhluk hidup hilang, yang lain ikut terpengaruh."),
        say("example", "Daun yang jatuh di hutan lama-lama hancur menjadi tanah yang subur. Jamur dan bakteri yang mengerjakannya."),
        say("callout", "Tanpa pengurai, sisa makhluk hidup akan menumpuk dan tanah kekurangan zat hara."),
      ],
      practice: [
        pick("Makhluk hidup mana yang termasuk pengurai?", ["Jamur", "Kelinci", "Padi", "Elang"], "Jamur memecah sisa makhluk hidup menjadi zat hara."),
        claim("Bakteri pengurai membantu mengembalikan zat hara ke tanah.", true, "Bakteri pengurai memecah sisa makhluk hidup, dan zat haranya diserap tumbuhan."),
        match("Pasangkan makhluk hidup dengan perannya.", [["Tumbuhan hijau", "Membuat makanan sendiri"], ["Kelinci", "Memakan tumbuhan"], ["Bakteri pengurai", "Memecah sisa makhluk hidup"]], "Ketiganya adalah produsen, konsumen, dan pengurai."),
      ],
      challenge: [
        pick("Apa yang terjadi kalau semua pengurai di hutan menghilang?", ["Sisa makhluk hidup menumpuk dan tanah makin miskin zat hara", "Tanah makin subur dengan sendirinya", "Tumbuhan tidak butuh air lagi", "Rantai makanan jadi lebih panjang"], "Pengurai mengembalikan zat hara. Tanpa mereka, zat hara tertahan di sisa makhluk hidup."),
      ],
      recovery: [
        pick("Daun kering di tanah hutan lama-lama menjadi tanah subur. Siapa yang paling berperan?", ["Bakteri dan jamur", "Elang dan ular", "Cahaya dan angin saja", "Rumput dan padi"], "Bakteri dan jamur adalah pengurai yang memecah daun kering."),
        claim("Pengurai membuat makanannya sendiri lewat fotosintesis.", false, "Yang berfotosintesis adalah produsen. Pengurai mendapat makanan dari sisa makhluk hidup."),
      ],
    },
  ],
};

const pecahan: Pick<ReadyTopic, "outline" | "contents"> = {
  outline: {
    title: "Pecahan dalam Sehari-hari",
    topics: [
      { key: "arti", title: "Arti pecahan", objective: "Membaca pembilang dan penyebut.", prerequisites: [], ...base },
      { key: "senilai", title: "Pecahan senilai", objective: "Menemukan pecahan yang nilainya sama.", prerequisites: ["arti"], ...base },
      { key: "banding", title: "Membandingkan pecahan", objective: "Menentukan pecahan yang lebih besar.", prerequisites: ["senilai"], ...base },
      { key: "jumlah", title: "Menjumlahkan pecahan", objective: "Menjumlahkan pecahan berpenyebut sama dan berbeda.", prerequisites: ["senilai"], ...base },
    ],
  },
  contents: [
    {
      key: "arti",
      lesson: [
        say("paragraph", "Pecahan dipakai saat satu benda dibagi menjadi beberapa bagian yang sama besar.\n\nAngka di bawah disebut penyebut, yaitu banyak bagian seluruhnya. Angka di atas disebut pembilang, yaitu banyak bagian yang diambil."),
        say("example", "Sebuah martabak dipotong menjadi 8 bagian sama besar. Kamu makan 3 potong. Yang kamu makan adalah 3/8 martabak."),
        say("callout", "Bagiannya harus sama besar. Kalau tidak, itu belum bisa disebut pecahan yang tepat."),
      ],
      practice: [
        pick("Pizza dipotong 6 bagian sama besar dan dimakan 2 potong. Berapa bagian yang dimakan?", ["2/6", "6/2", "2/4", "4/6"], "Ada 6 bagian seluruhnya dan 2 yang dimakan, jadi 2/6."),
        claim("Pada pecahan 3/5, angka 5 adalah penyebut.", true, "Penyebut ada di bawah dan menunjukkan banyak bagian seluruhnya."),
        match("Pasangkan cerita dengan pecahannya.", [["1 dari 4 potong kue", "1/4"], ["3 dari 4 potong kue", "3/4"], ["2 dari 5 potong kue", "2/5"]], "Banyak yang diambil di atas, banyak seluruhnya di bawah."),
      ],
      challenge: [
        pick("Cokelat 10 kotak sudah dimakan 3 kotak. Berapa bagian yang tersisa?", ["7/10", "3/10", "7/3", "10/7"], "Sisanya 10 - 3 = 7 kotak dari 10 kotak, jadi 7/10."),
      ],
      recovery: [
        pick("Ada 5 balon dan 2 di antaranya merah. Berapa bagian yang merah?", ["2/5", "5/2", "3/5", "2/3"], "Yang merah 2 dari 5 balon, jadi 2/5."),
        claim("Pada pecahan 4/9, angka 4 adalah penyebut.", false, "Angka 4 ada di atas, jadi itu pembilang. Penyebutnya 9."),
      ],
    },
    {
      key: "senilai",
      lesson: [
        say("paragraph", "Dua pecahan disebut senilai kalau besarnya sama, walau angkanya berbeda.\n\nCaranya: kalikan atau bagi pembilang dan penyebut dengan angka yang sama, asal bukan nol."),
        say("example", "1/2 kue sama banyaknya dengan 2/4 kue. Pembilang dan penyebutnya sama-sama dikali 2: 1 x 2 = 2 dan 2 x 2 = 4."),
        say("callout", "Atas dikali 3, bawah juga harus dikali 3. Jangan cuma salah satunya."),
      ],
      practice: [
        pick("Mana yang senilai dengan 1/2?", ["3/6", "2/3", "1/4", "3/5"], "1/2 dikali 3 atas dan bawah menjadi 3/6."),
        claim("2/3 senilai dengan 4/6.", true, "Pembilang dan penyebut 2/3 sama-sama dikali 2 menjadi 4/6."),
        match("Pasangkan pecahan yang senilai.", [["1/3", "2/6"], ["3/4", "6/8"], ["2/5", "4/10"]], "Semuanya dikali 2 di atas dan di bawah."),
      ],
      challenge: [
        pick("Bentuk paling sederhana dari 6/9 adalah...", ["2/3", "3/6", "1/3", "3/4"], "6 dan 9 sama-sama bisa dibagi 3, hasilnya 2/3."),
      ],
      recovery: [
        pick("Mana yang senilai dengan 1/4?", ["2/8", "2/4", "4/1", "1/8"], "1/4 dikali 2 atas dan bawah menjadi 2/8."),
        claim("5/10 senilai dengan 1/2.", true, "5 dan 10 sama-sama dibagi 5 menjadi 1/2."),
      ],
    },
    {
      key: "banding",
      lesson: [
        say("paragraph", "Kalau penyebutnya sama, bandingkan pembilangnya. Yang pembilangnya lebih besar, nilainya lebih besar.\n\nKalau penyebutnya berbeda, samakan dulu penyebutnya memakai pecahan senilai, baru bandingkan."),
        say("example", "Mana yang lebih besar, 1/2 atau 2/5? Samakan penyebutnya menjadi 10. 1/2 = 5/10 dan 2/5 = 4/10. Jadi 1/2 lebih besar."),
        say("callout", "Penyebut lebih besar bukan berarti nilainya lebih besar. 1/8 lebih kecil dari 1/4 karena kuenya dipotong lebih banyak."),
      ],
      practice: [
        pick("Mana yang paling besar?", ["5/7", "3/7", "2/7", "4/7"], "Penyebutnya sama, jadi yang pembilangnya terbesar yang menang: 5/7."),
        claim("1/6 lebih besar dari 1/3.", false, "Kue yang dipotong 6 potongannya lebih kecil daripada yang dipotong 3."),
        match("Pasangkan pecahan dengan bentuknya saat penyebutnya 12.", [["1/2", "6/12"], ["1/3", "4/12"], ["1/4", "3/12"]], "Atas dan bawah dikali angka yang sama sampai penyebutnya 12."),
      ],
      challenge: [
        pick("Rani minum 2/3 botol, Dito minum 3/4 botol. Ukuran botolnya sama. Siapa yang minum lebih banyak?", ["Dito", "Rani", "Sama banyak", "Tidak bisa diketahui"], "2/3 = 8/12 dan 3/4 = 9/12, jadi Dito minum lebih banyak."),
      ],
      recovery: [
        pick("Mana yang lebih besar dari 1/2?", ["3/5", "2/5", "1/3", "3/8"], "3/5 = 6/10, sedangkan 1/2 = 5/10."),
        claim("4/9 lebih kecil dari 7/9.", true, "Penyebutnya sama, dan 4 lebih kecil dari 7."),
      ],
    },
    {
      key: "jumlah",
      lesson: [
        say("paragraph", "Kalau penyebutnya sama, jumlahkan pembilangnya saja. Penyebutnya tetap.\n\nKalau penyebutnya berbeda, samakan dulu penyebutnya, baru jumlahkan."),
        say("example", "1/4 + 1/2. Ubah 1/2 menjadi 2/4. Lalu 1/4 + 2/4 = 3/4."),
        say("callout", "Penyebut jangan ikut dijumlahkan. 1/5 + 2/5 = 3/5, bukan 3/10."),
      ],
      practice: [
        pick("Berapa 2/7 + 3/7?", ["5/7", "5/14", "6/7", "1/7"], "Penyebutnya sama, jadi 2 + 3 = 5 dan penyebutnya tetap 7."),
        claim("1/3 + 1/3 = 2/6.", false, "Penyebutnya tetap 3, jadi hasilnya 2/3."),
        match("Pasangkan penjumlahan dengan hasilnya.", [["1/5 + 3/5", "4/5"], ["1/2 + 1/4", "3/4"], ["1/6 + 1/3", "1/2"]], "Samakan penyebut dulu kalau berbeda. 1/6 + 2/6 = 3/6, yaitu 1/2."),
      ],
      challenge: [
        pick("Ibu memakai 1/2 kg gula untuk kue dan 1/3 kg untuk sirup. Berapa gula yang dipakai?", ["5/6 kg", "2/5 kg", "1/6 kg", "2/6 kg"], "1/2 = 3/6 dan 1/3 = 2/6, jadi jumlahnya 5/6 kg."),
        claim("3/8 + 1/4 = 5/8.", true, "1/4 = 2/8, lalu 3/8 + 2/8 = 5/8."),
      ],
      recovery: [
        pick("Berapa 1/6 + 4/6?", ["5/6", "5/12", "3/6", "4/6"], "1 + 4 = 5 dan penyebutnya tetap 6."),
        claim("1/2 + 1/2 = 1.", true, "Dua setengah bagian menjadi satu bagian utuh."),
      ],
    },
  ],
};

const CONTENT: Record<string, Pick<ReadyTopic, "outline" | "contents">> = { ekosistem, pecahan };
export const READY_TOPICS: ReadyTopic[] = READY_TOPIC_CARDS.map((card) => ({ ...card, ...CONTENT[card.id] }));

const tidy = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** Hanya cocok bila topiknya sama persis, berbahasa Indonesia, dan kelasnya sesuai. */
export function findReadyTopic(input: GenerateAdventureRequestDTO): ReadyTopic | null {
  const { source, grade, language } = input;
  if (source.kind !== "topic" || language !== "id" || !grade) return null;
  const wanted = tidy(source.topic);
  return (
    READY_TOPICS.find(
      (topic) =>
        tidy(topic.title) === wanted &&
        grade >= topic.grades[0] &&
        grade <= topic.grades[1] &&
        (input.topicCount ?? 4) === topic.outline.topics.length
    ) ?? null
  );
}
