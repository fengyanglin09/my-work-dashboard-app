# Premature Repeat Decision Recovery

Use this reference when the lab confirms that a premature Repeat decision must be cleared so initials can be uploaded, then repeat processing reapplied. This is not a general reset for every upload failure.

> **Review mode still writes data:** `@mode = 'review'` performs updates and then rolls them back. Use the read-only checks first, and obtain the required approval before running either correction.

## Quick workflow

1. Confirm the **tasklist filename, specimen barcodes, assay, and intended correction** with the caller. Coordinate a pause in processing for those specimens.
2. Verify the **server connection and active database** in DBeaver. A connection named NERDS_LOCAL can still have the wrong database selected.
3. Inspect current tasklist specimens and history using the read-only queries below. Confirm the exact rows and expected order count before using either script.
4. Run the applicable script as **one complete batch**, with `@mode = 'review'`. Review BEFORE, AFTER, outcome, and FINAL STATE. This is a real UPDATE followed by rollback, not a read-only preview.
5. For an authorized correction, change only the reviewed inputs and `@mode = 'update'`, rerun, and retain the committed output in the ticket. Do not rerun historical corrections against newer processing.
6. If both corrections are needed, complete and verify both before the lab resumes. They are **separate transactions**: a failure in one does not undo the other.
7. Have the lab upload initials, verify results, then reapply the intended repeat through the application. These SQL scripts do not perform those steps.

## Choose the correction

| Script below | Changes | Does not change |
| --- | --- | --- |
| A. Clear the premature decision | Sets `DecisionType`, `DecisionTypeBy`, and `DecisionTypeDate` to `NULL` on selected occurrences | `OrderedTests`, `DecisionTypeOverride` |
| B. Restore ordered-test workflow | Sets `WorkflowStatusId` and `ActiveTasklistId` on selected orders | Tasklist decisions, results, dilutions |

**Why two scripts?** The decision is the instruction on a sample's tasklist occurrence; the order workflow is its position and assignment in the work queue. Clearing the instruction does not restore the queue assignment.

`ActiveTasklistId` identifies the tasklist currently handling an order, not all historical tasklists associated with it. Existing ordered tests can be reused for repeat processing. Select orders through tasklist-specimen mappings, not only barcode plus assay.

## Before running

The scripts below use **local practice defaults**, not the resolved production incident:

| Input | Local default |
| --- | --- |
| Database | `nerds-local` |
| Tasklist filename | `AEM0910261518` |
| Specimen barcodes | `70003261269`, `70003261270` |
| Existing decision to clear | `Repeat` |
| Target workflow status | `Review` |

Earlier local inspection found two Repeat occurrences and 18 distinct mapped orders, initially New (1) with no active tasklist. Target Review was 6; tasklist ID was 231034. **Recheck current data; these are not disposable fixtures.**

For another ticket, verify the server and replace the `USE` database, filename, barcodes, and desired status/decision. Use one parenthesized value per distinct barcode. The decision variable filters the **existing** decision to clear; it is not the replacement value.

### Limits and precautions

- **Scope:** these scripts do not enforce expected row counts, reject every missing barcode, verify all current workflow states, or freeze all related associations. Review duplicate tasklist occurrences explicitly. Unexpected or empty output is not proof of success.
- **Order status:** script B updates every selected order, including Cancelled or NonOrderedTest orders. Stop if the selected orders differ from the approved scope.
- **Audit:** follow the team's approval and audit process. Neither script sets `LastUpdateUser` or `LastUpdateDate`; direct SQL bypasses application callbacks. Do not edit history.
- **Locks:** coordinate with the lab. Locks may block application work; do not leave a transaction open while discussing results.

## Read-only checks

Run this separately before either correction. Set the tasklist and barcodes for the actual ticket.

