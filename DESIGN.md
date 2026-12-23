# Ella Kitchen Café design

## Direction

The café uses warm paper, wine, and dark coffee tones. Food photography carries the public pages. Staff pages use the same colors with denser navigation and quieter surfaces.

## Type

DM Serif Display is used for the brand and major headings. Inter is used for controls, navigation, and body text. Keep headings short and use sentence case for actions.

## Color and surfaces

The shared colors live in `tailwind.config.ts` and `src/app/globals.css`.

| Token | Color | Use |
| --- | --- | --- |
| cream | #f7f1e7 | Page background |
| espresso | #30221e | Text and primary actions |
| coffee | #71452f | Secondary text |
| caramel | #a45128 | Accent and focus |
| sage | #516650 | Positive status |
| wine | #542832 | Hero, footer, selected workspace navigation |

Use thin borders and modest corner radii. Reserve filled surfaces for content that needs grouping. Keep menu photos in consistent crops and let captions sit outside the images when practical.

## Interaction

Use visible keyboard focus, clear labels, and responsive navigation. Motion should explain a state change. Use short transitions for hover feedback and respect reduced motion preferences. The web app uses CSS for motion.

## Design references

The redesign draws on Impeccable for hierarchy and visual craft, UI/UX Pro Max for responsive and interaction patterns, No AI Design Slop for removing repeated decorative patterns, and Emil Kowalski's animation guidance for purposeful motion. The Expo skill targets native apps, so its motion principles are adapted to the web.
