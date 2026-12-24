// lib/ai/fake.ts
// Generator tiruan deterministik untuk pengembangan dan tes tanpa kunci API.
import type { AiGenerator } from "./provider";

export const fakeGenerator: AiGenerator = async (request) => {
  if (request.stage === "outline") {
    const count = Number(/tepat (\d) topik/.exec(request.prompt)?.[1] ?? 3);
    return {
      title: "Contoh Petualangan",
      topics: Array.from({ length: count }, (_, i) => ({
        key: `topik-${i + 1}`,
        title: `Topik Contoh ${i + 1}`,
        objective: `Menjelaskan gagasan utama topik ${i + 1}.`,
        prerequisites: i > 0 ? [`topik-${i}`] : [],
        sourceRefs: request.prompt.includes("[S1]") ? ["S1"] : [],
      })),
    };
  }
  if (request.stage === "content") {
    const topic = /untuk topik "([^"]+)"/.exec(request.prompt)?.[1] ?? "Topik";
    const mcq = (label: string) => ({
      kind: "mcq",
      prompt: `${label} ${topic}: pilih jawaban contoh yang benar.`,
      explanation: "Ini penjelasan contoh dari generator tiruan.",
      sourceRefs: [],
      options: [
        { id: "a", text: "Jawaban benar" },
        { id: "b", text: "Pengecoh satu" },
        { id: "c", text: "Pengecoh dua" },
        { id: "d", text: "Pengecoh tiga" },
      ],
      correctOptionId: "a",
    });
    const trueFalse = (label: string) => ({
      kind: "true_false",
      prompt: `${label} ${topic}: pernyataan contoh ini benar.`,
      explanation: "Pernyataan contoh ini memang dibuat benar.",
      sourceRefs: [],
      correct: true,
    });
    return {
      lesson: [
        { kind: "paragraph", text: `Paragraf contoh tentang ${topic}.`, sourceRefs: [] },
        { kind: "callout", text: "Ingat: ini hanya isi contoh.", sourceRefs: [] },
      ],
      practice: [mcq("Latihan"), trueFalse("Latihan")],
      challenge: [mcq("Tantangan"), trueFalse("Tantangan")],
      recovery: [mcq("Cadangan"), trueFalse("Cadangan")],
    };
  }
  // Tahap periksa: cari pilihan yang bertuliskan "Jawaban benar".
  return request.prompt.split("\n\n").flatMap((block) => {
    const index = /^\[(\d+)\]/.exec(block)?.[1];
    if (index === undefined) return [];
    return [{ i: Number(index), answer: /^(\w)\. Jawaban benar$/m.exec(block)?.[1] ?? "benar" }];
  });
};