```sql
SELECT CONVERT(nvarchar(128), SERVERPROPERTY('ServerName')) AS ServerName,
       DB_NAME() AS CurrentDatabase,
       @@TRANCOUNT AS OpenTransactionCount;

SELECT tl.TasklistId, tl.TlFileName, tl.NerdsTestId,
       ts.TasklistSpecimenId, ts.SpecimenId, ts.Barcode,
       ts.DecisionType, ts.DecisionTypeBy, ts.DecisionTypeDate,
       ts.DecisionTypeOverride
FROM dbo.Tasklists AS tl
JOIN dbo.TasklistPlates AS tp
    ON tp.TasklistId = tl.TasklistId
JOIN dbo.TasklistSpecimens AS ts
    ON ts.TasklistPlateId = tp.TasklistPlateId
WHERE tl.TlFileName = 'AEM0910261518'
  AND ts.Barcode IN ('70003261269', '70003261270')
ORDER BY ts.Barcode, ts.TasklistSpecimenId;

SELECT WorkflowStatusId, WorkflowStatusName
FROM dbo.WorkflowStatus
WHERE WorkflowStatusName = 'Review';
```

### Matching ordered tests

Use this read-only query to inspect the orders selected by the same mapping-first rule used in script B. Replace the local tasklist and barcodes for the actual ticket.

```sql
/*
Returns the barcode and all matching dbo.OrderedTests columns for
barcodes '70003261269' and '70003261270' in tasklist 'AEM0910261518'.

For each matching tasklist specimen, use mapped OrderedTestIds when
mapping rows exist; otherwise use its non-NULL direct OrderedTestId.

UNION removes duplicate (OrderedTestId, Barcode) pairs. An order linked
to both barcodes appears once per barcode, assuming OrderedTestId is unique.
Rows do not distinguish specimens sharing the same barcode and order.
No output order is guaranteed without ORDER BY.
*/
;WITH TargetSpecimens AS (
    SELECT ts.TasklistSpecimenId,
           ts.OrderedTestId,
           ts.Barcode
    FROM dbo.Tasklists AS tl
    JOIN dbo.TasklistPlates AS tp
        ON tp.TasklistId = tl.TasklistId
    JOIN dbo.TasklistSpecimens AS ts
        ON ts.TasklistPlateId = tp.TasklistPlateId
    WHERE tl.TlFileName = 'AEM0910261518'
      AND ts.Barcode IN ('70003261269', '70003261270')
),
TargetOrderIds AS (
    -- Use mapped orders when mappings exist.
    SELECT m.OrderedTestId, ts.Barcode
    FROM TargetSpecimens AS ts
    JOIN dbo.TasklistSpecimenOrderedTestMaps AS m
        ON m.TasklistSpecimenId = ts.TasklistSpecimenId

    UNION

    -- Otherwise, fall back to the direct order link.
    SELECT ts.OrderedTestId, ts.Barcode
    FROM TargetSpecimens AS ts
    WHERE ts.OrderedTestId IS NOT NULL
      AND NOT EXISTS (
          SELECT 1
          FROM dbo.TasklistSpecimenOrderedTestMaps AS m
          WHERE m.TasklistSpecimenId = ts.TasklistSpecimenId
      )
)
SELECT ids.Barcode, ot.*
FROM TargetOrderIds AS ids
JOIN dbo.OrderedTests AS ot
    ON ot.OrderedTestId = ids.OrderedTestId;
```

### Specimen history

Replace `NULL` with the verified `TasklistSpecimenId` returned above. History contains previous row versions, not necessarily one row per business action.

```sql
DECLARE @tasklistSpecimenId bigint = NULL; -- Set the verified ID.
SELECT *
FROM dbo.TasklistSpecimensHistory
WHERE TasklistSpecimenId = @tasklistSpecimenId;
```

## A. Clear the premature decision

Run the entire block as one batch. It selects only occurrences matching the specified tasklist, barcodes, and current decision.

All three decision fields are cleared together. `NULL` means no value, not an empty string or the text `'NULL'`.

