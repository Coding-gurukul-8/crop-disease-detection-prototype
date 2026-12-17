# Responsive notes

Checked in headless Chromium at 375, 768 and 1280px: no page-level horizontal scroll, and buttons, links, selects, inputs and disclosure headers are at least 44px.

- **Tables** keep all columns and scroll sideways inside their own `overflow-x-auto` box (`min-w-table`). On a phone, swipe the table to see confidence and date.
- **Small buttons** (`size="sm"`) are now 44px tall everywhere; only padding and text size differ from `md`.
- **Inputs** use the 16px base size, so iOS does not zoom on focus.
- **Keyboard:** the viewport tag has `interactive-widget=resizes-content` (Android Chrome). Forms are in normal page flow, so the submit button can always be scrolled to.
- **New scan:** drag-and-drop text shows from 768px up; "Choose a photo" is the primary action at every width.
- **Navbar:** hamburger below 768px, inline links from 768px.
- **Demo banner:** the app shell is a flex column, so login and signup stay centred under it.
- **Not tested** on real iOS or Android devices, Safari or Firefox.
