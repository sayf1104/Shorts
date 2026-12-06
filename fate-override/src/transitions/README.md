# Transitions
Cuts are hard cuts timed on narration words (J-cut: picture 0.12 s before the beat). Accent transitions (white flash, red dye tint) come from `timeline.fx` and are drawn in the post shader (`src/components/post.js`, uniforms `flash` / `redTint`); camera moves per shot are in `camFor()` in `src/engine.js`.