```sql
/*
Clear the specified decision on selected tasklist specimens.
Run the entire file as ONE batch. review performs updates, then rolls back.
Does not change OrderedTests, DecisionTypeOverride, or audit columns.
Local practice defaults below: verify server AND database before running.
*/

USE [nerds-local];

DECLARE @mode varchar(10) = 'review'; -- 'update' saves changes.
DECLARE @tasklistFileName varchar(255) = 'AEM0910261518';
DECLARE @tasklistSpecimenDecisionType varchar(50) = 'Repeat';

DECLARE @barcodes TABLE (
    Barcode varchar(255) PRIMARY KEY
);
INSERT INTO @barcodes (Barcode)
VALUES ('70003261269'),
       ('70003261270');

DECLARE @targets TABLE (
    TasklistSpecimenId bigint PRIMARY KEY
);

IF @@TRANCOUNT <> 0
    THROW 51000, 'Use a connection with no existing transaction.', 1;

IF @mode IS NULL OR @mode NOT IN ('review', 'update')
    THROW 51001, 'Mode must be review or update.', 1;

BEGIN TRY
    BEGIN TRANSACTION;

    -- Match the decision, tasklist, and barcodes together.
    INSERT INTO @targets (TasklistSpecimenId)
    SELECT ts.TasklistSpecimenId
    FROM dbo.Tasklists AS tl
    JOIN dbo.TasklistPlates AS tp
        ON tp.TasklistId = tl.TasklistId
    JOIN dbo.TasklistSpecimens AS ts WITH (UPDLOCK, HOLDLOCK)
        ON ts.TasklistPlateId = tp.TasklistPlateId
    WHERE tl.TlFileName = @tasklistFileName
      AND ts.Barcode IN (SELECT Barcode FROM @barcodes)
      AND ts.DecisionType = @tasklistSpecimenDecisionType;

    SELECT '1 - BEFORE' AS Phase,
           ts.TasklistSpecimenId, ts.Barcode,
           ts.DecisionType, ts.DecisionTypeBy, ts.DecisionTypeDate
    FROM dbo.TasklistSpecimens AS ts
    JOIN @targets AS targets
        ON targets.TasklistSpecimenId = ts.TasklistSpecimenId
    ORDER BY ts.Barcode, ts.TasklistSpecimenId;

    -- Clear the decision and its attribution/timestamp together.
    UPDATE ts
    SET DecisionType = NULL,
        DecisionTypeBy = NULL,
        DecisionTypeDate = NULL
    FROM dbo.TasklistSpecimens AS ts
    JOIN @targets AS targets
        ON targets.TasklistSpecimenId = ts.TasklistSpecimenId;

    SELECT '2 - UPDATE COUNT' AS Phase,
           @@ROWCOUNT AS DecisionsCleared;

    SELECT '3 - AFTER - NOT YET COMMITTED' AS Phase,
           ts.TasklistSpecimenId, ts.Barcode,
           ts.DecisionType, ts.DecisionTypeBy, ts.DecisionTypeDate
    FROM dbo.TasklistSpecimens AS ts
    JOIN @targets AS targets
        ON targets.TasklistSpecimenId = ts.TasklistSpecimenId
    ORDER BY ts.Barcode, ts.TasklistSpecimenId;

    IF @mode = 'update'
    BEGIN
        COMMIT TRANSACTION;
        SELECT '4 - OUTCOME' AS Phase,
               'COMMITTED: changes saved.' AS Outcome;
    END
    ELSE
    BEGIN
        ROLLBACK TRANSACTION;
        SELECT '4 - OUTCOME' AS Phase,
               'ROLLED BACK: changes not saved.' AS Outcome;
    END;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0
        ROLLBACK TRANSACTION;
    THROW;
END CATCH;

-- Table-variable target lists remain available after rollback.
SELECT '5 - FINAL STATE' AS Phase,
       ts.TasklistSpecimenId, ts.Barcode,
       ts.DecisionType, ts.DecisionTypeBy, ts.DecisionTypeDate
FROM dbo.TasklistSpecimens AS ts
JOIN @targets AS targets
    ON targets.TasklistSpecimenId = ts.TasklistSpecimenId
ORDER BY ts.Barcode, ts.TasklistSpecimenId;

SELECT '6 - CONNECTION CHECK' AS Phase,
       DB_NAME() AS CurrentDatabase,
       @mode AS ExecutionMode,
       @@TRANCOUNT AS OpenTransactionCount;
```

## B. Restore ordered-test workflow and active tasklist

Run the entire block as one batch, only when the workflow/tasklist correction is confirmed as necessary.

- Mapping rows take precedence. The direct `OrderedTestId` is used only when **no mappings exist**.
- Do not add an `OrderedTestId` comparison inside `NOT EXISTS`; that changes the fallback rule.
- Each selected order is updated once. An order linked to multiple selected barcodes may appear more than once in the displayed grids.

