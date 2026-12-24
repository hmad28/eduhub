// lib/db/schema.ts
import {
  pgTable,
  text,
  timestamp,
  integer,
  json,
  jsonb,
  uuid,
  real,
  date,
  primaryKey,
  unique,
  uniqueIndex,
  index,
  foreignKey,
  check,
  boolean,
} from "drizzle-orm/pg-core";
import { relations, sql } from "drizzle-orm";

// ============ AUTH TABLES ============

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name"),
  email: text("email").unique().notNull(),
  emailVerified: timestamp("email_verified", { mode: "date" }),
  image: text("image"),
  imageKey: text("image_key"),
  password: text("password"), // For credentials login
  role: text("role").default("user"), // user, admin
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const accounts = pgTable(
  "accounts",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("provider_account_id").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (account) => ({
    compoundKey: primaryKey({
      columns: [account.provider, account.providerAccountId],
    }),
  })
);

export const sessions = pgTable("sessions", {
  sessionToken: text("session_token").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { mode: "date" }).notNull(),
});

export const verificationTokens = pgTable(
  "verification_tokens",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires", { mode: "date" }).notNull(),
  },
  (vt) => ({
    compoundKey: primaryKey({ columns: [vt.identifier, vt.token] }),
  })
);

// ============ EXAM TABLES ============

export const exams = pgTable("exams", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  jenjang: text("jenjang").notNull(), // SD, SMP, SMA
  kelas: integer("kelas").notNull(),
  semester: integer("semester").notNull(),
  mataPelajaran: text("mata_pelajaran").notNull(),

  // Soal (stored as JSON)
  soalPG: json("soal_pg").notNull(),
  soalEssay: json("soal_essay").notNull(),

  uploadedFileUrl: text("uploaded_file_url"),

  // The server's deadline is authoritative; the client timer only displays it.
  durasiMenit: integer("durasi_menit"),
  expiresAt: timestamp("expires_at"),
  // Set atomically on the first submit so an exam is graded at most once.
  submittedAt: timestamp("submitted_at"),
  retakeOfExamId: uuid("retake_of_exam_id"),

  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const examResults = pgTable("exam_results", {
  id: uuid("id").defaultRandom().primaryKey(),
  examId: uuid("exam_id")
    .notNull()
    .references(() => exams.id, { onDelete: "cascade" }),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),

  // Jawaban user
  jawabanPG: json("jawaban_pg").notNull(),
  jawabanEssay: json("jawaban_essay").notNull(),

  // Hasil penilaian
  nilaiPG: real("nilai_pg").notNull(),
  nilaiEssay: real("nilai_essay").notNull(),
  nilaiTotal: real("nilai_total").notNull(),
  benarPG: integer("benar_pg").notNull(),
  salahPG: integer("salah_pg").notNull(),
  status: text("status").notNull(), // LULUS, TIDAK_LULUS

  // Pembahasan (stored as JSON)
  penilaianDetail: json("penilaian_detail"),
  pembahasan: json("pembahasan"),

  // Waktu
  waktuMulai: timestamp("waktu_mulai"),
  waktuSelesai: timestamp("waktu_selesai"),
  durasiMenit: integer("durasi_menit"),

  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ============ RELATIONS ============

export const usersRelations = relations(users, ({ many }) => ({
  accounts: many(accounts),
  sessions: many(sessions),
  exams: many(exams),
  examResults: many(examResults),
}));

export const examsRelations = relations(exams, ({ one, many }) => ({
  user: one(users, {
    fields: [exams.userId],
    references: [users.id],
  }),
  results: many(examResults),
}));

export const examResultsRelations = relations(examResults, ({ one }) => ({
  exam: one(exams, {
    fields: [examResults.examId],
    references: [exams.id],
  }),
  user: one(users, {
    fields: [examResults.userId],
    references: [users.id],
  }),
}));

// ============ TYPES ============

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Exam = typeof exams.$inferSelect;
export type NewExam = typeof exams.$inferInsert;
export type ExamResult = typeof examResults.$inferSelect;
export type NewExamResult = typeof examResults.$inferInsert;

// Fixed-window request counters, keyed by action and caller (user id or IP).
export const rateLimits = pgTable(
  "rate_limits",
  {
    key: text("key").notNull(),
    windowStart: timestamp("window_start", { mode: "date" }).notNull(),
    count: integer("count").notNull().default(0),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.key, t.windowStart] }),
  })
);

