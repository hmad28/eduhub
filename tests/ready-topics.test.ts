import assert from "node:assert/strict";
import test from "node:test";
import { register } from "node:module";
import type { GenerateAdventureRequestDTO } from "../types/eduhub.ts";

register("./helpers/register.mjs", import.meta.url);
const { READY_TOPICS, findReadyTopic } = await import("../lib/adventure/ready-topics.ts");
const { canonicalHash, contentItemSchema, itemProblem, outlineSchema, sortTopics, topicContentSchema } = await import("../lib/adventure/schema.ts");
const { relabel } = await import("../lib/ai/adventure-pipeline.ts");

const request = (patch: Partial<GenerateAdventureRequestDTO> = {}): GenerateAdventureRequestDTO => ({
  source: { kind: "topic", topic: "ekosistem dan rantai makanan" },
  educationLevel: "SD",
  grade: 5,
  language: "id",
  difficulty: "beginner",
  theme: "emerald",
  topicCount: 4,
  requestId: "uji-topik-siap",
  ...patch,
});

test("isi topik siap pakai memenuhi skema yang sama dengan keluaran AI", () => {
  for (const topic of READY_TOPICS) {
    assert.ok(outlineSchema.safeParse(topic.outline).success, topic.id);
    sortTopics(topic.outline);
    assert.deepEqual(topic.contents.map((content) => content.key), topic.outline.topics.map((item) => item.key));
    const all = topic.contents.flatMap((content) => {
      const { lesson, practice, challenge, recovery } = content;
      assert.ok(topicContentSchema.safeParse({ lesson, practice, challenge, recovery }).success, topic.id);
      assert.ok(content.recovery.length >= 2);
      return [...content.practice, ...content.challenge, ...content.recovery];
    });
    for (const item of all) {
      assert.ok(contentItemSchema.safeParse(item).success, item.prompt);
      assert.equal(itemProblem(item), null, item.prompt);
    }
    assert.equal(new Set(all.map(canonicalHash)).size, all.length, "ada soal kembar");
    assert.ok(topic.contents.reduce((sum, content) => sum + content.challenge.length, 0) >= 3);
  }
});

test("mengacak pilihan tidak menggeser kunci jawaban", () => {
  for (const item of READY_TOPICS.flatMap((topic) => topic.contents.flatMap((content) => content.practice))) {
    const mixed = relabel(item);
    if (item.kind === "mcq" && mixed.kind === "mcq") {
      assert.equal(mixed.options.find((option) => option.id === mixed.correctOptionId)?.text, item.options[0].text);
    }
    if (item.kind === "matching" && mixed.kind === "matching") {
      const text = (list: { id: string; text: string }[], id: string) => list.find((option) => option.id === id)?.text;
      assert.deepEqual(
        mixed.pairs.map((pair) => [text(mixed.left, pair.leftId), text(mixed.right, pair.rightId)]),
        item.left.map((left, index) => [left.text, item.right[index].text])
      );
    }
  }
});

test("hanya dipakai saat topik, bahasa, kelas, dan panjangnya cocok", () => {
  assert.equal(findReadyTopic(request())?.id, "ekosistem");
  assert.equal(findReadyTopic(request({ source: { kind: "topic", topic: " Ekosistem  dan rantai makanan! " } }))?.id, "ekosistem");
  assert.equal(findReadyTopic(request({ source: { kind: "topic", topic: "ekosistem laut" } })), null);
  assert.equal(findReadyTopic(request({ language: "en" })), null);
  assert.equal(findReadyTopic(request({ grade: 2 })), null);
  assert.equal(findReadyTopic(request({ topicCount: 3 })), null);
  assert.equal(findReadyTopic(request({ source: { kind: "material", materialId: "10000000-0000-4000-8000-000000000001" } })), null);
});
