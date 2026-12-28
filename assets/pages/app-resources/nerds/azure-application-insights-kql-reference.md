# Azure Application Insights KQL Reference

Use this read-only reference when investigating a ticket in **Application Insights → Logs → KQL mode**. Select the intended application resource and run the entire query, including its `let` inputs. Use **Time range: Set in query**.

## Telemetry tables

These are Application Insights telemetry tables, not tables in the NERDS database. Available data depends on instrumentation, sampling, and retention.

| Table | What it records |
| --- | --- |
| `requests` | Incoming requests, including endpoint, duration, and response code |
| `dependencies` | Outgoing database, HTTP, and other calls |
| `exceptions` | Recorded exceptions and stack traces |
| `traces` | Application log messages |
| `pageViews` | Browser page views |
| `customEvents` | Events explicitly tracked by application code |
| `customMetrics` | Custom numeric measurements |
| `availabilityResults` | Results from configured availability tests |

Example: a browser asking NERDS API to save a comment produces a **request**; the API's SQL update is a **dependency**. Related telemetry can share an `operation_Id`.

These lowercase names apply to the Application Insights query context used here. Workspace queries can instead use names such as `AppRequests` and `AppDependencies`, with different column names. See the [Microsoft telemetry data model](https://learn.microsoft.com/azure/azure-monitor/app/data-model).

## Investigation workflow

Follow this path: **slow endpoint → its dependencies → other slow calls → their triggering requests → exceptions and logs**. Each query below is independent: copy the whole block and edit its inputs. Do not run snippets that omit their `let` definitions.

For another ticket, replace the UTC window, endpoint text, server name, duration threshold, or operation ID as appropriate. Example values below come from the December 28 investigation, not permanent filters for every incident. No query changes application or database data.

### Step 1 — Find slow requests for the reported action

Start with an endpoint verified from code or browser network activity. Do not guess a TotalQC endpoint. An empty `EndpointText` or `MethodPrefix` disables that filter.

```kusto
let StartUtc = datetime(2026-12-28T10:00:00Z);
let EndUtc = datetime(2026-12-28T13:00:00Z);
let EndpointText = "/api/results/interp-comment/";
let MethodPrefix = "POST";
let MinimumDurationSeconds = 0.0;
let RowLimit = 50;
let DisplayTimeZone = "America/Chicago";
requests
| where timestamp >= StartUtc and timestamp < EndUtc
| where isempty(EndpointText) or url contains EndpointText
| where isempty(MethodPrefix) or name startswith MethodPrefix
| where duration >= MinimumDurationSeconds * 1000.0
| project
    StartLocal = format_datetime(datetime_utc_to_local(timestamp, DisplayTimeZone), "yyyy-MM-dd HH:mm:ss.fff"),
    name, url,
    DurationSeconds = round(duration / 1000.0, 3),
    resultCode, success,
    RequestId = id, operation_Id, operation_ParentId
| order by DurationSeconds desc
| take RowLimit
```

**Look for:** slow requests even if they returned HTTP 200. Copy one complete `operation_Id` into Step 2. The URL can contain case identifiers; handle it as potentially sensitive.

**This case:** the original 5–6 AM Central window showed a fast save. Widening to 4–7 AM revealed saves at 04:44:58 and 04:47:15 taking 84.381 and 96.105 seconds. Approximate caller times should not be treated as exact boundaries.

### Step 2 — Inspect dependencies for one slow request

Replace `OperationId` with the ID copied from Step 1. Keep a wide enough window to include the full request. No SQL-only or failure-only filter is applied: a slow dependency may succeed, and later HTTP calls may explain a failed request.

```kusto
let StartUtc = datetime(2026-12-28T10:00:00Z);
let EndUtc = datetime(2026-12-28T13:00:00Z);
let OperationId = "12b999d231faa37cf9a79edf93c70d61";
let DisplayTimeZone = "America/Chicago";
dependencies
| where timestamp >= StartUtc and timestamp < EndUtc
| where operation_Id == OperationId
| extend FinishUtc = timestamp + duration * 1ms
| project
    StartLocal = format_datetime(datetime_utc_to_local(timestamp, DisplayTimeZone), "yyyy-MM-dd HH:mm:ss.fff"),
    FinishLocal = format_datetime(datetime_utc_to_local(FinishUtc, DisplayTimeZone), "yyyy-MM-dd HH:mm:ss.fff"),
    type, name, target,
    DurationSeconds = round(duration / 1000.0, 3),
    resultCode, success,
    CommandOrUrl = data,
    DependencyId = id, operation_ParentId, operation_Id
| order by StartLocal asc
```

**Look for:** which call occupies most of the request duration, and whether calls continue afterward. The `data` column can show SQL text or a URL; inspect it, do not execute it. Parameter placeholders such as `?` do not reveal actual input values. Some telemetry may omit command text.

**This case:** `UPDATE TestResults` took 95.921 seconds within the 96.105-second comment save; the preceding reads took milliseconds. The other slow save also spent nearly all its time in `UPDATE TestResults`.

### Step 3 — Find other slow calls to the same database

Edit the inputs at the top. The example searches calls starting on December 28, 2026, between **4:30 AM inclusive and 5:00 AM exclusive Central Standard Time** (10:30–11:00 UTC), lasting more than five seconds.

```kusto
// Inputs: enter the search window in UTC (Z).
let StartUtc = datetime(2026-12-28T10:30:00Z);
let EndUtc = datetime(2026-12-28T11:00:00Z);
let TargetServer = "mcqnrd001ncsqlmi";
let MinimumDurationSeconds = 5.0;
let RowLimit = 50;
let DisplayTimeZone = "America/Chicago";
dependencies
| where timestamp >= StartUtc and timestamp < EndUtc
| where type contains "SQL"
| where target contains TargetServer
| where duration > MinimumDurationSeconds * 1000.0
| extend FinishUtc = timestamp + duration * 1ms
| project
    StartLocal = format_datetime(
        datetime_utc_to_local(timestamp, DisplayTimeZone),
        "yyyy-MM-dd HH:mm:ss.fff"),
    FinishLocal = format_datetime(
        datetime_utc_to_local(FinishUtc, DisplayTimeZone),
        "yyyy-MM-dd HH:mm:ss.fff"),
    name,
    target,
    DurationSeconds = round(duration / 1000.0, 3),
    success,
    operation_Id
| order by DurationSeconds desc
| take RowLimit
```

`StartLocal` and `FinishLocal` are Central time with the default `America/Chicago` setting. Using a named timezone instead of subtracting `6h` handles standard and daylight time for the displayed date. The search inputs remain UTC; December Central time is UTC−6 and summer Central daylight time is UTC−5. See [KQL timezone conversion](https://learn.microsoft.com/en-us/kusto/query/datetime-utc-to-local-function).

For the most recent hour, replace the first two inputs with:

```kusto
let StartUtc = ago(1h);
let EndUtc = now();
```

**Look for:** other affected SQL operations and similar finish times. Copy the full `operation_Id` from an interesting dependency into Step 4. To inspect its command and surrounding dependencies, also run Step 2 with that ID.

**This case:** the results included `UPDATE tr` (241.228 seconds), multiple `INSERT SoftPostResultLogs` calls (about 147 seconds), and the slow comment updates. Several had estimated finish times around 04:48:50–04:48:51 Central. This suggested a shared delay, but did not establish blocking or its cause. `SoftPostResultLogs` is a database table name, not proof of an external Soft API delay.

### Step 4 — Find what triggered an interesting dependency

Use the dependency's `operation_Id`, not its `id`. The request may have started before the dependency, so widen the window accordingly.

```kusto
let StartUtc = datetime(2026-12-28T10:00:00Z);
let EndUtc = datetime(2026-12-28T11:00:00Z);
let OperationId = "e1e2f62f045be9013fbfbb0d579835dc";
let DisplayTimeZone = "America/Chicago";
requests
| where timestamp >= StartUtc and timestamp < EndUtc
| where operation_Id == OperationId
| extend FinishUtc = timestamp + duration * 1ms
| project
    StartLocal = format_datetime(datetime_utc_to_local(timestamp, DisplayTimeZone), "yyyy-MM-dd HH:mm:ss.fff"),
    FinishLocal = format_datetime(datetime_utc_to_local(FinishUtc, DisplayTimeZone), "yyyy-MM-dd HH:mm:ss.fff"),
    name, url,
    DurationSeconds = round(duration / 1000.0, 3),
    resultCode, success,
    RequestId = id, operation_ParentId, operation_Id
| order by StartLocal asc
```

**Look for:** the endpoint and identifiers in its URL. An operation ID groups related telemetry; it does not by itself prove immediate parentage. Compare the SQL dependency's `operation_ParentId` with the request's `RequestId`. Intermediate spans may sit between them.

If no request appears, check the time window and resource scope. Sampling, missing instrumentation, or a background operation can also leave no matching request. Do not conclude there was no caller.

**This case:** the 241-second update correlated with `POST /api/tasklist-steps/270345/complete`, starting 04:44:32.612 Central, lasting 258.978 seconds, and returning HTTP 409. `270345` is a **step ID**, not a tasklist ID. The SQL text revealed `tr` is the alias for `TestResults`; this was tasklist-scoped result processing, not an individual comment save.

### Step 5 — Check exceptions for that operation

```kusto
let StartUtc = datetime(2026-12-28T10:40:00Z);
let EndUtc = datetime(2026-12-28T11:00:00Z);
let OperationId = "e1e2f62f045be9013fbfbb0d579835dc";
let DisplayTimeZone = "America/Chicago";
exceptions
| where timestamp >= StartUtc and timestamp < EndUtc
| where operation_Id == OperationId
| project
    TimeLocal = format_datetime(datetime_utc_to_local(timestamp, DisplayTimeZone), "yyyy-MM-dd HH:mm:ss.fff"),
    type, outerMessage, innermostMessage, details, operation_Id
| order by TimeLocal asc
```

**Look for:** the actual error explaining the response. Expand `details` if needed. No rows means no matching exception telemetry was returned, not that the application encountered no error.

**This case:** the user confirmed this query returned **no exceptions**. The reason for HTTP 409 remains unconfirmed.

### Step 6 — Check application log messages

```kusto
let StartUtc = datetime(2026-12-28T10:40:00Z);
let EndUtc = datetime(2026-12-28T11:00:00Z);
let OperationId = "e1e2f62f045be9013fbfbb0d579835dc";
let DisplayTimeZone = "America/Chicago";
traces
| where timestamp >= StartUtc and timestamp < EndUtc
| where operation_Id == OperationId
| project
    TimeLocal = format_datetime(datetime_utc_to_local(timestamp, DisplayTimeZone), "yyyy-MM-dd HH:mm:ss.fff"),
    severityLevel, message, operation_Id
| order by TimeLocal asc
```

**Look for:** warnings or errors in context, not just the presence of a log line. A warning and an unsuccessful request can coincide without one causing the other.

**This case:** one warning appeared at 04:48:51.225 Central:

> HHH000502: The [lastTasklistStep] property of the [edu.mayo.lpea.small_custom_apps.nerds.model.Tasklist] entity was modified, but it won't be updated because the property is immutable.

Local source inspection explains the warning:

- `Tasklist.java` maps `lastTasklistStepId` as writable, but the object relationship `lastTasklistStep` as `insertable = false, updatable = false`.
- `BaseTasklistStepService.java` changes both fields during completion.
- Hibernate can warn about the read-only relationship while the separate writable ID field can still persist the column. The warning alone does not show a failed save, a database lock, or the cause of 409.

## Investigation checkpoint — December 28, 2026

Investigation is paused here. This is evidence from supplied telemetry and local source, not a confirmed root-cause analysis. The local checkout has not been verified against the production deployment version.

| Finding | Status |
| --- | --- |
| Two comment saves took about 84 and 96 seconds, returning 200 | Confirmed in supplied telemetry |
| Nearly all their elapsed time was in SQL `UPDATE TestResults` calls | Confirmed in supplied telemetry |
| A separate tasklist-step completion contained a 241.228-second `UPDATE tr` | Confirmed by operation correlation |
| That completion request returned 409 after 258.978 seconds | Confirmed; reason not established |
| Multiple SQL calls were slow in the same period | Confirmed; shared finish-time pattern is suggestive, not proof of blocking |
| Exception query for the completion request | No rows returned |
| Hibernate immutable-property warning | Explained by local mapping and setter usage; not established as incident cause |
| SQL lock blocker, resource bottleneck, or execution-plan problem | Not established |
| TotalQC loading delay shares the same cause | Not established |

### Source matches for the tasklist update

- `TasklistStepController.java`: completion endpoint delegates to the step service.
- `ReviewService.java`: one completion flow calls result processing, followed by step completion and file handling.
- `ResultService.java`: `processTestResultsForTLCompletion` calls the matching repository update.
- `TestResultRepository.java`: `updateResultTypeFromDecisionTypeWithUser` contains the matching `UPDATE tr` statement. It updates eligible results on passed plates for one tasklist, including result-type decisions and conditional JSON final-result clearing.

### When resuming

1. Run Step 2 with the completion operation ID and inspect dependencies immediately after `UPDATE tr`; alternatively open its end-to-end transaction timeline. Failed later calls may help explain 409, but that remains separate from the SQL delay.
2. If application telemetry cannot explain the SQL duration, ask the database team to check retained historical waits, blocking evidence, resource metrics, and query performance around **04:40–04:50 Central / 10:40–10:50 UTC**. The strongest observed cluster is around 04:44–04:49 Central. Current session views cannot prove a past blocker.
3. Investigate TotalQC separately after identifying its actual loading endpoint or URL. Do not assume this SQL event explains that symptom.

Do not rerun the update, change mappings, kill sessions, or retry step completion merely to reproduce the incident. A successful SQL dependency does not prove transaction commit; HTTP 409 does not prove all changes rolled back.

## How to read the queries

| Syntax | Meaning |
| --- | --- |
| `let` | Define a reusable named input; terminate each definition with `;` |
| `\|` | Pass results to the next query step |
| `where` | Filter rows |
| `contains` | Match text containing the supplied substring, case-insensitively |
| `extend` | Add a calculated column |
| `project` | Select, rename, or calculate output columns |
| `duration / 1000.0` | Convert this table's duration from milliseconds to seconds |
| `duration * 1ms` | Convert the numeric duration into a time interval |
| `timestamp + duration * 1ms` | Calculate finish time from start time plus elapsed duration |
| `format_datetime(..., "yyyy-MM-dd HH:mm:ss.fff")` | Display a timestamp as text including milliseconds |
| `round(..., 3)` | Round displayed seconds to three decimal places |
| `order by ... desc` | Sort longest duration first |
| `take RowLimit` | Return at most the configured number of rows |

Do not add `round(duration / 1000.0, 3)` directly to a timestamp: it is a number, not a time interval. Calculate the finish using the original duration; round only for display. See [KQL datetime/timespan arithmetic](https://learn.microsoft.com/en-us/kusto/query/datetime-timespan-arithmetic).

## Interpreting results for a ticket

- The time filter selects **start times**, not every call that overlapped the window. Widen the window if a call may have started earlier.
- `success = true` means the call was recorded as successful, not that it was fast.
- `operation_Id` helps locate the related request and its other dependencies.
- Different start times but similar finish times can suggest a shared wait clearing. They do **not** prove locking or identify a blocking session.
- The longest SQL call may be waiting too; it is not automatically the cause.
- This is application-side telemetry, not a database blocking report. Sampling and collection gaps can omit calls.
- The query only reads telemetry; it does not execute the SQL commands shown in the results.
