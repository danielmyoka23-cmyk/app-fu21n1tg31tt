## Vibe
- Editorial Social: magazine-grade typesetting and generous whitespace applied to a modern student social feed — ink-black type, paper-white surfaces, one professional blue accent.

## Color
- Primary: #1D4ED8
- On Primary: #FFFFFF
- Accent: #0EA5E9
- On Accent: #0B1220
- Background: #FAFAFA
- Foreground: #121212
- Muted: #F1F2F4
- Border: #E3E5E9
- Secondary: #E8EDFB

## Typography
- Heading: Playfair Display (family: 'PlayfairDisplay', Georgia, serif, weight: 700, url: https://resource-static.cdn.bcebos.com/fonts/Playfair_Display.woff2)
- Body: Inter (family: 'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif, weight: 400, url: https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap)

## Visual Language
- Core visual signature: masthead rule — a thick-over-thin double rule under the app header and section titles, echoing a newspaper nameplate; paired with small-caps letter-spaced meta lines for timestamps, college names and counts.
- Material & depth: paper-flat surfaces with a single soft shadow step; elevation comes from a 1px hairline border plus a barely-there shadow, never from heavy blur.
- Containers & buttons: cards are near-borderless white panels with a hairline border and 12px radius; buttons are fully rounded pills — solid blue for the one primary action per view, muted grey fill for secondary, hairline outline only for cancel.
- Layout rhythm: dense feed column on the left of a wide desktop canvas, generous outer margins, blue reserved for active navigation, the verified badge, and single CTAs.

## Animation
- Entrance: feed cards and list rows fade in and rise 12px over 400ms ease-out, staggered by index.
- Interaction: buttons lift 1px and deepen shadow on hover; like/save icons scale to 1.15 then settle over 200ms.
- Scroll / transition: story viewer and dialogs cross-fade with a 200ms scale from 0.98; page changes fade over 180ms.

## Forbidden
- No large saturated blue fills behind content blocks or hero areas.
- No gradient text, glassmorphism, or neon glow.
- No emoji used as interface icons.

## Additional Notes
- All user-visible copy is English.
- Auth screens use a split-screen layout: brand masthead panel on the left, form on the right; mobile collapses to the form with a compact masthead.
- Verified badge is a filled blue seal rendered inline beside usernames everywhere.
