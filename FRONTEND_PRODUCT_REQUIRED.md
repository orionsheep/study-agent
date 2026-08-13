# Frontend Product Required Specification

## Required structure

```text
apps/web/
├── src/app/
├── src/features/tutor-chat/
├── src/features/app-canvas/
├── src/features/learning-apps/
├── src/features/applink-flight/
├── src/features/custom-html-app/
├── src/features/dashboard/
├── src/lib/api/
├── src/lib/events/
├── src/lib/state/
└── tests/
```

## Tutor Chat

Required:

- right-side panel;
- rich Markdown;
- formulas;
- resource cards;
- AppLink chips;
- streaming text;
- run trace indicator;
- “pin to notes” / “总结到笔记 App”;
- handles App events and explains them;
- no raw dump of all chat into canvas.

## Spatial App Canvas

Required:

- left-side canvas;
- free pan/zoom;
- drag/resize Apps;
- Dock;
- minimap;
- search;
- auto arrange;
- save/restore layout;
- relationship connectors;
- frames/groups;
- focus/split/fullscreen/minimized states.

## Native learning Apps

Implement every app listed in `APP_CANVAS_REQUIRED.md`.

At minimum these must be fully interactive:

- WorkEnergyDemoApp;
- GradientDescentDemoApp;
- QuizPracticeApp;
- LearningPathApp;
- NotesApp;
- LearningDashboardApp.

## AppLink Flight

Required implementation files:

```text
apps/web/src/features/applink-flight/AppLinkChip.tsx
apps/web/src/features/applink-flight/AppLinkFlightLayer.tsx
apps/web/src/features/applink-flight/useAppLinkFlight.ts
apps/web/src/features/app-canvas/focusApp.ts
```

Must visually animate from right chat AppLink to target left canvas App, then open/focus/highlight it.

## Product polish

- Chinese UI labels by default;
- no dead clickable controls;
- unimplemented features must be disabled with visible reason, not fake;
- no long white-screen generation: show progress/trace/stream;
- smooth animations with reduced motion fallback;
- responsive enough for desktop demo.
