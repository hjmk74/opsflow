# OpsFlow UI/UX Redesign

## Approved direction
- Visual language: Premium Enterprise SaaS
- Primary accent: muted violet
- Content density: balanced
- Display typeface: Plus Jakarta Sans
- Interface typeface: Inter

## Design tokens
| Token | Value |
|---|---|
| Sidebar | `#251447` |
| Primary | `#7050C8` |
| Primary hover | `#6040B5` |
| Lavender surface | `#F0EBFA` |
| App background | `#F7F7FB` |
| Main text | `#25213A` |
| Secondary text | `#77758A` |
| Border | `#EAE8F0` |

## Implemented in this pass
- Centralized global color, typography, focus, motion-reduction and surface tokens.
- Updated Tailwind theme colors and typography.
- Refined the application shell: sidebar hierarchy, navigation states, header, account menu, mobile drawer and page heading metadata.
- Refined Dashboard KPI cards and chart panels.
- Removed fabricated weekly chart values; the chart now explains when real weekly reporting data is not supplied by the API.
- Refined module list screens, search controls, table density, status pills, empty/loading states and modal forms.
- Restricted visible edit/delete actions to roles allowed by the existing API role policy for those modules.
- Refined the sign-in screen and aligned profile accent colors with the approved palette.

## Preservation notes
- No backend route, authentication flow, API contract, SQL schema, or seed data was changed in this pass.
- Do not re-run `database/schema.sql` against an existing database: it contains destructive `DROP TABLE` statements as part of its initial setup script.
- Existing API limitations remain. In particular, the dashboard API currently returns an empty `weekly` array, so the weekly chart displays an explanatory empty state instead of fabricated sample metrics.

## Validation
- Backend smoke tests: passed (2/2).
- Backend JavaScript syntax checks: passed.
- Frontend JS/JSX syntax transpilation: passed.
- Vite production build: not run because frontend dependencies could not be installed in this environment (installation timed out).