// Study material extracted text + private UploadThing storage reference (Q13).
export const materials = pgTable(
  "materials",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    fileName: text("file_name").notNull(),
    textContent: text("text_content").notNull(),
    charCount: integer("char_count").notNull(),
    storageKey: text("storage_key"),
    mimeType: text("mime_type"),
    byteSize: integer("byte_size"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    check(
      "materials_byte_size_check",
      sql`${t.byteSize} IS NULL OR ${t.byteSize} >= 0`
    ),
  ]
);

// Verified questions kept for reuse, so most exams are assembled without calling the model.
export const questionBank = pgTable(
  "question_bank",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    jenjang: text("jenjang").notNull(),
    kelas: integer("kelas").notNull(),
    semester: integer("semester").notNull(),
    mapelId: text("mapel_id").notNull(),
    tipe: text("tipe").notNull(), // "pg" | "essay"
    // Hash of the normalized question text; stops the same question being stored twice.
    fingerprint: text("fingerprint").notNull(),
    soal: json("soal").notNull(),
    useCount: integer("use_count").notNull().default(0),
    // Inactive questions are never served. Existing exams keep their own copy, so history is intact.
    aktif: boolean("aktif").notNull().default(true),
    // Textbook chapter the question was written for; used to keep exam coverage balanced.
    bab: text("bab"),
    // Why a question was deactivated.
    catatan: text("catatan"),
    verifiedAt: timestamp("verified_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    unique: uniqueIndex("question_bank_unique").on(
      t.jenjang, t.kelas, t.semester, t.mapelId, t.tipe, t.fingerprint
    ),
  })
);

// ============ EDUHUB FOUNDATION (0006) ============

export const userCapabilities = pgTable(
  "user_capabilities",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    capability: text("capability").notNull(),
    grantedAt: timestamp("granted_at", { withTimezone: true }).defaultNow().notNull(),
    grantedBy: uuid("granted_by").references(() => users.id, { onDelete: "set null" }),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.capability], name: "user_capabilities_pk" }),
    check("user_capabilities_check", sql`${t.capability} IN ('teacher', 'superadmin')`),
  ]
);

export const userPreferences = pgTable(
  "user_preferences",
  {
    userId: uuid("user_id")
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    locale: text("locale").notNull().default("id"),
    timezone: text("timezone").notNull().default("Asia/Jakarta"),
    reducedMotion: boolean("reduced_motion").notNull().default(false),
    soundEnabled: boolean("sound_enabled").notNull().default(false),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [check("user_preferences_locale_check", sql`${t.locale} IN ('id', 'en')`)]
);

export const sourceSnapshots = pgTable(
  "source_snapshots",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    materialId: uuid("material_id").references(() => materials.id, {
      onDelete: "set null",
    }),
    storageKey: text("storage_key"),
    kind: text("kind").notNull(),
    title: text("title").notNull(),
    text: text("text"),
    segments: jsonb("segments").notNull().default([]),
    totalChars: integer("total_chars").notNull().default(0),
    usedChars: integer("used_chars").notNull().default(0),
    truncated: boolean("truncated").notNull().default(false),
    hash: text("hash").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    check("source_snapshots_kind_check", sql`${t.kind} IN ('material', 'topic')`),
    check(
      "source_snapshots_chars_check",
      sql`${t.totalChars} >= 0 AND ${t.usedChars} >= 0 AND ${t.usedChars} <= ${t.totalChars}`
    ),
    index("source_snapshots_owner_created_idx").on(t.ownerId, t.createdAt),
  ]
);

