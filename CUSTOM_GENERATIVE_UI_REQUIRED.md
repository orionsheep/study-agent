# Custom Generative UI / CustomHtmlAppRenderer Required Specification

This is a secondary renderer, not the main path for the required native learning Apps.

It preserves the uploaded generative UI idea: the model can output structured widget HTML and the frontend renders it inside a safe sandbox iframe with streaming preview.

## Required renderer

File:

- `apps/web/src/features/custom-html-app/CustomHtmlAppRenderer.tsx`

## Required parser

- accepts fenced block type `show-widget` for compatibility;
- accepts structured `app.create` payload for `custom.html`;
- supports incomplete streaming content without losing text before the fence;
- manually extracts partial `widget_code` without requiring full JSON parse;
- detects closed vs unclosed fence.

## Required iframe sandbox

- `sandbox="allow-scripts"` only unless links require `allow-popups` through controlled handler;
- use `srcdoc` receiver page;
- `connect-src 'none'` in CSP;
- whitelist only approved CDNs if external libraries are allowed;
- intercept `<a>` clicks and forward to parent;
- parent controls height, theme, and finalize.

## Required postMessage protocol

- `widget:ready`
- `widget:update`
- `widget:finalize`
- `widget:height`
- `widget:link-click`
- `widget:error`

## Streaming stability requirements

- preview stage strips scripts and event handlers;
- finalize stage executes scripts;
- unclosed `<script>` must be truncated before visible JS leaks;
- 120ms debounce or equivalent update throttling;
- initial height must not animate from 0 to content height;
- visual HTML equality check to avoid finalize flicker;
- module-level height cache keyed by widget code fingerprint;
- stable React key between partial and final widget;
- iframe onLoad fallback if `widget:ready` message is missed;
- theme CSS variables bridge into iframe;
- dark/light theme sync.

## Required tests

- partial widget does not drop preceding text;
- unclosed script is not visible;
- finalize does not remount if visual HTML is identical;
- height cache prevents 0-height flash;
- iframe ready race fallback renders widget;
- link clicks are intercepted;
- theme switch updates iframe variables;
- CustomHtmlApp cannot access network by default.
