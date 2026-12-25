# OpsFlow UI/UX

## Approved visual direction

- Premium Enterprise SaaS
- Muted violet primary accent
- Balanced content density
- Plus Jakarta Sans display typography and Inter interface typography

## Design tokens

| Token            | Value     |
| ---------------- | --------- |
| Sidebar          | `#251447` |
| Primary          | `#7050C8` |
| Primary hover    | `#6040B5` |
| Lavender surface | `#F0EBFA` |
| App background   | `#F7F7FB` |
| Main text        | `#25213A` |
| Secondary text   | `#77758A` |
| Border           | `#EAE8F0` |

## Implemented design work

- Centralized color, typography, focus, motion-reduction and surface tokens.
- Refined the application shell, sidebar hierarchy, navigation states, header, account menu and mobile drawer.
- Refined dashboard KPI cards and chart panels; unsupported weekly metrics are not fabricated.
- Refined module lists, search controls, table density, status pills, empty/loading states and modal forms.
- Aligned visible edit/delete actions with the corresponding module role policy.
- Refined sign-in and profile accent styling.

## Maintenance notes

- Preserve the established muted-violet visual direction when making future UI changes.
- Keep API behavior, authentication and SQL schema changes separate from visual-only work where practical.
- The dashboard API may not supply weekly reporting data; show an honest empty state rather than invented values.
- The database bootstrap at `database/schema.sql` is non-destructive for a fresh database and does not drop or truncate existing tables. For an existing installation, apply only the relevant versioned migration after a verified backup.

## Validation

- Automated test files and test scripts are intentionally absent by project decision.
- GitHub Actions validates backend syntax/dependency installation and the frontend production build; it does not verify browser behavior or database integration.
- Responsive layout, accessibility and end-to-end user flows require manual browser verification.
