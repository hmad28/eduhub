export interface Candidate {
  id: string;
  fingerprint: string;
  bab: string | null;
  useCount: number;
}

type Random = () => number;

function shuffle<T>(items: T[], rand: Random): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Picks `n` questions for one student.
 *
 * 1. Coverage: every chapter gets at least one slot (when n allows), and the rest are shared in
 *    proportion to how many questions each chapter holds. Ties go to the chapter with the most
 *    questions this student has not seen, so novelty is spent where it is available.
 * 2. Inside a chapter: questions the student has never seen come first (least used overall first,
 *    random among ties), then seen ones, longest ago first.
 *
 * @param seen fingerprint -> epoch ms the student last saw it
 */
export function selectQuestions(
  candidates: Candidate[],
  seen: Map<string, number>,
  n: number,
  rand: Random = Math.random
): Candidate[] {
  const byBab = new Map<string, Candidate[]>();
  for (const c of candidates) {
    const key = c.bab ?? "";
    const list = byBab.get(key);
    if (list) list.push(c);
    else byBab.set(key, [c]);
  }

  const groups = [...byBab.values()].map((list) => {
    const unseen = shuffle(list.filter((c) => !seen.has(c.fingerprint)), rand).sort(
      (a, b) => a.useCount - b.useCount
    );
    const seenBefore = shuffle(list.filter((c) => seen.has(c.fingerprint)), rand).sort(
      (a, b) => seen.get(a.fingerprint)! - seen.get(b.fingerprint)!
    );
    return { queue: [...unseen, ...seenBefore], unseen: unseen.length, alloc: 0 };
  });

  const total = candidates.length;
  const take = Math.min(n, total);
  let slots = take;

  if (take >= groups.length) {
    for (const g of groups) {
      g.alloc = 1;
      slots--;
    }
  }

  while (slots > 0) {
    let best: (typeof groups)[number] | null = null;
    let bestScore = -Infinity;
    for (const g of groups) {
      if (g.alloc >= g.queue.length) continue;
      const deficit = (take * g.queue.length) / total - g.alloc;
      // Deficit decides; spare unseen questions and a little noise only break ties.
      const score = deficit + 0.001 * (g.unseen - g.alloc) + rand() * 1e-6;
      if (score > bestScore) {
        bestScore = score;
        best = g;
      }
    }
    if (!best) break;
    best.alloc++;
    slots--;
  }

  return groups.flatMap((g) => g.queue.slice(0, g.alloc));
}