export const generationJobs = pgTable(
  "generation_jobs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    actorId: uuid("actor_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    sourceSnapshotId: uuid("source_snapshot_id")
      .notNull()
      .references(() => sourceSnapshots.id, { onDelete: "cascade" }),
    adventureId: uuid("adventure_id").references(() => adventures.id, {
      onDelete: "set null",
    }),
    state: text("state").notNull().default("queued"),
    stage: text("stage").notNull().default("prepare"),
    attempts: integer("attempts").notNull().default(0),
    leaseToken: text("lease_token"),
    leaseUntil: timestamp("lease_until", { withTimezone: true }),
    nextRunAt: timestamp("next_run_at", { withTimezone: true }).defaultNow().notNull(),
    requestKey: text("request_key").notNull(),
    inputHash: text("input_hash").notNull(),
    intermediate: jsonb("intermediate"),
    resultVersionId: uuid("result_version_id").references(() => adventureVersions.id, {
      onDelete: "set null",
    }),
    errorCode: text("error_code"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("generation_jobs_actor_req_uq").on(t.actorId, t.requestKey),
    index("generation_jobs_state_next_idx").on(t.state, t.nextRunAt),
    check(
      "generation_jobs_state_check",
      sql`${t.state} IN ('queued', 'running', 'validating', 'ready', 'failed', 'cancelled')`
    ),
    check(
      "generation_jobs_stage_check",
      sql`${t.stage} IN ('prepare', 'outline', 'content', 'verify', 'persist')`
    ),
    check("generation_jobs_attempts_check", sql`${t.attempts} >= 0`),
  ]
);

export const auditEvents = pgTable(
  "audit_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    targetType: text("target_type").notNull(),
    targetId: uuid("target_id").notNull(),
    classId: uuid("class_id"),
    requestId: text("request_id").notNull(),
    metadataSafe: jsonb("metadata_safe").notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("audit_events_actor_created_idx").on(t.actorId, t.createdAt),
    index("audit_events_target_created_idx").on(t.targetType, t.targetId, t.createdAt),
  ]
);

// ============ EDUHUB ADVENTURES & CONTENT (0007) ============

export const adventures = pgTable(
  "adventures",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("adventures_owner_archived_idx").on(t.ownerId, t.archivedAt)]
);

export const adventureVersions = pgTable(
  "adventure_versions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    adventureId: uuid("adventure_id")
      .notNull()
      .references(() => adventures.id, { onDelete: "cascade" }),
    versionNo: integer("version_no").notNull(),
    sourceSnapshotId: uuid("source_snapshot_id")
      .notNull()
      .references(() => sourceSnapshots.id, { onDelete: "restrict" }),
    state: text("state").notNull().default("DRAFT"),
    language: text("language").notNull().default("id"),
    educationLevel: text("education_level").notNull().default("SMP"),
    grade: integer("grade"),
    theme: text("theme").notNull().default("indigo"),
    schemaVersion: integer("schema_version").notNull().default(1),
    revisionNo: integer("revision_no").notNull().default(1),
    reviewedBy: uuid("reviewed_by").references(() => users.id, { onDelete: "set null" }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    reviewedRevision: integer("reviewed_revision"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    unique("adventure_versions_adv_ver_uq").on(t.adventureId, t.versionNo),
    check("adventure_versions_ver_no_check", sql`${t.versionNo} >= 1`),
    check("adventure_versions_rev_no_check", sql`${t.revisionNo} >= 1`),
    check(
      "adventure_versions_state_check",
      sql`${t.state} IN ('DRAFT', 'READY', 'ACTIVE', 'PUBLISHED', 'ARCHIVED')`
    ),
    check("adventure_versions_lang_check", sql`${t.language} IN ('id', 'en')`),
    check(
      "adventure_versions_level_check",
      sql`${t.educationLevel} IN ('SD', 'SMP', 'SMA', 'UMUM')`
    ),
    check(
      "adventure_versions_theme_check",
      sql`${t.theme} IN ('indigo', 'emerald', 'amber', 'sky', 'rose')`
    ),
  ]
);

export const topics = pgTable(
  "topics",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    versionId: uuid("version_id")
      .notNull()
      .references(() => adventureVersions.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    title: text("title").notNull(),
    objective: text("objective").notNull(),
    sourceRefs: jsonb("source_refs").notNull().default([]),
    sortOrder: integer("sort_order").notNull(),
  },
  (t) => [
    unique("topics_version_key_uq").on(t.versionId, t.key),
    unique("topics_version_id_uq").on(t.versionId, t.id),
    check("topics_sort_order_check", sql`${t.sortOrder} >= 0`),
  ]
);

export const topicEdges = pgTable(
  "topic_edges",
  {
    versionId: uuid("version_id")
      .notNull()
      .references(() => adventureVersions.id, { onDelete: "cascade" }),
    prerequisiteTopicId: uuid("prerequisite_topic_id").notNull(),
    topicId: uuid("topic_id").notNull(),
  },
  (t) => [
    primaryKey({
      columns: [t.versionId, t.prerequisiteTopicId, t.topicId],
      name: "topic_edges_pk",
    }),
    check(
      "topic_edges_not_self_check",
      sql`${t.prerequisiteTopicId} <> ${t.topicId}`
    ),
    foreignKey({
      columns: [t.versionId, t.prerequisiteTopicId],
      foreignColumns: [topics.versionId, topics.id],
      name: "topic_edges_prereq_fk",
    }).onDelete("cascade"),
    foreignKey({
      columns: [t.versionId, t.topicId],
      foreignColumns: [topics.versionId, topics.id],
      name: "topic_edges_topic_fk",
    }).onDelete("cascade"),
  ]
);

export const nodes = pgTable(
  "nodes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    versionId: uuid("version_id")
      .notNull()
      .references(() => adventureVersions.id, { onDelete: "cascade" }),
    topicId: uuid("topic_id"),
    kind: text("kind").notNull(),
    title: text("title").notNull(),
    sortOrder: integer("sort_order").notNull(),
    lessonBlocks: jsonb("lesson_blocks").notNull().default([]),
    required: boolean("required").notNull().default(true),
  },
  (t) => [
    unique("nodes_version_sort_uq").on(t.versionId, t.sortOrder),
    unique("nodes_version_id_uq").on(t.versionId, t.id),
    check(
      "nodes_kind_check",
      sql`${t.kind} IN ('LESSON', 'PRACTICE', 'CHALLENGE', 'RECOVERY')`
    ),
    check("nodes_sort_order_check", sql`${t.sortOrder} >= 0`),
    foreignKey({
      columns: [t.versionId, t.topicId],
      foreignColumns: [topics.versionId, topics.id],
      name: "nodes_version_topic_fk",
    }).onDelete("restrict"),
  ]
);

