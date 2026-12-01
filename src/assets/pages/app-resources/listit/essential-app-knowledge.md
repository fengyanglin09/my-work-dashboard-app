# LIST-IT PLUS: essential application knowledge

## Resume-ready summary

LIST-IT PLUS is a full-stack laboratory test-implementation tracking application
for Mayo Clinic's Department of Laboratory Medicine and Pathology, modernizing
a legacy Spring MVC/JSP system. It supports request intake, configurable workflows,
test identifiers, implementation tracking, role-based access, and automated
notifications, with Microsoft Graph and SFTP integrations. The stack includes
Angular 21, TypeScript, Angular Material, NgRx, RxJS, Java 21, Spring Boot,
Spring Security with OAuth2/OIDC, Spring Data JPA, jOOQ, Microsoft SQL Server,
Liquibase, and Maven, with Spock and Vitest for automated testing.

## Status

**Standalone knowledge reference, reviewed 2026-11-30.**
For business users and developers. This describes the checked-in application,
not certification of a deployed environment. No application, database, SSO,
directory, mail relay, or file-transfer system was exercised for this reference.
Mermaid diagrams were reviewed as text; visual rendering was not exercised.

Read the business sections to understand the work; use the developer sections
for architecture and implementation conventions. This document can be copied
into another application without accompanying repository files. All navigation
links stay within this document, and diagrams have accompanying explanations
for viewers without Mermaid support. This reference introduces no new business
decisions.

