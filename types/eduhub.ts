// types/eduhub.ts
// Kontrak TypeScript bersama antara Hammad (Leader), Ziyad (Backend/AI), dan Dzaki (Frontend/UI).
// Perubahan kontrak di file ini disepakati bersama sebelum diimplementasikan lintas area.

export type ApiErrorCode =
  | "INVALID_INPUT"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "PAYLOAD_TOO_LARGE"
  | "UNPROCESSABLE_CONTENT"
  | "RATE_LIMITED"
  | "PROVIDER_UNAVAILABLE"
  | "INTERNAL_ERROR";

export interface ApiSuccess<T> {
  data: T;
}

export interface ApiErrorBody {
  code: ApiErrorCode;
  message: string;
  requestId: string;
  fieldErrors?: Record<string, string[]>;
}

export interface ApiErrorResponse {
  error: ApiErrorBody;
}

export type ApiResponse<T> = ApiSuccess<T> | ApiErrorResponse;

// ============ SUMBER & MATERI (Z1 / D3) ============

export type SourceKind = "material" | "topic";

export interface MaterialSegment {
  id: string;
  label: string;
  text: string;
  charStart: number;
  charEnd: number;
}

export interface ExtractedMaterialResult {
  text: string;
  segments: MaterialSegment[];
  totalChars: number;
  usedChars: number;
  truncated: boolean;
}

export interface MaterialListItem {
  id: string;
  fileName: string;
  charCount: number;
  createdAt: string;
  hasRawFile?: boolean;
  /** Sudah pernah dijadikan petualangan. */
  hasAdventure: boolean;
}

export interface StoredFileSummary {
  key: string;
  size: number;
  mimeType: string;
}

// ============ PREFERENSI & HADIAH PENGGUNA (Z2 / D2) ============

export type SupportedLocale = "id" | "en";

export type UserCapability = "teacher" | "superadmin";

export interface UserPreferencesDTO {
  locale: SupportedLocale;
  timezone: string;
  reducedMotion: boolean;
  soundEnabled: boolean;
}

export interface RewardEntryDTO {
  id: string;
  eventKey: string;
  amount: number;
  localDay: string;
  createdAt: string;
}

export interface RewardsSummaryDTO {
  totalXp: number;
  currentStreakDays: number;
  longestStreakDays: number;
  activeToday: boolean;
  timezone: string;
  recentEntries: RewardEntryDTO[];
}

// ============ PETUALANGAN & GENERATE JOB (Z3 / D3) ============

// Palet warna aksen peta petualangan universal ala Duolingo (ramah semua mapel SD/SMP/SMA, tidak menjerumus ke tema IT/cyber).
export type AdventureThemeId =
  | "indigo"
  | "emerald"
  | "amber"
  | "sky"
  | "rose";

export type EducationLevel = "SD" | "SMP" | "SMA" | "UMUM";

export type DifficultyLevel = "beginner" | "intermediate";

export type AdventureVersionState =
  | "DRAFT"
  | "READY"
  | "ACTIVE"
  | "PUBLISHED"
  | "ARCHIVED";

export type GenerationJobState =
  | "queued"
  | "running"
  | "validating"
  | "ready"
  | "failed"
  | "cancelled";

export type GenerationJobStage =
  | "prepare"
  | "outline"
  | "content"
  | "verify"
  | "persist";

export interface GenerationJobStatusDTO {
  jobId: string;
  state: GenerationJobState;
  stage: GenerationJobStage;
  attempts: number;
  resultAdventureId: string | null;
  resultVersionId: string | null;
  errorCode: string | null;
  errorMessage: string | null;
  /** Pos yang judulnya sudah jadi. Kosong sampai tahap menyusun pos selesai. */
  topics: { title: string; written: boolean }[];
  topicCount: number;
  updatedAt: string;
}

export type GenerateAdventureSource =
  | { kind: "material"; materialId: string }
  | { kind: "topic"; topic: string };