```sql
/*
Restore selected ordered tests to a chosen workflow status and tasklist.
Mappings take precedence; use the direct OrderedTestId only without mappings.
Run the entire file as ONE batch. review performs updates, then rolls back.
Does not clear decisions, update audit columns, or perform lab processing.
Local practice defaults below: verify server AND database before running.
*/

USE [nerds-local];

DECLARE @mode varchar(50) = 'review'; -- 'update' saves changes.
DECLARE @desiredWorkflowStatusName varchar(50) = 'Review';
DECLARE @tasklistFileName varchar(255) = 'AEM0910261518';

DECLARE @affectedSpecimenBarcodes TABLE (
    specimenBarcode varchar(255) PRIMARY KEY
);
INSERT INTO @affectedSpecimenBarcodes (specimenBarcode)
VALUES ('70003261269'),
       ('70003261270');

DECLARE @targetedOrderedTests TABLE (
    barcode varchar(255),
    orderedTestId bigint,
    PRIMARY KEY (barcode, orderedTestId)
);

IF @@TRANCOUNT <> 0
    THROW 51000, 'Use a connection with no existing transaction.', 1;

IF @mode IS NULL OR @mode NOT IN ('review', 'update')
    THROW 51002, 'Mode must be review or update.', 1;

DECLARE @desiredWorkflowStatusId bigint = (
    SELECT ws.WorkflowStatusId
    FROM dbo.WorkflowStatus AS ws
    WHERE ws.WorkflowStatusName = @desiredWorkflowStatusName
);
DECLARE @tasklistId bigint = (
    SELECT tl.TasklistId
    FROM dbo.Tasklists AS tl
    WHERE tl.TlFileName = @tasklistFileName
);

IF @desiredWorkflowStatusId IS NULL OR @tasklistId IS NULL
    THROW 51001, 'Workflow status or tasklist was not found.', 1;

BEGIN TRY
    BEGIN TRANSACTION;

    ;WITH TargetSpecimens AS (
        SELECT ts.TasklistSpecimenId,
               ts.OrderedTestId,
               ts.Barcode
        FROM dbo.TasklistPlates AS tp
        JOIN dbo.TasklistSpecimens AS ts
            ON ts.TasklistPlateId = tp.TasklistPlateId
        WHERE tp.TasklistId = @tasklistId
          AND ts.Barcode IN (
              SELECT specimenBarcode FROM @affectedSpecimenBarcodes
          )
    ),
    TargetOrderIds AS (
        -- Prefer mapped orders.
        SELECT m.OrderedTestId, ts.Barcode
        FROM TargetSpecimens AS ts
        JOIN dbo.TasklistSpecimenOrderedTestMaps AS m
            ON m.TasklistSpecimenId = ts.TasklistSpecimenId

        UNION

        -- Use the direct order only when NO mappings exist.
        SELECT ts.OrderedTestId, ts.Barcode
        FROM TargetSpecimens AS ts
        WHERE ts.OrderedTestId IS NOT NULL
          AND NOT EXISTS (
              SELECT 1
              FROM dbo.TasklistSpecimenOrderedTestMaps AS m
              WHERE m.TasklistSpecimenId = ts.TasklistSpecimenId
          )
    )
    INSERT INTO @targetedOrderedTests (barcode, orderedTestId)
    SELECT Barcode, OrderedTestId
    FROM TargetOrderIds;

    SELECT '1 - BEFORE' AS Phase,
           ids.barcode, ot.OrderedTestId, ot.TestCode,
           ot.WorkflowStatusId, ot.ActiveTasklistId
    FROM @targetedOrderedTests AS ids
    JOIN dbo.OrderedTests AS ot WITH (UPDLOCK, HOLDLOCK)
        ON ot.OrderedTestId = ids.orderedTestId
    ORDER BY ids.barcode, ot.OrderedTestId;

    UPDATE ot
    SET WorkflowStatusId = @desiredWorkflowStatusId,
        ActiveTasklistId = @tasklistId
    OUTPUT
        '2 - CHANGES - NOT YET COMMITTED' AS Phase,
        inserted.OrderedTestId,
        deleted.WorkflowStatusId AS PreviousWorkflowStatusId,
        inserted.WorkflowStatusId AS NewWorkflowStatusId,
        deleted.ActiveTasklistId AS PreviousActiveTasklistId,
        inserted.ActiveTasklistId AS NewActiveTasklistId
    FROM dbo.OrderedTests AS ot
    WHERE ot.OrderedTestId IN (
        SELECT orderedTestId FROM @targetedOrderedTests
    );

    SELECT '3 - AFTER - NOT YET COMMITTED' AS Phase,
           ids.barcode, ot.OrderedTestId, ot.TestCode,
           ot.WorkflowStatusId, ot.ActiveTasklistId
    FROM @targetedOrderedTests AS ids
    JOIN dbo.OrderedTests AS ot
        ON ot.OrderedTestId = ids.orderedTestId
    ORDER BY ids.barcode, ot.OrderedTestId;

    IF @mode = 'update'
    BEGIN
        COMMIT TRANSACTION;
        SELECT '4 - OUTCOME' AS Phase,
               'COMMITTED: changes saved.' AS Outcome;
    END
    ELSE
    BEGIN
        ROLLBACK TRANSACTION;
        SELECT '4 - OUTCOME' AS Phase,
               'ROLLED BACK: no changes saved.' AS Outcome;
    END;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0
        ROLLBACK TRANSACTION;
    THROW;
END CATCH;

-- Table-variable target lists remain available after rollback.
SELECT '5 - FINAL STATE' AS Phase,
       ids.barcode, ot.OrderedTestId, ot.TestCode,
       ot.WorkflowStatusId, ot.ActiveTasklistId
FROM @targetedOrderedTests AS ids
JOIN dbo.OrderedTests AS ot
    ON ot.OrderedTestId = ids.orderedTestId
ORDER BY ids.barcode, ot.OrderedTestId;

SELECT '6 - CONNECTION CHECK' AS Phase,
       DB_NAME() AS CurrentDatabase,
       @mode AS ExecutionMode,
       @@TRANCOUNT AS OpenTransactionCount;
```