export const items = pgTable(
  "items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    versionId: uuid("version_id")
      .notNull()
      .references(() => adventureVersions.id, { onDelete: "cascade" }),
    topicId: uuid("topic_id").notNull(),
    kind: text("kind").notNull(),
    publicPayload: jsonb("public_payload").notNull(),
    answerPayload: jsonb("answer_payload").notNull(),
    explanation: text("explanation").notNull(),
    sourceRefs: jsonb("source_refs").notNull().default([]),
    canonicalHash: text("canonical_hash").notNull(),
    verificationStatus: text("verification_status").notNull().default("pending"),
    difficulty: text("difficulty").notNull().default("beginner"),
    poolKind: text("pool_kind").notNull().default("practice"),
  },
  (t) => [
    unique("items_version_hash_uq").on(t.versionId, t.canonicalHash),
    unique("items_version_id_uq").on(t.versionId, t.id),
    check("items_kind_check", sql`${t.kind} IN ('mcq', 'true_false', 'matching')`),
    check(
      "items_verify_status_check",
      sql`${t.verificationStatus} IN ('pending', 'verified', 'flagged', 'rejected')`
    ),
    check(
      "items_difficulty_check",
      sql`${t.difficulty} IN ('beginner', 'intermediate')`
    ),
    check(
      "items_pool_kind_check",
      sql`${t.poolKind} IN ('practice', 'challenge', 'recovery')`
    ),
    foreignKey({
      columns: [t.versionId, t.topicId],
      foreignColumns: [topics.versionId, topics.id],
      name: "items_version_topic_fk",
    }).onDelete("restrict"),
  ]
);

export const nodeItems = pgTable(
  "node_items",
  {
    versionId: uuid("version_id").notNull(),
    nodeId: uuid("node_id").notNull(),
    itemId: uuid("item_id").notNull(),
    sortOrder: integer("sort_order").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.nodeId, t.itemId], name: "node_items_pk" }),
    check("node_items_sort_order_check", sql`${t.sortOrder} >= 0`),
    foreignKey({
      columns: [t.versionId, t.nodeId],
      foreignColumns: [nodes.versionId, nodes.id],
      name: "node_items_version_node_fk",
    }).onDelete("cascade"),
    foreignKey({
      columns: [t.versionId, t.itemId],
      foreignColumns: [items.versionId, items.id],
      name: "node_items_version_item_fk",
    }).onDelete("restrict"),
  ]
);