export interface GenerateAdventureRequestDTO {
  source: GenerateAdventureSource;
  title?: string;
  educationLevel: EducationLevel;
  grade?: number | null;
  language: SupportedLocale;
  difficulty: DifficultyLevel;
  theme: AdventureThemeId;
  // Panjang perjalanan pilihan murid; bawaan 4 topik.
  topicCount?: 3 | 4 | 5;
  requestId: string;
}

export interface GenerateAdventureAcceptedDTO {
  jobId: string;
  state: GenerationJobState;
  stage: GenerationJobStage;
  sourceTruncated: boolean;
  sourceTotalChars: number;
  sourceUsedChars: number;
}

export type ItemVerificationStatus =
  | "pending"
  | "verified"
  | "flagged"
  | "rejected";

export type ItemPoolKind = "practice" | "challenge" | "recovery";

export interface DraftTopicDTO {
  id: string;
  key: string;
  title: string;
  objective: string;
  prerequisiteKeys: string[];
  sourceRefs: string[];
  sortOrder: number;
}

export interface DraftNodeDTO {
  id: string;
  topicId: string | null;
  kind: NodeKind;
  title: string;
  sortOrder: number;
  lessonBlocks: LessonBlockDTO[];
  required: boolean;
  itemIds: string[];
}

interface DraftItemBaseDTO {
  id: string;
  topicId: string;
  prompt: string;
  explanation: string;
  sourceRefs: string[];
  verificationStatus: ItemVerificationStatus;
  difficulty: DifficultyLevel;
  poolKind: ItemPoolKind;
}

// Khusus pemilik draft / editor guru (GET/PATCH /api/adventures/:id/draft); dilarang dikirim ke siswa publik.
export type DraftItemDTO =
  | (DraftItemBaseDTO & {
      kind: "mcq";
      options: { id: string; text: string }[];
      correctOptionId: string;
    })
  | (DraftItemBaseDTO & {
      kind: "true_false";
      correct: boolean;
    })
  | (DraftItemBaseDTO & {
      kind: "matching";
      left: { id: string; text: string }[];
      right: { id: string; text: string }[];
      pairs: { leftId: string; rightId: string }[];
    });

export interface AdventureDraftDTO {
  adventureId: string;
  versionId: string;
  versionNo: number;
  revisionNo: number;
  state: AdventureVersionState;
  title: string;
  language: SupportedLocale;
  educationLevel: EducationLevel;
  grade: number | null;
  theme: AdventureThemeId;
  sourceKind: SourceKind;
  sourceTitle: string;
  sourceTruncated: boolean;
  sourceTotalChars: number;
  sourceUsedChars: number;
  sourceSegments: MaterialSegment[];
  aiGenerated: boolean;
  reviewedAt: string | null;
  reviewedRevision: number | null;
  topics: DraftTopicDTO[];
  nodes: DraftNodeDTO[];
  items: DraftItemDTO[];
  invalidItemCount: number;
}

export interface PatchAdventureDraftRequestDTO {
  versionId: string;
  expectedRevision: number;
  title?: string;
  theme?: AdventureThemeId;
  topics?: Array<{
    id: string;
    title: string;
    objective: string;
  }>;
  items?: Array<
    | {
        id: string;
        kind: "mcq";
        prompt: string;
        options: { id: string; text: string }[];
        correctOptionId: string;
        explanation: string;
      }
    | {
        id: string;
        kind: "true_false";
        prompt: string;
        correct: boolean;
        explanation: string;
      }
    | {
        id: string;
        kind: "matching";
        prompt: string;
        left: { id: string; text: string }[];
        right: { id: string; text: string }[];
        pairs: { leftId: string; rightId: string }[];
        explanation: string;
      }
  >;
}

export interface ActivateAdventureRequestDTO {
  versionId: string;
  expectedRevision: number;
  requestId: string;
}

export interface ActivateAdventureResponseDTO {
  contextId: string;
  adventureId: string;
  versionId: string;
}

export interface ChatRetentionSummaryDTO {
  retentionDays: number;
  cutoffIso: string;
  scanned: number;
  deleted: number;
  retainedOpenReports: number;
}

