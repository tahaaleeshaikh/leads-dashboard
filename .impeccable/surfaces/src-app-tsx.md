---
version: 1
slug: "src-app-tsx"
primary_target: "src/App.tsx"
related_targets: ["src/components/layout/AppShell.tsx","src/index.css"]
---

# Surface brief: LeadScope app (whole frontend)

Scope: every authenticated screen plus login/register. Visitor mode: Operate. Single user (agency owner) at a desk, daily routine. Light and dark both required. Pinned by the user: glassmorphism across the whole app. Build path: code-led (Operate surface). Must stay untouched: layout, navigation model, controls, copy, data, behaviour, brand colour from Settings.

## Direction contract

THESIS: Frosted-glass working panels floating over a living colour field; the glass is the shell, never the content. Refuses the flat grey admin panel with one accent, and refuses glass-as-decoration on data: tables and text sit on panels opaque enough to read at a glance.

OWN-WORLD: Ground is a deep ink (dark) or cool porcelain (light) washed by large soft colour fields fixed behind the app: the brand colour (amber by default, user-configurable), a cool cyan counter-hue, a wide low wash mid-screen, and a state hue. Amber is the accent for primary buttons, the brand mark and active navigation. Panels are translucent with backdrop blur and saturation, a 1px light edge on top, a soft offset shadow, 12-16px corners. Inputs are recessed glass (darker/whiter fill, no own blur). Inter stays the UI face; numbers tabular.

STORY: The owner opens LeadScope and immediately sees where everything is (sidebar, top bar, cards) exactly as before; the screen simply feels lighter and calmer, and colour now tells them something.

FIRST VIEWPORT: Dashboard. Glass sidebar rail left (brand mark, nav, live status), glass top bar (search, notifications, theme, user), then KPI cards and charts on glass panels over the colour field; amber brand field glows top-left behind the rail, cyan counter-hue top-right, state hue bottom-right.

FORM: User-pinned glassmorphism, Operate mode rules (world lends type, palette, density, one signature move). Signature move: the health aura. On a lead's page the colour field behind the glass shifts to that lead's health (red / amber / green), animated, so the state of the business is felt through every panel; elsewhere it rests on the brand colour. seed:da815858e04ceb67 (direction pinned by the user; the roll was not used)

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
