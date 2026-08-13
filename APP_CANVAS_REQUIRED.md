# Spatial Learning App Canvas Required Specification

The left side of the product is not a static dashboard. It is a spatial learning canvas.

## Required layout philosophy

- Right side: Tutor Chat, like an AI teacher.
- Left side: Spatial Learning App Canvas, like a Figma-style free canvas plus iOS/Android-style App windows.
- Chat content is process; Canvas Apps are learning artifacts/tools.
- Chat can summarize into Notes App, but raw chat must not be dumped onto canvas.

## Required canvas features

- free pan;
- zoom;
- App drag;
- App resize;
- App grouping/frames;
- App relationship connectors;
- App Dock;
- App search;
- minimap;
- auto organize;
- save/restore layout;
- focus mode;
- split mode;
- fullscreen mode;
- app state persistence;
- AppLink Flight from chat link to App.

## Required App states

- `icon`
- `card`
- `window`
- `fullscreen`
- `split_left`
- `split_right`
- `minimized`
- `focused`

## Required App types

Native required:

- `profile.dashboard`
- `learning.path`
- `knowledge.graph`
- `mindmap.concept`
- `quiz.practice`
- `physics.work_energy_demo`
- `math.gradient_descent_demo`
- `code.lab`
- `notes.session`
- `dashboard.learning`
- `ppt.preview`
- `image.explanation`
- `video.script`
- `resource.center`

Secondary:

- `custom.html`

## Required AppLink Flight behavior

When a user clicks an AppLink inside Tutor Chat:

1. AppLink chip visually activates.
2. A bridge/flight animation connects chat to canvas.
3. Canvas camera pans/zooms to the target App.
4. If target App is icon/card/minimized, it opens to window/focus mode.
5. Target App receives highlight/focus ring.
6. Tutor Chat receives/prints an opened/focused feedback state.
7. AppLink click event is persisted and traceable.

## Required App event feedback loop

App interactions must be able to drive Tutor Chat and memory:

- WorkEnergy parameter change -> Tutor can explain current values -> app_interaction memory.
- Quiz submit -> Evaluator Agent -> mastery/misconception memory -> Dashboard update.
- Learning path node click -> App focus/generate resource -> trace event.
- Notes summarize -> notes resource + Notes App + session_summary memory.
- Layout/group change -> spatial_layout memory.

## Required frontend tests

Playwright must verify:

- Tutor Chat is on right and canvas is on left.
- AppLink click causes real AppLink Flight classes/states and opens target App.
- App can be dragged and new position persists after reload.
- Canvas pan/zoom changes viewport state.
- App search focuses target App.
- Minimap indicates visible Apps and clicking/interaction changes viewport.
- Auto organize changes layout and can be undone/reset.
- Split mode shows two Apps side-by-side.
- WorkEnergy sliders update formula outputs.
- Quiz submit updates score/explanation and sends backend event.
- Dashboard displays memory evidence after quiz.
- Notes App is created from chat summary.

## React Flow rule

React Flow may only be used inside `knowledge.graph` or `learning.path.graph` Apps. It must not be the main V2 canvas foundation.