export const issueReports = pgTable(
  "issue_reports",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    reporterId: uuid("reporter_id").references(() => users.id, { onDelete: "set null" }),
    versionId: uuid("version_id")
      .notNull()
      .references(() => adventureVersions.id, { onDelete: "cascade" }),
    itemId: uuid("item_id"),
    reasonCode: text("reason_code").notNull(),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    check(
      "issue_reports_note_len_check",
      sql`${t.note} IS NULL OR char_length(${t.note}) <= 1000`
    ),
    foreignKey({
      columns: [t.versionId, t.itemId],
      foreignColumns: [items.versionId, items.id],
      name: "issue_reports_version_item_fk",
    }).onDelete("cascade"),
    index("issue_reports_version_created_idx").on(t.versionId, t.createdAt),
  ]
);

// ============ EDUHUB CLASSROOMS, SESSIONS, EVIDENCE & REWARDS (0008) ============

export const classrooms = pgTable(
  "classrooms",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description"),
    chatEnabled: boolean("chat_enabled").notNull().default(true),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("classrooms_owner_archived_idx").on(t.ownerId, t.archivedAt)]
);

export const classInvites = pgTable(
  "class_invites",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    classroomId: uuid("classroom_id")
      .notNull()
      .references(() => classrooms.id, { onDelete: "cascade" }),
    codeDigest: text("code_digest").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    unique("class_invites_code_digest_uq").on(t.codeDigest),
    uniqueIndex("class_invites_one_active_uq")
      .on(t.classroomId)
      .where(sql`${t.revokedAt} IS NULL`),
  ]
);

export const classMemberships = pgTable(
  "class_memberships",
  {
    classroomId: uuid("classroom_id")
      .notNull()
      .references(() => classrooms.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role").notNull(),
    joinedAt: timestamp("joined_at", { withTimezone: true }).defaultNow().notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    chatMutedAt: timestamp("chat_muted_at", { withTimezone: true }),
    chatReadAt: timestamp("chat_read_at", { withTimezone: true }),
  },
  (t) => [
    primaryKey({ columns: [t.classroomId, t.userId], name: "class_memberships_pk" }),
    check("class_memberships_role_check", sql`${t.role} IN ('owner', 'student')`),
    index("class_memberships_user_revoked_idx").on(t.userId, t.revokedAt),
  ]
);

export const classPublications = pgTable(
  "class_publications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    classroomId: uuid("classroom_id")
      .notNull()
      .references(() => classrooms.id, { onDelete: "cascade" }),
    versionId: uuid("version_id")
      .notNull()
      .references(() => adventureVersions.id, { onDelete: "restrict" }),
    publishedBy: uuid("published_by").references(() => users.id, { onDelete: "set null" }),
    publishedAt: timestamp("published_at", { withTimezone: true }).defaultNow().notNull(),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
  },
  (t) => [
    unique("class_publications_ver_id_uq").on(t.versionId, t.id),
    uniqueIndex("class_publications_active_uq")
      .on(t.classroomId, t.versionId)
      .where(sql`${t.archivedAt} IS NULL`),
    index("class_publications_cls_arch_idx").on(t.classroomId, t.archivedAt),
  ]
);

export const learningContexts = pgTable(
  "learning_contexts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    learnerId: uuid("learner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    versionId: uuid("version_id")
      .notNull()
      .references(() => adventureVersions.id, { onDelete: "restrict" }),
    publicationId: uuid("publication_id"),
    mode: text("mode").notNull(),
    startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (t) => [
    check(
      "learning_contexts_mode_check",
      sql`(${t.mode} = 'personal' AND ${t.publicationId} IS NULL) OR (${t.mode} = 'classroom' AND ${t.publicationId} IS NOT NULL)`
    ),
    foreignKey({
      columns: [t.versionId, t.publicationId],
      foreignColumns: [classPublications.versionId, classPublications.id],
      name: "learning_contexts_ver_pub_fk",
    }).onDelete("restrict"),
    uniqueIndex("learning_contexts_personal_uq")
      .on(t.learnerId, t.versionId)
      .where(sql`${t.publicationId} IS NULL`),
    uniqueIndex("learning_contexts_classroom_uq")
      .on(t.learnerId, t.publicationId)
      .where(sql`${t.publicationId} IS NOT NULL`),
    index("learning_contexts_learner_ver_idx").on(t.learnerId, t.versionId),
    index("learning_contexts_pub_done_idx").on(t.publicationId, t.completedAt),
  ]
);

