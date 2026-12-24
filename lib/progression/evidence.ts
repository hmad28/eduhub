// lib/progression/evidence.ts
// Bukti per topik dan rekomendasi pemulihan deterministik (docs/07). Tanpa I/O.
import type { RecoveryReasonCode, TopicEvidenceStatus } from "../../types/eduhub.ts";

const WINDOW = 10;
const MIN_OBSERVATIONS = 3;

export interface ItemAttempt {
  itemId: string;
  topicId: string;
  scoreFraction: number;
  submittedAt: Date;
}

export interface TopicEvidence {
  topicId: string;
  observedCount: number;
  correctEquivalent: number;
  status: TopicEvidenceStatus;
  lastIncorrectAt: Date | null;
}

export function evidenceStatus(observed: number, correct: number): TopicEvidenceStatus {
  if (observed <= 0) return "not_assessed";
  if (observed < MIN_OBSERVATIONS) return "early_evidence";
  const ratio = correct / observed;
  if (ratio < 0.6) return "review_recommended";
  if (ratio < 0.8) return "developing";
  return "doing_well";
}

/** Percobaan pertama tiap soal, 10 soal unik terbaru, supaya hafalan kunci tidak menaikkan bukti. */
export function summarizeTopic(topicId: string, attempts: ItemAttempt[]): TopicEvidence {
  const first = new Map<string, ItemAttempt>();
  for (const attempt of attempts) {
    if (attempt.topicId !== topicId) continue;
    const seen = first.get(attempt.itemId);
    if (!seen || attempt.submittedAt < seen.submittedAt) first.set(attempt.itemId, attempt);
  }
  const recent = [...first.values()]
    .sort((a, b) => b.submittedAt.getTime() - a.submittedAt.getTime())
    .slice(0, WINDOW);
  const correctEquivalent = recent.reduce((sum, a) => sum + a.scoreFraction, 0);
  const lastIncorrect = recent.find((a) => a.scoreFraction < 1);
  return {
    topicId,
    observedCount: recent.length,
    correctEquivalent: Math.round(correctEquivalent * 100) / 100,
    status: evidenceStatus(recent.length, correctEquivalent),
    lastIncorrectAt: lastIncorrect?.submittedAt ?? null,
  };
}

export interface RecoveryCandidate {
  topicId: string;
  reasonCode: RecoveryReasonCode;
}

/** Ketepatan terendah dulu; seri dipecah kesalahan terbaru, lalu urutan materi. */
export function rankRecoveryCandidates(
  evidence: TopicEvidence[],
  recoveredSince: Map<string, Date> = new Map()
): RecoveryCandidate[] {
  const order = new Map(evidence.map((e, i) => [e.topicId, i]));
  const ratio = (e: TopicEvidence) =>
    e.observedCount > 0 ? e.correctEquivalent / e.observedCount : 1;
  return evidence
    .filter((e) => {
      if (e.status === "review_recommended") return true;
      if (!e.lastIncorrectAt) return false;
      const recovered = recoveredSince.get(e.topicId);
      return !recovered || recovered < e.lastIncorrectAt;
    })
    .sort(
      (a, b) =>
        Number(b.status === "review_recommended") - Number(a.status === "review_recommended") ||
        ratio(a) - ratio(b) ||
        (b.lastIncorrectAt?.getTime() ?? 0) - (a.lastIncorrectAt?.getTime() ?? 0) ||
        (order.get(a.topicId) ?? 0) - (order.get(b.topicId) ?? 0)
    )
    .map((e) => ({
      topicId: e.topicId,
      reasonCode: e.status === "review_recommended" ? "below_threshold" : "incorrect_response",
    }));
}

export function recoveryExplanation(reason: RecoveryReasonCode, topicTitle: string): string {
  if (reason === "below_threshold") {
    return `Kamu masih sering keliru di ${topicTitle}. Coba misi singkat ini.`;
  }
  return `Ada jawaban yang meleset di ${topicTitle}. Mau coba satu soal lagi?`;
}
