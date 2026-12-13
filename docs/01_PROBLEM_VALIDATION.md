# 01 — Problem statement & validation

## Problems and hypotheses (not established facts)

| ID | Target / job to be done | Existing alternatives | Hypothesized gap | EduHub response |
|---|---|---|---|---|
| H1 | Student wants to start revising from teacher notes | PDF, videos, AI tutor, existing UjianKu | Material may be passive or overwhelming | Structured short missions generated from source |
| H2 | Student wants to know what to practice next | Scores, answer explanations, tutors | Score alone may not identify a useful next step | Topic-tagged evidence + comeback recommendation |
| H3 | Teacher wants to share an engaging activity quickly | LMS quizzes, manual game authoring, AI tools | Designing multiple activity types may take time | Generate one reviewable draft, publish once |
| H4 | Student without LMS wants access to practice | Public tools, self-study | Institutional signup is unnecessary friction | Independent mode |
| H5 | Teacher wants to see who needs help | Gradebook, manual observation | Consolidating topic patterns may be laborious | Passive class progress from shared activities |

No claim that most schools lack LMS, that students using AI are cheating, or that conventional exams fail to measure learning. Existing exams and teacher expertise remain valid. The main opportunity is voluntary learning experience and content preparation, not replacing supervised assessments.

## Primary personas

- Independent learner, e.g. grade XII: studies from own notes, phone or laptop, wants bite-sized practice before UAS; low tolerance for complicated onboarding.
- Classroom learner: follows teacher-shared material, wants clear next action and private feedback; may have low bandwidth or accessibility needs.
- Teacher: has existing PDFs/PPTs, limited prep time, needs control over shared content. Not expected to learn prompt engineering, drag-and-drop automation or game design.
- Facilitator/jury: wants a clear problem, live working prototype and evidence, not feature count.

## Research protocol

Recruit a small convenience sample, suggested 5–8 students and 2–4 teachers across available contexts; expand if practical. Obtain school/guardian permission where appropriate and do not collect real student IDs, grades or sensitive data for the competition demo. Use anonymized notes, voluntary participation and no recording without consent.

Interview teachers: describe your last preparation session; what files/tools did you use; what took time; how do you review AI-generated items; what would make you refuse another tool? Interview students: describe the last test preparation, what made you stop, how you knew what to review, and whether game mechanics help or distract. Avoid leading questions like 'would you like our AI gamified LMS?'.

### Comparative task test

Task A: prepare a five-question practice activity and short learning path from the same synthetic source using current workflow. Task B: do equivalent task in EduHub. Alternate order if possible, record time including corrections, quality issues, steps and completion. Compare individual learner sessions with same topic/difficulty; measure completion and immediate usability. A delayed fresh-question assessment, if feasible and consented, may provide preliminary retention evidence; a tiny pilot cannot establish causal learning impact.

| Metric | Definition | Initial target / hypothesis |
|---|---|---|
| Teacher prep time | Median minutes from source to approved playable class activity incl. correction | 30% lower than current method |
| Teacher review burden | Minutes spent correcting generated draft; number of errors | Report separately; no hidden labor |
| Time to first play | Start onboarding to first answered activity (pre-generated world) | < 2 min |
| Generation success | Valid playable drafts / attempts, fixture set | >= 90% in controlled pilot; not SLA |
| Learner completion | Completed assigned journey / started journeys | Observe, target >= 70% in pilot |
| Recovery relevance | Reviewer agrees recommended topic matches evidence | >= 80% on labeled test cases |
| Usability | Participants complete core tasks without assistance | >= 80% in small pilot |
| Accessibility | Keyboard path, contrast, reduced motion | No blocking issue in P0 flows |

Document raw counts, test setup, median/range, participant feedback, failures, limitations. Never fabricate metrics or represent sample data as real. Decision: if review time outweighs savings, simplify teacher tools; if students prefer straightforward practice, keep classic UjianKu path prominent. If generated content quality is insufficient, reduce activity types and use curated demo source while clearly labeling it.
