# OpsFlow QA Test Plan

This plan is intended for a disposable test database and a staging deployment. Do not run destructive cases against production data.

## Preconditions

- Start from a fresh database created with `database/schema.sql`.
- Apply numbered migrations in order.
- Seed users with unique passwords through environment variables.
- Create one test user for each role: admin, manager, team_leader, employee and test_viewer.
- Create at least two departments and employees in each department.
- Use distinct browser profiles for different accounts so cookies and session storage do not overlap.

## Authentication and sessions

| ID      | Scenario                                              | Expected result                                            |
| ------- | ----------------------------------------------------- | ---------------------------------------------------------- |
| AUTH-01 | Login with valid credentials                          | Access token returned; refresh cookie is HttpOnly          |
| AUTH-02 | Login with wrong password or unknown email            | Same generic 401 response                                  |
| AUTH-03 | Submit malformed email or extra payload fields        | 400; no session created                                    |
| AUTH-04 | Reload after login                                    | Session restored using refresh cookie                      |
| AUTH-05 | Send two protected requests after access token expiry | One refresh rotation succeeds; both requests retry         |
| AUTH-06 | Reuse an already rotated refresh token                | 401; replay response revokes active sessions for that user |
| AUTH-07 | Logout, then attempt refresh                          | 401; cookie cleared                                        |
| AUTH-08 | Disable a user, then refresh/login                    | Session rejected                                           |
| AUTH-09 | Cause a database outage during authenticated request  | 5xx response, not a false 401                              |
| AUTH-10 | Exceed login rate limit                               | 429 with generic retry message                             |

## Role and data-isolation matrix

Run each case with records owned by Department A and Department B.

| Role        | Read scope to verify                                    | Write scope to verify                                             |
| ----------- | ------------------------------------------------------- | ----------------------------------------------------------------- |
| Admin       | All active records in all departments                   | Manage allowed modules across departments                         |
| Manager     | Own department employees, tasks, customers and requests | Manage only permitted modules and own department                  |
| Team leader | Own department employees/tasks/requests                 | Manage permitted tasks and review requests only in own department |
| Employee    | Own profile, assigned tasks and own requests            | Submit own requests and update own task status only               |
| Test viewer | Read-only views explicitly allowed by the API           | Every mutation must return 403                                    |

Required negative checks:

- Guess an ID belonging to another department and request its detail endpoint.
- Attempt to update/delete a record outside the caller's scope.
- Attempt to approve one's own leave request.
- Attempt to approve a request from another department.
- Attempt to call every mutation endpoint as test_viewer, including profile, notifications, tasks, requests and module CRUD.
- Verify the server rejects unauthorized requests even if the UI hides the relevant button.

## Core workflows

| ID       | Scenario                                            | Expected result                                                        |
| -------- | --------------------------------------------------- | ---------------------------------------------------------------------- |
| CRUD-01  | Create/update/delete customer                       | Correct record state and activity history                              |
| CRUD-02  | Create/update/delete employee                       | User/employee relationship remains consistent                          |
| TASK-01  | Create task assigned to employee in same department | Task appears in correct team and assignee views                        |
| TASK-02  | Assign task to another department as non-admin      | 403; no record changed                                                 |
| TASK-03  | Change task status as assigned employee             | Allowed only for a task assigned to that employee                      |
| TASK-04  | Delete task/customer                                | Soft-deleted record is excluded from normal lists                      |
| LEAVE-01 | Submit valid leave request                          | Pending request and reviewer notifications created                     |
| LEAVE-02 | Submit invalid dates or reversed date range         | 400; no row created                                                    |
| LEAVE-03 | Approve/reject pending request                      | Request, approval history, activity and notification remain consistent |
| LEAVE-04 | Two reviewers decide simultaneously                 | Only one decision succeeds                                             |
| NOTIF-01 | Read one notification                               | Only the current user's notification is changed                        |
| NOTIF-02 | Read all notifications                              | Only the current user's notifications are changed                      |

## Browser and accessibility checks

- Verify login, dashboard, tables, modals and forms at 360px, 768px, 1024px and 1440px widths.
- Verify keyboard-only navigation, visible focus, labels, input errors and modal focus handling.
- Verify loading, empty, success, 401, 403, 404, 429 and 500 states.
- Verify browser refresh, back/forward navigation and session expiry.
- Verify no horizontal overflow on mobile.

## Release gate

Do not merge this PR or deploy to production until:

1. Latest GitHub Actions checks pass.
2. All authentication and role-isolation cases pass against a disposable MySQL database.
3. No cross-department read or write succeeds.
4. Browser smoke tests pass on desktop and mobile.
5. A database backup and restore have both been rehearsed.
6. Production environment variables, HTTPS, cookie settings, CORS origins and database TLS are verified.