export interface JobRunnerBatchSummaryDTO {
  claimed: number;
  advanced: number;
  completed: number;
  failed: number;
  cancelled: number;
  skipped: number;
  chatRetention?: ChatRetentionSummaryDTO | null;
  expiredGuestsDeleted?: number | null;
  generationPaused?: boolean;
}

// ============ NODE, AKTIVITAS & ADAPTASI (Z3 / Z4 / D3 / D4) ============

export type NodeKind = "LESSON" | "PRACTICE" | "CHALLENGE" | "RECOVERY";

export type NodeVisualState =
  | "available"
  | "recommended"
  | "completed"
  | "review_suggested";

export type ItemKind = "mcq" | "true_false" | "matching";

export type TopicEvidenceStatus =
  | "not_assessed"
  | "early_evidence"
  | "review_recommended"
  | "developing"
  | "doing_well";

export type RecoveryReasonCode =
  | "below_threshold"
  | "incorrect_response"
  | "prerequisite_gap";

export interface LessonBlockDTO {
  kind: "paragraph" | "example" | "callout";
  text: string;
  sourceRefs: string[];
}

// Proyeksi publik ketat: tidak pernah memuat jawaban benar atau pembahasan sebelum submit.
export type PublicActivityItem =
  | {
      id: string;
      topicId: string;
      kind: "mcq";
      prompt: string;
      options: { id: string; text: string }[];
    }
  | {
      id: string;
      topicId: string;
      kind: "true_false";
      prompt: string;
    }
  | {
      id: string;
      topicId: string;
      kind: "matching";
      prompt: string;
      left: { id: string; text: string }[];
      right: { id: string; text: string }[];
    };

export interface ActivityFeedbackItem {
  itemId: string;
  correct: boolean;
  scoreFraction: number;
  explanation: string;
  sourceRefs: string[];
  correctAnswerDisplay: string;
}

export interface TopicObservationDTO {
  topicId: string;
  topicKey: string;
  title: string;
  observedCount: number;
  correctEquivalent: number;
  status: TopicEvidenceStatus;
}

export interface RecoveryRecommendationDTO {
  topicId: string;
  topicTitle: string;
  reasonCode: RecoveryReasonCode;
  explanation: string;
  hasAvailableReserve: boolean;
}

export interface LearningContextSummaryDTO {
  contextId: string;
  adventureId: string;
  versionId: string;
  title: string;
  /** Topik atau nama file asalnya, dipakai untuk mencocokkan petualangan dengan bab. */
  sourceTitle: string | null;
  theme: AdventureThemeId;
  mode: "personal" | "classroom";
  classroomName: string | null;
  completedNodes: number;
  totalRequiredNodes: number;
  needsReviewCount: number;
  completedAt: string | null;
}

// Proyeksi Peta Dunia publik untuk siswa: bebas kunci jawaban & bebas pembahasan soal.
export interface JourneyMapNodeDTO {
  nodeId: string;
  topicId: string | null;
  topicKey: string | null;
  kind: NodeKind;
  title: string;
  sortOrder: number;
  required: boolean;
  visualState: NodeVisualState;
  attemptCount: number;
  completedAt: string | null;
  itemCount: number;
  lessonBlockCount: number;
}

export interface JourneyMapDTO {
  contextId: string;
  adventureId: string;
  versionId: string;
  title: string;
  theme: AdventureThemeId;
  mode: "personal" | "classroom";
  classroomName: string | null;
  aiGenerated: boolean;
  reviewedByTeacher: boolean;
  completedNodes: number;
  totalRequiredNodes: number;
  completedAt: string | null;
  topics: TopicObservationDTO[];
  nodes: JourneyMapNodeDTO[];
  recommendedNodeId: string | null;
  recoveryRecommendations: RecoveryRecommendationDTO[];
}

// ============ KELAS & TEACHER STUDIO (Z5 / D5) ============

export interface ClassroomSummaryDTO {
  id: string;
  name: string;
  description: string | null;
  role: "owner" | "student";
  memberCount: number | null;
  publicationCount: number;
  unreadMessages: number;
  archivedAt: string | null;
}