export const recoveryMissions = pgTable(
  "recovery_missions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    contextId: uuid("context_id")
      .notNull()
      .references(() => learningContexts.id, { onDelete: "cascade" }),
    topicId: uuid("topic_id")
      .notNull()
      .references(() => topics.id, { onDelete: "cascade" }),
    itemId: uuid("item_id").references(() => items.id, { onDelete: "set null" }),
    reasonCode: text("reason_code").notNull(),
    state: text("state").notNull().default("recommended"),
    cycleNo: integer("cycle_no").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    check(
      "recovery_missions_reason_check",
      sql`${t.reasonCode} IN ('below_threshold', 'incorrect_response', 'prerequisite_gap')`
    ),
    check(
      "recovery_missions_state_check",
      sql`${t.state} IN ('recommended', 'started', 'completed', 'dismissed')`
    ),
    check("recovery_missions_cycle_check", sql`${t.cycleNo} >= 1`),
    index("recovery_missions_ctx_state_idx").on(t.contextId, t.state),
  ]
);

export const activitySessions = pgTable(
  "activity_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    contextId: uuid("context_id")
      .notNull()
      .references(() => learningContexts.id, { onDelete: "cascade" }),
    nodeId: uuid("node_id").references(() => nodes.id, { onDelete: "restrict" }),
    recoveryId: uuid("recovery_id").references(() => recoveryMissions.id, {
      onDelete: "set null",
    }),
    state: text("state").notNull().default("open"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    answerPayload: jsonb("answer_payload"),
    scoreNum: integer("score_num"),
    scoreDen: integer("score_den"),
    requestKey: text("request_key").notNull(),
    legacyExamId: uuid("legacy_exam_id").references(() => exams.id, {
      onDelete: "set null",
    }),
  },
  (t) => [
    check("activity_sessions_state_check", sql`${t.state} IN ('open', 'finalized')`),
    check(
      "activity_sessions_target_xor_check",
      sql`((${t.nodeId} IS NOT NULL)::int + (${t.recoveryId} IS NOT NULL)::int) = 1`
    ),
    check(
      "activity_sessions_score_check",
      sql`(${t.scoreNum} IS NULL AND ${t.scoreDen} IS NULL) OR (${t.scoreNum} >= 0 AND ${t.scoreDen} >= 0 AND ${t.scoreNum} <= ${t.scoreDen})`
    ),
    uniqueIndex("activity_sessions_ctx_req_uq").on(t.contextId, t.requestKey),
    uniqueIndex("activity_sessions_legacy_exam_uq")
      .on(t.legacyExamId)
      .where(sql`${t.legacyExamId} IS NOT NULL`),
    index("activity_sessions_ctx_created_idx").on(t.contextId, t.createdAt),
  ]
);

export const activityItemResults = pgTable(
  "activity_item_results",
  {
    sessionId: uuid("session_id")
      .notNull()
      .references(() => activitySessions.id, { onDelete: "cascade" }),
    itemId: uuid("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "restrict" }),
    submittedAnswer: jsonb("submitted_answer").notNull(),
    scoreFraction: real("score_fraction").notNull(),
    submittedAt: timestamp("submitted_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.sessionId, t.itemId], name: "activity_item_results_pk" }),
    check(
      "activity_item_results_frac_check",
      sql`${t.scoreFraction} >= 0 AND ${t.scoreFraction} <= 1`
    ),
    index("activity_item_results_item_sub_idx").on(t.itemId, t.submittedAt),
  ]
);

export const nodeProgress = pgTable(
  "node_progress",
  {
    contextId: uuid("context_id")
      .notNull()
      .references(() => learningContexts.id, { onDelete: "cascade" }),
    nodeId: uuid("node_id")
      .notNull()
      .references(() => nodes.id, { onDelete: "restrict" }),
    firstCompletedAt: timestamp("first_completed_at", { withTimezone: true }),
    lastAttemptAt: timestamp("last_attempt_at", { withTimezone: true }).defaultNow().notNull(),
    attemptCount: integer("attempt_count").notNull().default(0),
  },
  (t) => [
    primaryKey({ columns: [t.contextId, t.nodeId], name: "node_progress_pk" }),
    check("node_progress_attempts_check", sql`${t.attemptCount} >= 0`),
  ]
);

export const topicEvidence = pgTable(
  "topic_evidence",
  {
    contextId: uuid("context_id")
      .notNull()
      .references(() => learningContexts.id, { onDelete: "cascade" }),
    topicId: uuid("topic_id")
      .notNull()
      .references(() => topics.id, { onDelete: "restrict" }),
    observedCount: integer("observed_count").notNull().default(0),
    correctEquiv: real("correct_equiv").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.contextId, t.topicId], name: "topic_evidence_pk" }),
    check("topic_evidence_observed_check", sql`${t.observedCount} >= 0`),
    check("topic_evidence_correct_check", sql`${t.correctEquiv} >= 0`),
  ]
);

