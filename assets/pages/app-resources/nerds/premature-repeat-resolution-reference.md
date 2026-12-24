# Initial Results Upload Blocked by a Premature Repeat Decision

## Incident and reported resolution

Sample **10427088269** could not receive its initial results because a Repeat decision had been recorded first on tasklist **AEM1222260924**. The lab confirmed that the decision should be cleared for this sample only, initials uploaded, and the sample then sent for repeat again.

The operator and a fellow developer reported making two corrections:

1. Cleared `DecisionType`, `DecisionTypeBy`, and `DecisionTypeDate` on `TasklistSpecimens` row **2796783**.
2. Restored the nine affected `OrderedTests` to **In Review** (`WorkflowStatusId = 6` in this environment) and reattached them to tasklist **26741** through `ActiveTasklistId`.

This document records the queries and explains the reported correction. **No SQL was executed to prepare this document.** The operator reported the ticket resolved; a separate lab confirmation of the subsequent initial upload and repeat processing was not included in the supplied notes.

> Historical reference, not a script to rerun. These IDs and workflow values are incident-specific. Once the lab resumes processing, the state may legitimately change again. Do not overwrite that newer state with the values below.

The correct table name is **`TasklistSpecimens`**; `TasklistSpecimes` in the original summary was a typo.

## Key identifiers

| Identifier | Value | Meaning |
|---|---|---|
| Sample barcode / Soft specimen ID | `10427088269` | Lab-facing identifier used to find the sample |
| Tasklist filename | `AEM1222260924` | Lab-facing tasklist name |
| Tasklist ID | `26741` | Internal database ID of that tasklist |
| Tasklist specimen ID | `2796783` | This sample's specific record on a tasklist plate |
| Nerds test ID | `7` | AEM CBA assay grouping used to select the affected tests |
| Workflow status ID | `6` | In Review, as confirmed for this incident/environment |
| Affected ordered-test IDs | `47859715`, `47859856`, `47860047`, `47860448`, `47860450`, `47860453`, `47860455`, `47860949`, `47860952` | The nine test orders included in the correction |

## Why both corrections were needed

The decision and the ordered-test workflow are separate pieces of state:

- **`TasklistSpecimens.DecisionType`, `DecisionTypeBy`, and `DecisionTypeDate`** record the decision, who made it, and when it was made for the sample's tasklist occurrence. We set **all three to `NULL`**: clearing `DecisionType` removes the `Repeat` decision that blocks initial uploads, while clearing `DecisionTypeBy` and `DecisionTypeDate` removes the attribution and timestamp associated with that cleared decision.
- **`OrderedTests.WorkflowStatusId`** records where each test order is in the workflow. Restoring In Review puts these orders back into the review stage.
- **`OrderedTests.ActiveTasklistId`** identifies the tasklist currently handling each order. Restoring `26741` reconnects these orders to the intended tasklist. The inspected repeat-file lookup uses this association.

Think of the tasklist decision as a sign on the sample's folder, and the ordered-test state as its entries in the work queue. Removing the premature "Repeat" sign opens the upload gate; restoring In Review and the tasklist link puts the work back in the right queue.

Clearing the decision alone does not restore those workflow links. This is the additional correction supplied by the fellow developer, beyond the earlier decision-only proposal.

The reported changes did **not** delete the specimen, tasklist, or test results, and did not change dilution settings. They also did not themselves upload initials or perform the later repeat. Those are subsequent application/lab actions.

## 1. Locate the sample's exact tasklist-specimen record

```sql
SELECT ts.*
FROM dbo.Tasklists AS tl
JOIN dbo.TasklistPlates AS tpl
    ON tl.TasklistId = tpl.TasklistId
JOIN dbo.TasklistSpecimens AS ts
    ON tpl.TasklistPlateId = ts.TasklistPlateId
WHERE tl.TlFileName = 'AEM1222260924'
  AND ts.Barcode = '10427088269';
```

**Read-only.** Traverses `Tasklists → TasklistPlates → TasklistSpecimens`. A tasklist contains plates, and each plate contains specimen records.

Filtering by **both** tasklist and sample avoids selecting another assay/run for the same sample. `ts.*` returns only the specimen-record columns, even though the query joins three tables. The identified row for this incident was `TasklistSpecimenId = 2796783`.

Review the ID, decision, decision attribution/date, override, and dilution fields before considering a correction. Do not assume every sample has only one tasklist occurrence.

## 2. Examine the tasklist specimen's history