export interface ClassProgressSummaryDTO {
  publicationId: string;
  adventureTitle: string;
  enrolledCount: number;
  startedCount: number;
  completedCount: number;
  topicAggregates: {
    topicId: string;
    title: string;
    attemptedStudents: number;
    observedResponses: number;
    correctEquivalent: number;
    reviewNeededStudents: number;
  }[];
}

export interface ClassroomPublicationDTO {
  publicationId: string;
  adventureId: string;
  versionId: string;
  title: string;
  theme: AdventureThemeId;
  publishedAt: string;
  archivedAt: string | null;
  // Khusus siswa: konteks belajarnya sendiri bila sudah mulai.
  contextId: string | null;
  completedNodes: number;
  totalRequiredNodes: number;
  completedAt: string | null;
}

export interface ClassroomDetailDTO extends ClassroomSummaryDTO {
  teacherName: string;
  hasActiveInvite: boolean;
  publications: ClassroomPublicationDTO[];
}

export interface ClassMemberProgressDTO {
  userId: string;
  name: string;
  started: boolean;
  completedNodes: number;
  totalRequiredNodes: number;
  weakestTopic: string | null;
}

export interface ClassProgressDTO extends ClassProgressSummaryDTO {
  totalRequiredNodes: number;
  members: ClassMemberProgressDTO[];
}

export interface TeacherAdventureDTO {
  adventureId: string;
  versionId: string;
  title: string;
  theme: AdventureThemeId;
  state: AdventureVersionState;
  revisionNo: number;
  reviewedRevision: number | null;
  topicCount: number;
  updatedAt: string;
}

// ============ SESI AKTIVITAS (Z4 / D4) ============

export type SubmittedAnswerDTO =
  | { itemId: string; optionId: string }
  | { itemId: string; value: boolean }
  | { itemId: string; pairs: { leftId: string; rightId: string }[] };

export interface ActivityResultDTO {
  scoreNum: number;
  scoreDen: number;
  xpAwarded: number;
  adventureCompleted: boolean;
  feedback: ActivityFeedbackItem[];
  recommendation: RecoveryRecommendationDTO | null;
}

export interface ActivitySessionDTO {
  sessionId: string;
  contextId: string;
  adventureTitle: string;
  theme: AdventureThemeId;
  kind: NodeKind;
  title: string;
  state: "open" | "finalized";
  // Latihan memberi umpan balik per soal; tantangan akhir baru sesudah dikumpulkan.
  instantFeedback: boolean;
  lessonBlocks: LessonBlockDTO[];
  items: PublicActivityItem[];
  checked: ActivityFeedbackItem[];
  result: ActivityResultDTO | null;
}

// ============ MODE COBA TANPA AKUN ============

export interface GuestSummaryDTO {
  adventures: number;
  exams: number;
  xp: number;
}

// ============ ENERGI UNTUK FITUR AI ============

export interface EnergyDTO {
  left: number;
  max: number;
  /** Sampai tengah malam WIB, saat energinya penuh lagi. */
  minutesToFull: number;
}

// ============ PROFIL MURID & PAPAN PERINGKAT ============

export interface LearnerProfileDTO {
  educationLevel: Exclude<EducationLevel, "UMUM"> | null;
  grade: number | null;
  leaderboardVisible: boolean;
}

export type LeaderboardScope = "class" | "grade" | "all";

export interface LeaderboardRowDTO {
  rank: number;
  // Nama panggilan saja; tanpa ID, email, atau nama sekolah.
  nickname: string;
  avatar: number;
  grade: number | null;
  xp: number;
  isMe: boolean;
}

export interface LeaderboardDTO {
  scope: LeaderboardScope;
  label: string;
  weekStart: string;
  visible: boolean;
  top: LeaderboardRowDTO[];
  // Baris di sekitar murid bila ia di luar daftar teratas.
  around: LeaderboardRowDTO[];
  me: LeaderboardRowDTO | null;
  xpToNext: number | null;
}

// ============ SUPERADMIN: TRAFIK DAN PENGGUNA BARU ============

export type AdminRangeDays = 7 | 30 | 90;

