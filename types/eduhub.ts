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
}

export interface StoredFileSummary {
  key: string;
  size: number;
  mimeType: string;
}

// ============ PREFERENSI & HADIAH PENGGUNA (Z2 / D2) ============

export type SupportedLocale = "id" | "en";

export type UserCapability = "teacher";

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

export interface JobRunnerBatchSummaryDTO {
  claimed: number;
  advanced: number;
  completed: number;
  failed: number;
  cancelled: number;
  skipped: number;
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