```sql
SELECT tlsh.*
FROM dbo.TasklistSpecimensHistory AS tlsh
WHERE tlsh.TasklistSpecimenId = 2796783;
```

**Read-only.** Retrieves retained historical versions of this record from its SQL Server temporal history table. These versions help compare earlier decisions, attribution, dates, and other field values.

The history table is not the current row and is not necessarily a business-event log. One historical version can reflect changes to several columns; it does not by itself prove which UI action was used. Read the current `TasklistSpecimens` row alongside it. The query as written does not guarantee chronological order; where available, order by temporal columns such as `SysStartTime` to inspect the sequence.

**Do not edit or delete history to remove a decision.** The correction belongs on the current row; history preserves the prior state.

## 3. Identify the affected test orders by sample and assay

First, find the assay ID from the confirmed tasklist instead of assuming that it is `7`:

```sql
SELECT tl.TasklistId,
       tl.TlFileName,
       tl.NerdsTestId,
       nt.NerdsTestName
FROM dbo.Tasklists AS tl
JOIN dbo.NerdsTests AS nt
    ON nt.NerdsTestId = tl.NerdsTestId
WHERE tl.TlFileName = 'AEM1222260924';
```

**Read-only.** `Tasklists.NerdsTestId` identifies the assay associated with the tasklist; joining `NerdsTests` gives its readable name. For this incident, the identified values were **`NerdsTestId = 7`**, **AEM CBA**, and **`TasklistId = 26741`**. Verify the returned tasklist and assay before continuing.

Use the returned `NerdsTestId` in the ordered-test query below. The literal `7` is specific to this incident, not a value to assume for other tasklists:

```sql
SELECT ot.*
FROM dbo.Specimens AS s
JOIN dbo.OrderedTests AS ot
    ON s.SpecimenId = ot.SpecimenId
JOIN dbo.Tests AS t
    ON ot.TestId = t.TestId
WHERE s.SoftSpecimenId = '10427088269'
  AND t.NerdsTestId = 7;
```

**Read-only.** Finds the sample, its ordered tests, and the test definitions belonging to AEM CBA (`NerdsTestId = 7`). `ot.*` returns the ordered-test records, including workflow and active-tasklist fields.

This assay filter matters because the same sample has other tests that must not be changed. The nine IDs listed above were the explicit scope used for this incident's update.

This query selects by **sample and assay**, not by the tasklist-specimen mapping. For a future incident, reconcile the returned orders with the intended tasklist and history before updating them; do not assume the returned count is always nine.

## 4. Resolve the tasklist name to its internal ID

```sql
SELECT t.*
FROM dbo.Tasklists AS t
WHERE t.TlFileName = 'AEM1222260924';
```

**Read-only.** Retrieves the tasklist record. Its `TasklistId` was **26741**, the value used to restore `OrderedTests.ActiveTasklistId`. The filename is for identifying the tasklist; the numeric ID is the database relationship key.

## 5. Clear the premature decision on the current specimen row

The following SQL expresses the three-field change the operator reported. It is reconstructed from the description, **not claimed to be the exact statement used**:

```sql
-- HISTORICAL WRITE EXAMPLE — do not rerun against current production state.
UPDATE dbo.TasklistSpecimens
SET DecisionType = NULL,
    DecisionTypeBy = NULL,
    DecisionTypeDate = NULL
WHERE TasklistSpecimenId = 2796783;
```

- `DecisionType = NULL` removes the premature Repeat decision that blocked initials.
- `DecisionTypeBy = NULL` removes attribution attached to that cleared decision.
- `DecisionTypeDate = NULL` removes its decision timestamp.

`NULL` means no value; it is not an empty string and not the text `'NULL'`. Clearing attribution/date keeps them consistent with the absence of a current decision. The previous values belong in history.

The expected scope at the time of correction was **one row**. No clearing of `DecisionTypeOverride` was reported or needed for the observed null override.

### Decision types: application enum versus stored values

`DecisionType` is a **Java enum stored as text**, not a numeric lookup-table ID. The local application defines `ResultDecisionType` and maps it with `@Enumerated(EnumType.STRING)`, so the database stores names such as `Repeat` and `Report`.

A subsequent read-only inspection of `nerds-prod` confirmed that `TasklistSpecimens.DecisionType` and `DecisionTypeOverride` are nullable `varchar(50)` columns with no foreign keys. No check constraint referencing `DecisionType` was returned. Do not assume the database will enforce the Java enum when using direct SQL.