export interface AdminDayDTO {
  /** YYYY-MM-DD menurut Asia/Jakarta. */
  day: string;
  visitors: number;
  views: number;
  signupsGoogle: number;
  signupsEmail: number;
  /** Murid yang menyelesaikan aktivitas belajar atau ujian hari itu. */
  activeStudents: number;
}

/** Jumlah pada rentang sebelumnya yang sama panjang. null berarti datanya belum cukup untuk dibandingkan. */
export interface AdminPreviousDTO {
  visitors: number | null;
  signups: number;
  activeStudents: number;
  exams: number;
}

export interface AdminGuestsDTO {
  /** Mulai mencoba tanpa akun, termasuk yang akhirnya menyimpan. */
  started: number;
  /** Progresnya dipindah ke akun. */
  saved: number;
}

export interface AdminCountDTO {
  label: string;
  count: number;
}

export interface AdminNewUserDTO {
  id: string;
  name: string;
  maskedEmail: string;
  method: "google" | "email";
  educationLevel: string | null;
  grade: number | null;
  createdAt: string;
}

export interface AdminPeopleDTO {
  teachers: number;
  classes: number;
  emptyClasses: number;
  students: number;
  studentsWithoutClass: number;
  studentsWithoutGrade: number;
  /** Menyelesaikan aktivitas belajar atau ujian. */
  activeToday: number;
  activeWeek: number;
  examsWeek: number;
}

export type ChatReportReason = "rude" | "unsafe" | "spam";

export interface AdminChatReportDTO {
  messageId: string;
  className: string;
  senderName: string;
  senderIsTeacher: boolean;
  body: string;
  reasons: ChatReportReason[];
  reportedAt: string;
}

export interface AdminOverviewDTO {
  generatedAt: string;
  onlineNow: number;
  totalUsers: number;
  /** Hari pertama kunjungan tercatat; null bila belum ada sama sekali. */
  trackedFrom: string | null;
  previous: AdminPreviousDTO;
  /** Murid unik dan ujian selesai sepanjang rentang. */
  activeStudents: number;
  exams: number;
  guests: AdminGuestsDTO;
  people: AdminPeopleDTO;
  levels: AdminCountDTO[];
  largestClasses: { id: string; name: string; teacherName: string; studentCount: number }[];
  chatReports: AdminChatReportDTO[];
  /** Urut dari hari paling lama; hari terakhir adalah hari ini. */
  days: AdminDayDTO[];
  pages: AdminCountDTO[];
  sources: AdminCountDTO[];
  devices: AdminCountDTO[];
  newestUsers: AdminNewUserDTO[];
}

// ============ GRUP CHAT KELAS ============

export interface ClassMessageDTO {
  id: string;
  senderName: string;
  avatar: number;
  isMe: boolean;
  fromTeacher: boolean;
  /** null bila pesannya sudah dihapus. */
  body: string | null;
  createdAt: string;
  reportedByMe: boolean;
  /** Hanya terisi untuk guru pemilik kelas, dan hanya untuk pesan murid. */
  moderation: { senderId: string; muted: boolean; openReports: number } | null;
}

export interface ClassChatDTO {
  classroomId: string;
  className: string;
  isTeacher: boolean;
  enabled: boolean;
  muted: boolean;
  /** Urut dari yang paling lama. */
  messages: ClassMessageDTO[];
  hasOlder: boolean;
}

// ============ RIWAYAT UJIANKU ============

export interface ExamHistoryItemDTO {
  resultId: string;
  subject: string;
  educationLevel: string;
  grade: number;
  score: number;
  passed: boolean;
  correct: number;
  questionCount: number;
  createdAt: string;
}

export interface ExamHistoryDTO {
  total: number;
  average: number;
  passed: number;
  passingScore: number;
  subjects: { subject: string; count: number; average: number }[];
  /** Konsep dari soal pilihan ganda yang salah pada ujian terbaru. */
  weakConcepts: { subject: string; concept: string; wrongCount: number }[];
  /** Terbaru dulu. */
  exams: ExamHistoryItemDTO[];
}
