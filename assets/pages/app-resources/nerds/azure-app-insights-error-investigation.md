# NERDS Production Error Investigation

Use this guide to investigate production tickets for the NERDS API, UI, SOFT service, and Function App. Follow a failed request to its exceptions, application logs, and downstream calls. All queries below are read-only; they do not replay requests or modify production data.

## 1. Identify the affected service

Record the user's action, incident time and timezone, affected environment, and endpoint if known. Do not repeat a production write operation merely to reproduce an error without approval.

Open [Azure App Services](https://portal.azure.com/#browse/Microsoft.Web%2Fsites). Include **Cloud DMZ Prod - S** in the subscription filter, then paste this into the application list filter:

```plaintext
cad-prod-nerds
```

| Application | Component |
| --- | --- |
| `cad-prod-nerds-fn-v3` | Function App |
| `cad-prod-nerdsapi-v3` | Backend API |
| `cad-prod-nerdssoft-v3` | SOFT service |
| `cad-prod-nerdsui-v3` | UI hosting |

A browser error calling the API points toward API telemetry even if the user saw it in the UI. UI hosting logs do not automatically contain browser-side JavaScript exceptions.

### Production API shortcuts

- [API Application Insights](https://portal.azure.com/#resource/subscriptions/84358170-76bc-4f7e-8d30-9f473404039f/resourceGroups/cad-g-p-cadnc-appgrp-rg/providers/Microsoft.Insights/components/cad-prod-nerdsapi-v3/overview)
- [API App Service](https://portal.azure.com/#resource/subscriptions/84358170-76bc-4f7e-8d30-9f473404039f/resourceGroups/cad-g-p-cadnc-appgrp-rg/providers/Microsoft.Web/sites/cad-prod-nerdsapi-v3/overview)

| Setting | Value |
| --- | --- |
| Subscription | `Cloud DMZ Prod - S` |
| Resource group | `cad-g-p-cadnc-appgrp-rg` |
| API resource name | `cad-prod-nerdsapi-v3` |

These portal shortcuts are based on the supplied resource identifiers and have not been browser-verified. If a link fails, open the [Azure portal](https://portal.azure.com/), sign in to the Mayo Clinic directory, and find the resource by name. The App Service and Application Insights share a name but are separate resources: one hosts the application, the other provides telemetry access.

## 2. Open historical application logs

1. Select the affected App Service.
2. Open **Application Insights** and follow its connected resource link. Do not assume all services use the API's telemetry resource.
3. Open **Monitoring > Logs** in Application Insights.
4. Close the query hub if needed and select **KQL mode**.
5. Use **Time range: Set in query**, if available, or a portal time range covering the incident.

**Activity log** records resource-management events, not application exceptions. **Log stream** shows available live server/application output, not historical KQL results. Its availability depends on logging configuration. For live Function App investigation, **Live Metrics** is another option. See [App Service logs](https://learn.microsoft.com/en-us/azure/app-service/troubleshoot-diagnostic-logs) and [Functions streaming logs](https://learn.microsoft.com/en-us/azure/azure-functions/streaming-logs).

The following queries use Application Insights table and column names. If Azure reports that a table does not exist, see **Workspace naming** below.

## 3. Find the request

Paste the entire block and run it. It defaults to the last 24 hours and all endpoints. Set `endpoint` to a path such as `/api/specialist/slide-sign-out` to narrow the results. Set `role` only when you know the actual `cloud_RoleName`; it need not match the App Service name.

```kusto
let startTime = ago(24h);
let endTime = now();
let endpoint = "";
let role = "";
requests
| where timestamp >= startTime and timestamp < endTime
| where isempty(endpoint) or url contains endpoint
| where isempty(role) or cloud_RoleName == role
| project timestamp, cloud_RoleName, name, url, resultCode, success, duration, operation_Id, id
| order by timestamp desc
| take 200
```

For a historical ticket, replace the first two declarations with the incident's UTC window. For example:

```kusto
let startTime = datetime(2026-12-22T20:00:00Z);
let endTime = datetime(2026-12-22T22:00:00Z);
```

Keep both successful and failed requests initially. A successful `OPTIONS` request does not prove the corresponding `POST` succeeded. To show failures only, insert `| where success == false` before `project`.

| Field | Interpretation |
| --- | --- |
| `timestamp` | Match the user's attempt, accounting for timezone. Explicit `Z` timestamps in these queries are UTC. |
| `name` / `url` | Confirm the request method and endpoint. |
| `resultCode` / `success` | Inspect the recorded response; `500` indicates a server error. |
| `operation_Id` | Copy this value to correlate telemetry. |
| `id` | Identifies this request span within the operation. |

An **operation ID is not a specimen ID**. Time and endpoint alone do not establish which specimen was involved. Confirm using authorized correlated evidence. The 200-row limit is for triage, not an incident count; narrow the window or increase it if needed.

## 4. Inspect exceptions and the stack trace

Copy the failed request's `operation_Id` into `operationId`. Update the time window to include the request. Each query block is self-contained; declarations do not carry over between runs.

```kusto
let startTime = ago(24h);
let endTime = now();
let operationId = "PASTE_OPERATION_ID_HERE";
exceptions
| where timestamp >= startTime and timestamp < endTime
| where operation_Id == operationId
| project timestamp, cloud_RoleName, operation_Id, type, outerMessage, innermostMessage, details
| order by timestamp asc
```

Expand a result row, then `details` and its array entries. Find the first relevant application class, method, and line number rather than starting with framework stack frames. Match source code to the **deployed revision**, not merely the current local branch.

For example, a message that `TestResult.getTasklistSpecimenId()` returned null during `Long.longValue()` identifies a null-unboxing failure. It does not explain why the value was null or authorize a database correction.

## 5. Inspect correlated application logs

```kusto
let startTime = ago(24h);
let endTime = now();
let operationId = "PASTE_OPERATION_ID_HERE";
traces
| where timestamp >= startTime and timestamp < endTime
| where operation_Id == operationId
| project timestamp, cloud_RoleName, severityLevel, message, customDimensions
| order by timestamp asc
```

Look for context before and after the failure. IDs and request bodies are available only if instrumentation captured them. Logs may contain sensitive information; copy only the minimum necessary evidence into an approved ticket.

## 6. Inspect downstream calls

```kusto
let startTime = ago(24h);
let endTime = now();
let operationId = "PASTE_OPERATION_ID_HERE";
dependencies
| where timestamp >= startTime and timestamp < endTime
| where operation_Id == operationId
| project timestamp, cloud_RoleName, type, target, name, resultCode, success, duration, id, operation_ParentId
| order by timestamp asc
```

Inspect recorded database and HTTP calls. A failed dependency is evidence to investigate, not automatically the root cause. Correlation can be incomplete or extend beyond the selected resource. See Microsoft's [transaction investigation guide](https://learn.microsoft.com/en-us/azure/azure-monitor/app/failures-performance-transactions).

## When the endpoint is unknown

### Recent exceptions

```kusto
exceptions
| where timestamp >= ago(24h)
| project timestamp, cloud_RoleName, operation_Id, type, outerMessage, innermostMessage, details
| order by timestamp desc
| take 100
```

### Recent warning and error traces

```kusto
traces
| where timestamp >= ago(24h)
| where severityLevel >= 2
| project timestamp, cloud_RoleName, operation_Id, severityLevel, message
| order by timestamp desc
| take 100
```

If several apps share the resource, identify the relevant `cloud_RoleName` and filter by it. These queries search only the selected scope.

## If results are empty

1. Confirm the selected service, environment, directory, subscription, and connected Application Insights resource.
2. Check query dates, UTC conversion, and the portal time filter. Use the same incident window in all queries.
3. Copy the operation ID directly from the request row; remove accidental spaces.
4. Widen the window or remove the endpoint/failure filter.
5. Try traces when no exception exists. A failed request does not guarantee captured exception telemetry.
6. Consider retention, sampling, instrumentation gaps, and telemetry arriving in a different resource. Empty results do not prove success.

### Workspace naming

Application Insights and Log Analytics use different table **and column** names. For the queries above, return to the Application Insights resource. If working directly in a workspace, use its schema instead. [Microsoft telemetry data model](https://learn.microsoft.com/en-us/azure/azure-monitor/app/data-model-complete)

| Application Insights | Log Analytics workspace |
| --- | --- |
| `requests` / `exceptions` / `traces` / `dependencies` | `AppRequests` / `AppExceptions` / `AppTraces` / `AppDependencies` |
| `timestamp` / `operation_Id` | `TimeGenerated` / `OperationId` |
| `cloud_RoleName` / `operation_ParentId` | `AppRoleName` / `ParentId` |
| `name` / `url` / `id` | `Name` / `Url` / `Id` |
| `resultCode` / `success` / `duration` | `ResultCode` / `Success` / `DurationMs` |
| `type` in exceptions / dependencies | `ExceptionType` / `DependencyType` |
| `outerMessage` / `innermostMessage` / `details` | `OuterMessage` / `InnermostMessage` / `Details` |
| `severityLevel` / `message` / `customDimensions` | `SeverityLevel` / `Message` / `Properties` |
| `target` | `Target` |

## Ticket handoff

Paste this template into the approved ticket and fill in confirmed evidence. Do not include access tokens, credentials, full request bodies, or unrelated patient information.

```plaintext
Environment and affected service:
User action / endpoint and method:
Reported incident time and timezone:
Matched request time (UTC):
Application Insights resource:
Response code / success:
Operation ID / request ID:
Exception type and message:
Relevant application stack frame(s):
Deployed version / source revision:
Correlated trace or dependency evidence:
Confirmed findings:
Hypothesis and evidence still needed:
Proposed corrective action and required approval:
Verification performed / outcome:
```

Separate diagnosis from remediation. A log query does not authorize data edits, restarts, or deployments. After an approved fix, verify the affected workflow and inspect new telemetry before closing the ticket.