## Verify the result and close the ticket

| Mode | Expected outcome | Final state |
| --- | --- | --- |
| `review` | `ROLLED BACK`; AFTER shows temporary changes | Should match BEFORE |
| `update` | `COMMITTED` | Should show the intended saved values |

- Compare by TasklistSpecimenId or OrderedTestId, not tab position. `OpenTransactionCount` should be 0. After locks are released, another connection may legitimately change the rows.
- OUTPUT and AFTER alone do not prove a commit. The scripts run straight through; they do not pause for approval at BEFORE.
- If cancelled or interrupted with no outcome, check `@@TRANCOUNT` and `XACT_STATE()` on the same connection. Do not blindly commit or assume rollback occurred.
- Record confirmed tasklist/barcodes, affected IDs/counts, before/final values, mode/outcome, operator, and lab confirmation in the ticket.
- Close only after the lab confirms initial upload and the intended subsequent repeat processing.

Use the `Phase` column to identify results in DBeaver. Keep the batch intact.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Incorrect syntax near '=' | Variables require a type: `DECLARE @tasklistSpecimenDecisionType varchar(50) = 'Repeat';` |
| Workflow status or tasklist not found | Verify both server and database; then run the status/tasklist lookup. |
| No selected rows | Recheck filename, barcodes, current decision, and order associations. The decision may already be cleared. |
| Existing transaction error | Finish or investigate earlier work on that connection; do not remove the guard. |
| Long wait | Another session may hold locks. Coordinate rather than repeatedly launching the update. |

## Decision-type reference

The inspected application defines DecisionType as the Java `ResultDecisionType` enum stored as text, not a numeric lookup ID:

`Report, Repeat, RepeatFailQC, CReview, SReview, LReview, TNP, QNS, Hold, Omit`.

NULL means no decision. This query lists **observed current values**, not the full allowed enum:

```sql
SELECT DISTINCT DecisionType
FROM dbo.TasklistSpecimens
ORDER BY DecisionType;
```

## Historical incident

> Historical context only. These identifiers are not reusable production targets.

For sample **10427088269** on **AEM1222260924**, the operator reported clearing the three decision fields on TasklistSpecimenId **2796783**, then setting nine orders to Review (**6**) with ActiveTasklistId **26741**:

`47859715, 47859856, 47860047, 47860448, 47860450, 47860453, 47860455, 47860949, 47860952`.

This reported correction explains the two separate scripts; it is **not a reusable list of production targets**. The old incident-specific proposal and write examples have been superseded. No database updates were executed while revising this reference.

## Related guidance

[NERDS on-call wiki](https://cadwiki.mayo.edu/dokuwiki/doku.php?id=oncall:nerds). Follow the team's approved procedure; this reference is not a general authorization to change production.
