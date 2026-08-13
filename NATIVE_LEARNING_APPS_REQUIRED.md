# Native Learning Apps Required Specification

Every native App must have:

- React component;
- typed payload schema;
- sample fixture;
- ability to persist state if interactive;
- App action buttons that call backend or Tutor Chat;
- tests.

## ProfileDashboardApp

Displays student profile dimensions and evidence.

## LearningPathApp

Displays stages, current stage, progress, prerequisite locks, recommended resources, and App links.

Clicking a stage/resource must focus or create corresponding App.

## KnowledgeGraphApp / MindmapApp

Shows course knowledge structure. React Flow may be used internally here only.

## WorkEnergyDemoApp

Interactive physics App:

- controls: mass, initial velocity, final velocity, force, displacement;
- outputs: work, initial kinetic energy, final kinetic energy, delta kinetic energy;
- visual: object/cart animation, energy bars, formula;
- event: parameter_change sent to backend;
- Tutor explain current state action.

## GradientDescentDemoApp

Interactive math/AI App:

- controls: learning rate, initial point, iterations;
- visual: loss curve and moving point;
- outputs: iteration table;
- shows too-large learning rate behavior;
- sends parameter events.

## QuizPracticeApp

- renders quiz questions;
- supports answer selection/input;
- submit;
- grade;
- explanation;
- misconception tags;
- calls backend Evaluator;
- updates Dashboard.

## CodeLabApp

- shows starter code;
- explanation;
- expected output;
- test cases;
- does not run unsafe arbitrary code in backend process;
- can ask Tutor to explain code.

## NotesApp

- can be created from Tutor Chat summary;
- includes key conclusions, formulas, demo observations, mistakes, next actions, linked Apps;
- editable and persistent.

## LearningDashboardApp

- profile overview;
- mastery chart;
- weak points;
- resource recommendations;
- memory evidence chain;
- recent Agent runs;
- learning path progress.

## PPTPreviewApp

Preview generated slides and offer export.

## ImageExplanationApp

Shows image2 generated asset plus frontend overlay labels.

## VideoScriptApp

Shows storyboard, narration, visual prompts, keyframe plan.

## ResourceCenterApp

Lists generated resources with filters and source/verifier status.