The inspected local `ResultDecisionType` enum defines these ten values:

```text
Report
Repeat
RepeatFailQC
CReview
SReview
LReview
TNP
QNS
Hold
Omit
```

Use this read-only query to list the distinct decision values stored in the current tasklist-specimen rows:

```sql
SELECT DISTINCT DecisionType
FROM dbo.TasklistSpecimens
ORDER BY DecisionType;
```

At the time of that inspection, the query found SQL `NULL` and these eight non-null values: `CReview`, `Hold`, `Omit`, `QNS`, `Repeat`, `RepeatFailQC`, `Report`, and `SReview`. `LReview` and `TNP` were defined in the local enum but were not present in the current rows inspected.

**Observed database values are not the complete definition of allowed application values.** This query excludes temporal history, its results can change over time, and the deployed application version may differ from the local source.

**SQL `NULL` is not an enum member:** it means no decision is currently recorded. Clearing the premature decision therefore uses `NULL`, not a replacement decision such as `Report`.

## 6. Restore the affected orders to In Review on the original tasklist

This is the supplied update, formatted for readability:

```sql
-- HISTORICAL WRITE EXAMPLE — do not rerun against current production state.
UPDATE dbo.OrderedTests
SET WorkflowStatusId = 6,
    ActiveTasklistId = 26741
WHERE OrderedTestId IN (
    47859715,
    47859856,
    47860047,
    47860448,
    47860450,
    47860453,
    47860455,
    47860949,
    47860952
);
```

**Writes data.** Restores the review workflow and active-tasklist relationship for exactly the listed order IDs. The expected scope at the time was **nine rows**. It does not update every order on the sample or every specimen on the tasklist.

Do not treat `6` as a universal status constant across databases. For future work, verify the lookup before using a numeric status ID. This additional read-only query is a suggested check, not one reported as executed:

```sql
SELECT WorkflowStatusId, WorkflowStatusName
FROM dbo.WorkflowStatus
WHERE WorkflowStatusId = 6;
```

## 7. Inspect the current specimen record after the correction

```sql
SELECT ts.*
FROM dbo.TasklistSpecimens AS ts
WHERE ts.TasklistSpecimenId = 2796783;
```

**Read-only.** Immediately after the correction and before the lab reapplied Repeat, the three decision fields should have been null.

For completeness, the following is an **additional suggested verification query**, not a claim about what was run:

```sql
SELECT ot.OrderedTestId,
       ot.TestCode,
       ot.WorkflowStatusId,
       ws.WorkflowStatusName,
       ot.ActiveTasklistId
FROM dbo.OrderedTests AS ot
LEFT JOIN dbo.WorkflowStatus AS ws
    ON ws.WorkflowStatusId = ot.WorkflowStatusId
WHERE ot.OrderedTestId IN (
    47859715, 47859856, 47860047,
    47860448, 47860450, 47860453,
    47860455, 47860949, 47860952
)
ORDER BY ot.OrderedTestId;
```

Immediately after the correction, expect nine rows in Review with `ActiveTasklistId = 26741`. After the lab uploads initials and reapplies Repeat, different workflow values may be correct. Verification must account for **when** it is performed.

## Operational lessons for future tickets

1. Confirm the sample, assay, tasklist, and intended sequence with the lab before changing data.
2. Use tasklist/sample joins and history to establish the exact scope and prior state.
3. Check both the decision and the associated ordered-test workflow/tasklist links; these are not one field or one automatic undo.
4. Review and execute any future correction in a guarded transaction with before/after evidence, row-count checks, and the team's normal change authorization. The historical UPDATE examples above have no transaction or live-state guards and are not reusable recovery scripts.
5. Preserve the ticket and audit evidence. The supplied updates do not explicitly set `LastUpdateUser` or `LastUpdateDate`; direct SQL bypasses application-layer audit callbacks, so do not assume those fields were refreshed. Follow the team's audit requirements for future changes rather than silently rewriting this incident's history.
6. Have the lab verify initial results actually uploaded, then reapply the intended repeat and verify scheduling. Database preparation alone does not perform those actions.

## Relationship to the earlier proposal

The earlier decision-only recovery note and rollback-default SQL (not included in this dashboard) were prepared before this developer-guided correction. They intentionally did not restore the ordered-test workflow or active-tasklist links.

**This document records the subsequently reported resolution. Do not rerun the earlier SQL against the corrected sample.** Its old-state guards should fail after the reported changes; that is expected, not a reason to remove them.