| Start here | Covers |
|---|---|
| [Purpose and vocabulary](#purpose-and-vocabulary) | What the records mean |
| [Record relationships](#record-relationships) | How requests, tests, and packets connect |
| [Request workflow](#request-workflow) | Preparation, Final, acceptance, and recovery |
| [Implementation workflow](#implementation-workflow) | Progress, dates, and batch updates |
| [Finding and coordinating work](#finding-and-coordinating-work) | Dashboard, search, groups, meetings, and mail |
| [Access and permissions](#access-and-permissions) | Roles, ownership, and known differences from intended policy |
| [Developer reference](#developer-reference) | Architecture, code map, commands, and pitfalls |
| [Known limits](#known-limits) | Unresolved and environment-dependent behavior |

## Purpose and vocabulary

LIST-IT PLUS tracks laboratory test-implementation work for Mayo DLMP. It is the
Angular/Spring Boot rewrite of legacy LIST-IT. Its central story is:
**a request describes a change; Unique IDs identify the affected configurations;
implementation packets track the work on each configuration.**
It is not a patient-result entry screen or a replacement for a resulting system.

| Term | Meaning here | Important distinction |
|---|---|---|
| Unique ID / Secondary ID / unit code | The user-visible code on a reusable `UnitCode` master record | Despite the name, equal codes can exist on different master rows. `UnitCodeIk` is the internal identity. |
| Current Test ID / Primary Test ID / Test Abbreviation | A business name in the local `Test.name` column | Not the numeric `Test.id`. Historical links can associate earlier names with the same Unique ID. |
| Reporting Title | A descriptive test/change title | Exists on more than one record; the request's title and the Unique ID's title are not one shared field. |
| Test Packet Request (TPR) | The originating request, with reasons, contacts, packet types, and affected codes | Its Request ID is not an Implementation ID. |
| Request Unique ID row | One code plus laboratory/contact information on a particular request | It stores the code by value; it is not the Unique ID master itself. |
| Implementation Packet / Test Packet / Implementation ID | One work record for one Unique ID, normally created by accepting a request | An Implementation ID identifies work, not the reusable test configuration. |
| Request Group / Group ID | Related requests sharing a group value | Not a new request, not a status, and not a permanent batch selection. |
| Test Packet Type / Request Type | The selected kind of change and its configured document slots | Not an implementation status. |
| Resulting System | A configured system associated with the test/request | Selecting it does not itself provision a test in that system. |
| RTU tracking number / REDCap ID / SN Ticket | References to work outside LIST-IT PLUS | They do not replace the app's request or implementation identifiers. |

**Fictional example:** a request to revise two configurations, `DEMO_A` and
`DEMO_B`, can produce two implementation packets after acceptance. A later
request involving `DEMO_A` produces another packet for that existing master,
not a replacement for its earlier work history.

Current Test ID suggestions read LIST-IT's local test table. A new typed name can
be saved as a local test and linked to the Unique ID; this is **not validation
against, or creation in, SCC Soft**. Changing the link retains earlier associations.

## Record relationships

```mermaid
erDiagram
    REQUEST ||--o{ REQUEST_CODE_ROW : lists
    REQUEST ||--o{ IMPLEMENTATION : originates
    UNIQUE_ID ||--o{ IMPLEMENTATION : receives_work
    UNIQUE_ID ||--o{ TEST_LINK : has_history
    TEST ||--o{ TEST_LINK : names
```

This is the normal application relationship model, **not a database-constraint
diagram**. A request can have multiple code rows and implementation packets;
each newly accepted packet references one request and one Unique ID master.
A master can have many packets over time and multiple historical test links.
Legacy data can contain missing relationships.

There is deliberately **no direct master-record edge from `REQUEST_CODE_ROW`**:
`RequestUnitCode.unitCode` is text with no foreign key to `UnitCode`.
A request may list a code before its master exists; acceptance resolves that
code to a master. This also explains why a request's code link can find no master.

Groups are represented by `Request.groupId`, not a separate membership table.
A request belongs to at most one group; the group value is also copied to its
implementation packets.

## Request workflow

### Prepare and save

Create a TPR from **Create > Test Packet Request** or the header shortcut.
The form collects the reporting title, resulting system, reasons, an initial
Unique ID/contact row, and relevant type/assessment details. Priority and reason
are derived server-side from the reason answers rather than trusted as client input.
The default category is **Lab-Build**.

Saving creates the request; choosing files does not mean they have uploaded.
File uploads occur after the request/type links exist. An upload failure can leave
the request successfully saved with an attachment still missing.

### Final is readiness, not acceptance

```mermaid
flowchart TD
    P["Prepare request - usually Lab-Build"] --> S["Save request and upload required files"]
    S --> G{"Entering Final: permission and prerequisites met?"}
    G -->|No| C["Resolve missing conditions or remain in current category"]
    C --> S
    G -->|Yes| F["Save as Final"]
    F --> A{"Admin accepts: codes resolve and any existing packets are Queued?"}
    A -->|No| R["Resolve acceptance blockers"]
    R --> A
    A -->|Yes| I["Request Accepted - implementation packets Queued"]
```

This illustrates the common path, not a mandatory sequence through every
category. **Pre-Build**, **Lab-Build**, and **Final** are request categories;
their stored values include `PRE_BUILD`, `PRE_IMPLEMENTATION`, and `FINAL`.
Each has a hold counterpart. Final can be selected on creation if its conditions
are already met, such as when required documents are supplied as URLs.

Only **User or Admin** may move a request into the Final phase through a form save.
The server checks three prerequisites:

1. Required document slots for selected types are satisfied by saved attachments
   with a path/URL, or URLs supplied in the save. Staged local files do not count.
2. The Scientific Test questions reached by the answer-dependent branching are answered.
3. An SN Ticket is supplied when SI Unit Conversion Impact is Yes.

Selecting Final while entering that phase makes the rest of the form read-only
until the category changes back or the save completes. A request already in the
Final phase opens editable for authorized users; these entry conditions are
**not rechecked on every subsequent edit**. Final is therefore not a perpetual
guarantee that every current requirement is satisfied.

### Accept, hold, withdraw, restore, clone

| Action | What it means |
|---|---|
| Accept | Admin-only, from unheld Final. Requires at least one code row and a master for every listed code. Creates/reuses Queued packets for the request's codes and copies relevant request/contact data. |
| Other work already open | Packets on the same Unique ID under another request are reported as an advisory, not automatically blocked. |
| Hold / Remove Hold | Admin-only. Switches between a request category and its held counterpart; a held Final request must be released before acceptance. |
| Withdraw | Subject to per-record edit permission and a legal in-process status. Does not serve as an undo for Accepted. |
| Restore | Admin-only, Accepted back to Final. Refused if any packet is not currently Queued. Deletes packets and their type/secondary-person links, preserving packet comments by attaching them to the request. |
| Clone | Prefills a new request from a readable source; it does not change the source or create anything until saved. An Accepted source starts the clone at Lab-Build. Review the new form rather than assuming all source fields/files are copied. |

**Restore is destructive, not a status-only toggle.** Implementation work must not
be confused with request preparation. The request's Accepted status does not
mean its implementation packets have finished.

## Implementation workflow

An implementation detail page separates **Test Packet Request Info** from
**Implementation Info**. The latter holds status, assignment, validation dates,
meeting/implementation dates, notes, configured attributes, and report attachments
as appropriate for the selected status.

```mermaid
flowchart LR
    Q["Queued"] --> A["Assigned"]
    A --> V["In Validation"]
    V --> R["Ready"]
    R --> I["Implemented"]
    A -.-> H["On Hold"]
    H -.-> A
    A -.-> W["Withdrawn"]
```

**Illustrative progression only, not the complete allowed-transition graph.**
The seeded single-packet rules allow Queued to remain Queued or move to Assigned.
Other configured source states have broader choices among active destinations;
there is no enforced requirement to visit every pictured stage in order.
Permission and field validation still apply.

| Rule | Consequence |
|---|---|
| Status metadata controls visible fields and required attributes | A field appearing/disappearing can be workflow behavior, not lost data. |
| Implemented requires Implementation Date | Meeting Date and Implementation Date are different fields. |
| Implemented and Withdrawn are terminal | Editing a terminal packet requires Admin; that exemption does not erase the normal single-packet transition/validation rules. |
| On Hold and Withdrawn clear meeting and implementation dates | These are data-changing side effects, not merely label changes. |
| Assigned to Queued clears assignment and assigned date | Moving backward can remove information. |
| A configured transition can trigger an acceptance notification | The seed marks Queued to Assigned; do not confuse this mail with accepting the parent request. |

The backend reads `TestPktStatusRef` and `TestPktStatusTransition` through
`StatusRegistry`. Request lifecycle uses a **different** registry and tables.
There is no self-service status-workflow editor. Workflow changes are maintained
through database migrations, not hardcoded numeric status IDs.

### Batch Mode

Batch Mode edits **existing packets**, selecting targets from the current request
or its group. It does not link requests, create masters/packets, or change parent
request statuses.

**Every selected target receives the base packet's submitted status, even when
the base status did not change. Target transition restrictions are bypassed.**
The base follows its normal transition rules; target editability, terminal
permission, and resulting-field requirements are still checked.

Other editable fields propagate when changed on the base; workflow-derived
assignment and clearing rules still apply. Changed-to-blank can clear a target,
and populated target values can be overwritten. Files are not
copied; the report-attachment row is hidden in Batch Mode. A status selection
change clears the target selection. The selection lasts only for that edit session.
The service wraps base and target writes in one transaction, with qualifying mail
scheduled after commit; live concurrency/rollback behavior remains unverified here.

## Finding and coordinating work

### Choose the right screen

| Need | Where | What to expect |
|---|---|---|
| See work queues | Dashboard (`/dashboard`) | Tab-specific scope, not a search of all records |
| Find a known identifier | Header Quick Search (`/quick-search`) | Five exact modes; no Auto or cross-category fallback |
| Find configurations by criteria | Search > Unique ID (`/search/unique-id`) | Six criteria, Date Reserved modes, server-paged results |
| Find implementation work by criteria | Search > Implementation (`/search/implementation`) | Fourteen criteria, including separate received/implementation dates |
| Review weekly meeting reports | Search > Implementation Meetings (`/search/implementation-meetings`) | Automatically selected lists and manual notification previews/sends |
| Open a saved record | `/request/:requestId`, `/implementation/:implementationIk`, `/create/unique-id/:unitCodeIk` | The URL key identifies that record type, not a displayed code |
| Maintain reference choices | Admin | Users, laboratories, recipients, reasons, priorities, systems, request types, attributes, and date-banner controls; individual capabilities still apply |

Quick Search modes are **Implementation ID, Request ID, Group ID, Test Abbreviation,
and Unique ID**. A single distinct match normally opens its detail; Group ID
always shows a request table. Multiple exact Unique ID/test-name matches remain
separate rows rather than choosing a master arbitrarily. The default mode is
Unique ID when there is no valid saved preference. Results are not restricted to
the dashboard's Pending/Queued statuses even when they reuse those table layouts.

The full searches retain submitted criteria in the URL. Their local table filter
and Excel export concern the loaded/current page, **not every matching database
row**. Export scope is feature-specific; do not infer an all-results export from
the grid's total count.

### Dashboard: seven tabs, two kinds of record

| Tab | Records and scope |
|---|---|
| My Stuff | Implementation packets other than Implemented/Withdrawn matching the person in one of six assignment/contact columns |
| Assigned to Me | Assigned packets matching the person in the Application Specialist (`liaison_asst`) column |
| In Validation | In Validation packets with that same person-column match |
| Ready | Ready packets with that same person-column match |
| Queued | Queued packets across users |
| Pending | Requests in Lab-Build or Final, including their held variants |
| Pre-Build Analysis | Requests in Pre-Build, including held requests |

**My Stuff is not "requests I created."** Assignment matching includes historical
name spellings. Admin's **View as person** changes user-scoped dashboard queries;
it does not impersonate that person's permissions or scope Queued/Pending.
Tab badges count the tab's base population; the grid total also applies search
and filters. Those numbers can legitimately differ.

### Groups, escalation, and comments

Linking requests coordinates related work. If the selected request already belongs
to a different group, linking can **move that request**, not merge both groups.
Group changes propagate to member packets. New group names use
`GRP{last seven digits of initiating request ID}-{attempt}`; existing names remain.
The group dialog shows the request/packet tree and a group comment thread.

Escalation is available for priority **3** requests with `REQUEST_EDIT`.
Its save applies across the current group (or the single ungrouped request).
Save and Save-and-Send are different actions; sending requires complete escalation
information and marks it read-only across the group. Notification CC uses the
caller rather than automatically the original requester. Packet-side escalation
is a read-only view/preview, not a second send workflow.

Request, implementation, and group comments have different owners.
A request comment shown as inherited on a packet is read-only there; maintain it
on the request. **Comment action flags and delete endpoints are not fully aligned**
for all roles; see [Access and permissions](#access-and-permissions).

### Meetings are generated reports, not calendar events

Both weekly lists are selected by **Implementation Meeting Date**.
Implementation Date organizes the minutes report but does not select its members.
The page does not create calendar invitations, capture attendance, or provide a
free-text minutes editor. Sending does not advance a packet's status.

```mermaid
flowchart TD
    D["Selected as-of date, initially server today"] --> M["Next-or-same Monday"]
    M --> N["Minutes: that Monday through Sunday"]
    M --> U["Upcoming agenda: following Monday through Sunday"]
    N --> P["Preview the full matching section"]
    U --> P
    P --> S{"Current week, authorized, preview still current?"}
    S -->|Yes| E["Manual send with durable attempt tracking"]
    S -->|No| X["Do not send; refresh or resolve the refusal"]
```

The windows roll forward on **Tuesday**, not Monday. The selected date is pinned
in the URL. Buttons allow the current week and ten earlier weeks; that UI limit
is not a general server restriction on manually supplied `asOf` dates.
Earlier weeks are recomputed from today's records, **not archived sent snapshots**.
Only the current meeting-week context can be sent.

A preview/send uses the **whole section**, not just the visible page or locally
filtered rows. Changed content requires a fresh preview. Duplicate protection
records attempts; an `UNKNOWN` outcome remains blocking pending investigation.
`ACCEPTED` means the relay accepted the message, not that recipients read it.

### Notifications do not all mean the same thing

| Trigger | Audience / outcome distinction |
|---|---|
| Request created | Creator plus resolved contacts from its initial Unique ID row |
| Unique ID row added to a saved request | Added row's contacts, not every existing row |
| Existing request enters Final through edit | Contacts across its Unique ID rows; not a second notification for an already-Final edit |
| Queued-to-Assigned packet transition | Transition-driven implementation acceptance notification |
| Escalation Save-and-Send | Group-related escalation notification, explicitly requested |
| Meeting Send | Full selected section with durable relay-attempt tracking |

Request contact mail resolves IM Technical Specialist, IM Coordinator, and
Supervisor LAN IDs through Graph; Supervisor inclusion has a switch.
Hold, Withdraw, Accept, and Restore do not themselves send TPR contact notifications.
Request creation's `creationEmailStatus = S` records acceptance by an asynchronous
helper, **not verified mailbox delivery**. Other fire-and-forget paths do not offer
meeting mail's durable outcome contract.

Checked-in defaults currently enable global, meeting, creation, and request-change
mail, SFTP, and RTU. Overrides and connectivity still decide actual behavior.
**Never start against shared data assuming these integrations are disabled.**

## Access and permissions

Authentication establishes identity; application capabilities decide access.
The server computes grants, the menu/route guards consume them, and write services
apply operation-specific checks. A visible button or a role's name alone is not
an authorization guarantee.

| Account / role | Essential capability summary |
|---|---|
| Unregistered | Authenticated with no application roles, not anonymous. Baseline permits creating requests and accessing owned requests; no Dashboard, Search, Unique ID detail, implementation detail, or meetings. |
| Read-Only | Discovery and detail reads plus own-request operations; cannot set Final, modify Unique ID masters/packets, or open meetings. "Read-Only" does not prohibit filing a TPR. |
| User | Discovery, Unique ID creation/editing, nonterminal packet editing, meetings, and Final entry; request writes still depend on the operation's checks. |
| Editor / IT Admin / SysAdmin | Share implementation editing and meeting capabilities, but do not acquire Final entry or Unique ID management merely from these roles. |
| Admin | Request acceptance/restore/hold, terminal packet editing, Final entry, Unique ID management, and specialized administrative powers. |
| IT Admin versus Admin | Both can reach the Admin area; Request Types and attribute management are Admin-only. The developer showroom is IT Admin-only. Neither role name implies every capability. |

Multiple assigned roles contribute a union of grants. **Role simulation** narrows
effective application roles, including an explicit no-role mode; it does not
change the person's identity or stored assignments. **Dashboard View as person**
only changes whose queues are queried. Neither substitutes for checking a real
account, direct links, or deployed SSO behavior.

### Current behavior versus intended policy

The intended policy limits User request editing to owned requests and excludes
post-creation code/contact maintenance for User, Read-Only, and roleless accounts.
It also intends authors to manage their own comments. Current enforcement differs
in several places; do not treat these targets as uniformly implemented:

- Ownership uses the original requester's LAN ID, not the last updater, a display
  name, or possession of an email link.
- Current `RequestEditRules` also admit qualifying contacts/secondary IM techs
  with `REQUEST_EDIT`, including User, on in-process requests. That is broader
  than the intended User-only-own-request policy.
- Saved request-code maintenance currently checks `REQUEST_EDIT` and a
  nonterminal request. User holds that capability; the target exclusion of
  post-creation code/contact maintenance is not uniformly enforced in this path.
- Request comments admit `COMMENT_ADD` without an ownership requirement, or an
  owner with `REQUEST_OWN_MANAGE`. Read-Only/roleless owners can add and invoke
  update, but their row edit/delete flags do not fully support that contract.
- Group/implementation comment delete endpoints still demand the Admin-only
  `COMMENT_DELETE_ANY`, even when an author's row flag offers deletion.
- Simulation acknowledgement is not a blocking handshake, and old capability
  grants can remain displayed while a replacement fetch is pending.

These are source-level qualifications, not new permissions recommendations or
application fixes made by this document.

## Developer reference

### Architecture

```mermaid
flowchart LR
    B["Browser: Angular UI"] -->|session API requests| C["Spring controllers and authorization"]
    SSO["SSO identity provider"] --- C
    C --> S["Feature services and business rules"]
    S --> J["JPA: entity reads and writes"]
    S --> Q["jOOQ: searches and joined or view-backed reads"]
    J --> DB[("SQL Server: LIST-IT data")]
    Q --> DB
    L["Liquibase changesets"] --> DB
    S --> G["Graph: people and recipient lookup"]
    S --> R["RTU: separate read-only datasource"]
    S --> M["Mail relay"]
    S --> F["SFTP file storage"]
```

The frontend and backend are Maven modules producing **one deployable WAR**,
not two independently deployed services. The frontend builds first; Angular
output goes to `backend/src/main/resources/static/` and is packaged with the
backend. Maven provisions Node/npm under `frontend/node/`.
The manifests currently target Java 21 and Angular 21.

Browser authentication uses OAuth2/OIDC and a session. Unauthenticated API requests
receive 401 rather than an HTML login redirect; browser page navigation has its
own login behavior. `/external/**` has a separate bearer-token security chain.
Main API documentation groups include `/api/**` and `/external/**`.

### Where to find the implementation

The following paths describe the original LIST-IT PLUS repository layout; they
are a developer map, not files required to read this document.
Backend feature paths are relative to
`backend/src/main/java/edu/mayo/it/listit/listit/`; frontend paths are relative to
`frontend/src/app/`.

| Area | Backend | Frontend |
|---|---|---|
| Unique ID master and links | `create/uniqueId/` | `feature/create/` |
| Requests, lifecycle, groups, escalation | `create/request/` | `feature/create/` |
| Implementation details and batch work | `create/implement/` | `feature/create/` |
| Comments | `create/comment/` | Feature comment components |
| Dashboard | `dashboard/` | `feature/dashboard/`, including NgRx `store/` |
| Full searches and meetings | `search/{uniqueId,implement,implementMeeting}/` | `feature/search/` |
| Header Quick Search | `quickSearch/` | `feature/quickSearch/` |
| Administration | `admin/` | `feature/admin/` |
| Shared infrastructure | Parent package's `common/`, `config/`, `security/`, `integration/`, `persistence/` | `core/` and `shared/` |

The doubled `listit/listit/` is intentional. Feature services normally live with
`controller/` and `dto/` siblings. JPA mappings/repositories live in
`persistence/jpa/domain/`; jOOQ-generated code is under
`backend/src/main/generated/`; Liquibase records are under
`backend/src/main/resources/db/changelog/`.

### Development essentials

| Task | Existing command, from repository root unless shown |
|---|---|
| Backend specs | `mvn -pl backend test` |
| Frontend tests, non-watch | `cd frontend && npm test -- --watch=false` |
| Frontend build | `cd frontend && npm run build` |
| Frontend development server with proxy | `cd frontend && npm run start:proxy` |
| Build both modules as a deployable, skipping Maven tests | `mvn clean install -DskipTests` |
| Backend-only build | `mvn -pl backend clean install -DskipTests` |

A backend-only build does **not** rebuild Angular; use the reactor build when
the packaged frontend must be refreshed. Environment/dependency access may be
required. The Java formatter runs during compile and can rewrite source files.
Do not run app/migration commands against shared environments without reviewing
their effective configuration.

Essential implementation conventions:

- Backend: record DTOs, `ResponseEntity<T>` without a success envelope,
  `@RequiredArgsConstructor`, transactional writers, and a resolver-supplied
  `UserEntity currentUser`. Missing IDs use `NotFoundException`.
- Frontend: standalone OnPush components, zoneless change detection, `inject()`,
  classic `@Input()`/`@Output()`, and no `Component` suffix on files/classes.
  Prefer existing `shared/ui` wrappers; the app is light-mode only.
- Loading: use the existing overlay for writes and a page's own initial load;
  keep in-page reads on local indicators.
- Errors: `http-error.interceptor` maps through `HttpErrorHandlerService` to a
  plain `ApiError` object for feature-local inline display. Use `errorMessage`,
  not `String(err)`. Source includes an explicitly invoked snackbar-backed
  `NotificationService`, but the current interceptor does **not** automatically
  call it.
- Forms: use `getRawValue()` when disabled fields belong in the payload; use
  date-only conversion helpers rather than UTC-parsing date strings directly.
- Tests: Spock with directly constructed collaborators/mocks; Vitest for frontend
  logic and TestBed when rendered behavior matters. Render real query builders
  in SQL specs; a rendered query is not proof of SQL Server execution.

### Data and configuration pitfalls

| Trap | Working rule |
|---|---|
| A code is not a database identity | Preserve `UnitCodeIk`; do not collapse equal visible codes. The create/rename duplicate guard does not establish a database-wide unique constraint. |
| Request codes have no master FK | Missing masters are allowed during preparation and blocked at acceptance. Different lookup paths have different duplicate-selection policies. |
| Old `char(15)` observations versus widened storage | Changeset `20261104-0` declares code/title capacity of 250/1000; historical DEV application is recorded, not proof for every environment. Keep trailing-space removal at read boundaries. |
| Entry limits versus storage capacity | The Unique ID API accepts 2-25 letters/digits/underscores and a title up to 200 characters. Wider storage preserves externally written values; it does not authorize longer app submissions. |
| Local test history | Relinking deactivates old links rather than erasing them. Current versus historical membership depends on the feature's query. |
| Workflow data versus capabilities | Status/transition tables describe workflow. Capability mapping is code-owned, reconciled to database rows at startup, and read through a runtime registry/cache. They are not interchangeable admin settings. |
| SQL Server through jOOQ/jTDS | Generated `Object` keys may need type coercion. With `SQLDialect.DEFAULT`, explicitly handle SQL Server `bit` comparisons and inspect emitted SQL. |
| Large parameter lists | SQL Server has a 2,100-parameter ceiling. Dashboard code-row fetching batches IDs in groups of 1,000. |
| Audits and identity | Some audit columns are shorter than an email-shaped username. Use established actor/LAN-ID helpers; do not infer ownership from audit stamps. |
| Integrations enabled in source | Effective flags, schema migrations, credentials, permissions, and connectivity all need environment-specific verification. A successful save or enabled switch does not prove mail/file delivery. |

## Known limits

**Not established by this reference:** deployed schemas/view definitions, real
roleless sign-in, cross-role browser acceptance, mail delivery, SFTP behavior,
RTU connectivity, or live concurrency/locking guarantees.

**Known boundaries:** ambiguous code selection outside exact Quick Search remains
a product decision; Lab Test Catalog review is not a delivered creation workflow;
Scientific Test branching-as-data is a proposal, not the shipped graph;
meeting scheduling is excluded; the Reports menu is not a delivered feature.
Permission/simulation differences are detailed above, not silently treated as
completed policy.

This is a snapshot of application knowledge, not a promise that every environment
or future release behaves identically. Reconfirm permissions, integration
settings, and workflow configuration before using it to guide operational changes.