export const xpLedger = pgTable(
  "xp_ledger",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    contextId: uuid("context_id").references(() => learningContexts.id, {
      onDelete: "set null",
    }),
    eventKey: text("event_key").notNull(),
    amount: integer("amount").notNull(),
    localDay: date("local_day").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    unique("xp_ledger_user_event_uq").on(t.userId, t.eventKey),
    check("xp_ledger_amount_check", sql`${t.amount} >= 0`),
    index("xp_ledger_user_day_idx").on(t.userId, t.localDay),
  ]
);

export const learningDays = pgTable(
  "learning_days",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    localDate: date("local_date").notNull(),
    firstEventAt: timestamp("first_event_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.localDate], name: "learning_days_pk" })]
);

// ============ EDUHUB LEARNER PROFILES (0010) ============

// Kelas belajar pilihan murid dan pilihan tampil di papan peringkat (lihat docs/06).
export const learnerProfiles = pgTable(
  "learner_profiles",
  {
    userId: uuid("user_id")
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    educationLevel: text("education_level"),
    grade: integer("grade"),
    leaderboardVisible: boolean("leaderboard_visible").notNull().default(true),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    check(
      "learner_profiles_grade_check",
      sql`(${t.educationLevel} IS NULL AND ${t.grade} IS NULL)
        OR (${t.educationLevel} = 'SD' AND ${t.grade} BETWEEN 1 AND 6)
        OR (${t.educationLevel} = 'SMP' AND ${t.grade} BETWEEN 7 AND 9)
        OR (${t.educationLevel} = 'SMA' AND ${t.grade} BETWEEN 10 AND 12)`
    ),
    index("learner_profiles_grade_idx").on(t.grade),
  ]
);

// ============ TRAFIK PENGUNJUNG (0011) ============

/** Jumlah buka halaman per hari, sudah dijumlahkan. Tidak menyimpan siapa yang membuka. */
export const trafficDaily = pgTable(
  "traffic_daily",
  {
    localDay: date("local_day", { mode: "string" }).notNull(),
    page: text("page").notNull(),
    source: text("source").notNull(),
    device: text("device").notNull(),
    views: integer("views").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.localDay, t.page, t.source, t.device], name: "traffic_daily_pk" })]
);

/** Pengunjung unik per hari. Sidiknya berganti tiap hari dan tidak bisa dibalik jadi IP. */
export const trafficVisitors = pgTable(
  "traffic_visitors",
  {
    localDay: date("local_day", { mode: "string" }).notNull(),
    visitorHash: text("visitor_hash").notNull(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.localDay, t.visitorHash], name: "traffic_visitors_pk" }),
    index("traffic_visitors_last_seen_idx").on(t.lastSeenAt),
  ]
);

// ============ GRUP CHAT KELAS (0012) ============

export const classMessages = pgTable(
  "class_messages",
  {
    // ID dibuat klien supaya kirim ulang tidak menggandakan pesan.
    id: uuid("id").primaryKey(),
    classroomId: uuid("classroom_id")
      .notNull()
      .references(() => classrooms.id, { onDelete: "cascade" }),
    senderId: uuid("sender_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    check("class_messages_body_len_check", sql`char_length(${t.body}) <= 500`),
    index("class_messages_room_created_idx").on(t.classroomId, t.createdAt),
  ]
);

export const classMessageReports = pgTable(
  "class_message_reports",
  {
    messageId: uuid("message_id")
      .notNull()
      .references(() => classMessages.id, { onDelete: "cascade" }),
    reporterId: uuid("reporter_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    reasonCode: text("reason_code").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  },
  (t) => [
    primaryKey({ columns: [t.messageId, t.reporterId], name: "class_message_reports_pk" }),
    check("class_message_reports_reason_check", sql`${t.reasonCode} IN ('rude', 'unsafe', 'spam')`),
    index("class_message_reports_open_idx").on(t.createdAt).where(sql`${t.resolvedAt} IS NULL`),
  ]
);
