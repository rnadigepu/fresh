# 0036: The + menu is one panel that grows out of the button

Date: 2026-12-31. Status: accepted (owner request, after trying a preview), waiting for review of the result.

## Context
The + menu was a stack of separate buttons rising one after another, and a tap while it was closing did nothing. The
owner compared it with an Apple-style version in a preview and asked for that to be built.

## Decision
- One white panel, slightly see-through, grows from the + and goes back into it. The page dims less than before.
- It opens as soon as the + is touched. Tap a choice, or keep the finger down, slide up and let go on one; the row
  under the finger turns yellow.
- Pressing the cross turns it round at any point, even halfway. Tapping outside or the phone's back button closes it.
- The choices, their order and where they lead are unchanged.
- It is drawn in the page, not in a separate window (Modal), so the finger that opened it can carry on to a choice.

## Consequences
- Because it is not a separate window, Android's screen reader can still reach the page behind the open menu.
  VoiceOver on iPhone is told to stay in the menu.
- Reduce Motion: it fades in place.
