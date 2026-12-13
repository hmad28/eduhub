# 05 — Design system & visual direction

## Creative direction: playful explorer, not school admin

Inspiration: Duolingo's short playful learning sessions, exploration games' world progression, and clean content organization. Do not clone Duolingo layouts, mascot, brand colors, illustrations or copy. Build an original EduHub identity: rounded tactile controls, small celebratory moments, warm copy, clean readable typography. Fun for teens without infantilizing older students. Teacher Studio is calm and efficient, sharing the brand but not game mechanics.

### Original mascot brief

Working character **Pip** (provisional): a small floating explorer drone, rounded lavender capsule body, expressive simple eyes, teal scarf-like accent, tiny star antenna. Flat vector shapes with subtle depth; no association with existing character IP. Provide states: idle/wave, thinking, encouragement, celebrate, resting. Decorative character is optional to comprehension, no guilt/shaming. Prefer an original SVG set with a consistent silhouette and reusable expressions; export as assets, not generated every session. Mascot name/art not finalized by owner.

### World visual system

One reusable illustrated map template with theme tokens: Cyber City (indigo/teal, circuits, terminal tiles), Chemistry Lab (violet/coral, molecules, flasks), Math Kingdom (blue/amber, geometry), Bio Wilderness (green/sky, leaves). Ship one polished world for P0; theme mapping optional. World visuals are illustrative, not necessary to understand academic content. Do not create 3D levels or canvas gameplay. Mobile path uses 2–3 horizontal positions with safe labels; desktop center path with side progress panel. Use SVG decorative path and real HTML buttons for nodes.

## Design tokens (proposed; contrast audit required)

| Token | Light | Dark (P1 unless already supported) | Usage |
|---|---|---|---|
| background | #F7F7FF | #151527 | main canvas |
| surface | #FFFFFF | #222238 | card/player |
| text | #24243A | #F3F2FF | main text |
| muted | #5A5D75 | #B8B9D0 | secondary text |
| primary | #6346D9 | #A99AFF | primary interactive accent |
| primary-pressed/shadow | #4830A9 | #7763D6 | tactile button depth |
| primary-soft | #EEE9FF | #332B55 | selected/illustration |
| success | #167A4B | #71DDA3 | correct/completed |
| success-soft | #E5F8EB | #1A4230 | feedback background |
| warning | #8B530C | #FFD080 | needs review |
| warning-soft | #FFF1D8 | #49361F | review background |
| danger | #B52E47 | #FF92A3 | error |
| danger-soft | #FFE8EC | #4B2533 | incorrect feedback |
| border | #DADBEA | #41415C | cards/inputs |
| reward accent | #F8B83E | #F8B83E | stars/icon; dark text on gold |

Use semantic CSS variables, compatible with Tailwind 4. Colors proposed, not measured for every pairing; verify WCAG AA 4.5:1 normal text, 3:1 large and meaningful controls. Avoid white text on pale lavender/yellow. Dark mode optional; if shipped, audit both themes.

Typography: Plus Jakarta Sans (display/heading), Inter or system sans (body); use next/font or approved self-hosted assets according to license/build environment. Rounded character but no cartoon body font. 12/14/16/18/22/28/36/48px type scale; line-height 1.4–1.6 body, 1.15–1.3 headings. Mobile body 16px; quiz choices 16–18px. Avoid tiny source text.

Spacing: 4px base; 4,8,12,16,20,24,32,40,48,64,80. Radius: 10 inputs, 14 buttons, 18 cards, 24 hero/map panels, pill for small status. Border 1–2px. Tactile primary button shadow 0 4px 0 pressed color; active translateY(2px) with reduced shadow. Shadows subtle elsewhere. Grid: mobile 4 columns concept, tablet 8, desktop 12; max content 1200px, focused player 680px. Breakpoints use existing project conventions; verify at 360, 390, 768, 1024, 1440.

## Component inventory and behavior

| Component | Variants / behavior |
|---|---|
| AdventureButton | primary/secondary/ghost/destructive, disabled/loading, focus, icon+label; tactile style only where useful |
| WorldCard | theme art, title, topic count, source label, progress, continue; no nested conflicting buttons |
| JourneyNode | lesson/practice/challenge/recovery; available/current/completed/review; icon+label+state accessible |
| JourneyMap | SVG path background + HTML buttons; ordered list alternative; responsive labels |
| ProgressBar | determinate completed/total with aria values; indeterminate only when unknown |
| RewardPill | XP/streak/stars; decorative icon + text; XP never academic score |
| PlayerShell | top progress, content, pinned action footer, safe-area padding; keyboard first |
| AnswerOption | idle/selected/correct/incorrect/disabled; 44px+ target; clear feedback; no key exposure before check |
| MatchingBoard | tap-to-pair and keyboard controls, undo pair; no mandatory drag/drop |
| FeedbackPanel | friendly text, explanation, source if available, continue; aria-live polite; no shake-only feedback |
| CompletionPanel | XP awarded, summary, recovery CTA; optional confetti; accessible close |
| Mascot | idle/thinking/happy/encourage; decorative or descriptive depending on context |
| GenerationStatus | factual queued/running/validating/ready/failed, retry, leave and return |
| DraftEditor | source preview, item editor, answer/explanation validation, review/approval |
| TeacherClassCard | join code, assignment count, progress denominator; clean not gamified |
| Empty/Error/Offline | reason, actionable next step; no fake placeholder statistics |

### Motion and sound

150–220ms button/hover/focus transitions, 250–350ms card/route transition, one brief 500–900ms celebration on first completion. Avoid continuous movement or large parallax. Respect `prefers-reduced-motion` and settings; remove confetti and translate effects when reduced. Sound off by default, opt-in; no autoplay audio. Confetti is decorative and must not delay navigation. Avoid reward loops that punish missed days.

### Page layout recipes

- Landing: expressive hero, large headline, original map illustration, single prominent CTA; secondary teacher entry; product demo screenshots from real implementation only. Explain AI review and supported sources plainly.
- Student home: top progress and continue card; worlds grid; quick practice; small daily streak, not dominant. Prefer whitespace and purposeful illustration.
- Map: top chapter progress; visual route centered, controls in DOM; on mobile one scrolling column, stable bottom CTA without obstructing last node.
- Player: one clear question, options stacked/grid depending length; footer Check then Continue; feedback below options; no unnecessary sidebar.
- Teacher: 2-column review on desktop, tabbed source/content on mobile, primary publish only when valid; class dashboard simple cards + small table with real denominators.

## Design acceptance checklist

Original mascot/icon illustrations; no copycat assets; mobile no clipped text or horizontal scroll; focus clear; keyboard matching works; screen reader announces feedback; correct/incorrect distinguished with icon and text; AA contrast; dark mode only if complete; reduced motion functional; loading and failed states designed; teacher and student screenshots reviewed. Record any missing assets as explicit backlog rather than pretending they exist.
