# NERDS Production Error Investigation

## 1. Open the service

Open [Azure Application Insights](https://portal.azure.com/#browse/Microsoft.Insights%2Fcomponents), include **Cloud DMZ Prod - S** in the subscription filter, and search:

```plaintext
cad-prod-nerds
```

| Service | Application name |
| --- | --- |
| Backend API | `cad-prod-nerdsapi-v3` |
| SOFT | `cad-prod-nerdssoft-v3` |
| Function App | `cad-prod-nerds-fn-v3` |
| UI hosting | `cad-prod-nerdsui-v3` |

Alternatively, open [Azure App Services](https://portal.azure.com/#browse/Microsoft.Web%2Fsites), use the same subscription and search, then select the app > **Application Insights** > connected resource. For a failed API call from the UI, investigate the API.

## 2. Find the failed request

In the **Application Insights resource**, open **Monitoring > Logs > KQL mode**. Do not use the Web App's Logs page.

Run the entire block. Set `endpoint` to a URL fragment (for example, `/api/specimen/`), or leave it empty for all endpoints. Remove `| where success == false` to include successful requests.

```kusto
let startTime = ago(24h);
let endTime = now();
let endpoint = "";
requests
| where timestamp >= startTime and timestamp < endTime
| where success == false
| where isempty(endpoint) or url contains endpoint
| project timestamp, cloud_RoleName, name, url, resultCode, duration, operation_Id
| order by timestamp desc
| take 200
```

Match the timestamp, method, and URL to the ticket, then copy **`operation_Id`**. This is the correlation ID, not a specimen ID.

All queries default to the last 24 hours. For an older incident, replace `ago(24h)` and `now()` with UTC `datetime(...)` values in **each query**. Ensure the portal time range covers the incident or uses **Set in query**.

## 3. Read the exception and logs

Replace `PASTE_OPERATION_ID_HERE` in each block with the request's `operation_Id`.

### Exception and stack trace

```kusto
let startTime = ago(24h);
let endTime = now();
let operationId = "PASTE_OPERATION_ID_HERE";
exceptions
| where timestamp >= startTime and timestamp < endTime
| where operation_Id == operationId
| project timestamp, type, outerMessage, innermostMessage, details
| order by timestamp asc
```

Expand **details** to find the application class, method, and line number. Compare with the deployed code version.

### Application logs

```kusto
let startTime = ago(24h);
let endTime = now();
let operationId = "PASTE_OPERATION_ID_HERE";
traces
| where timestamp >= startTime and timestamp < endTime
| where operation_Id == operationId
| project timestamp, severityLevel, message, customDimensions
| order by timestamp asc
```

Check logs before and after the failure. A failed request may have traces without a captured exception.

## Alternative: Search without KQL

1. In the same Application Insights resource, open **Investigate > Search**.
2. Set the incident time range (check **Local Time**) and **View as: Individual items**.
3. Set **Event types: Request**. For a known HTTP 500, add **Request Response Code = 500**; otherwise leave the response-code filter unset.
4. In the main search field, enter a URL fragment such as the one below, optionally followed by the identifier from the ticket.

```plaintext
api/specimen/
```

5. Open a matching request under **Individual items** to inspect its details and correlated telemetry. Use **View in Logs** to continue with KQL.

To search logs directly, switch **Event types** to **Exception** or **Trace** and remove the response-code filter. The Search field takes text, not KQL.

## Quick troubleshooting

- **Cannot resolve `requests`:** open Logs on the connected **Application Insights** resource, not the Web App or Log Analytics workspace. These queries use the Application Insights schema.
- **No results:** confirm the service and time range, remove restrictive filters, and verify the operation ID. Sampling or missing telemetry can leave gaps; no results do not prove success.
- **Sharing evidence:** use approved support channels and omit credentials, request bodies, and unrelated patient information.
