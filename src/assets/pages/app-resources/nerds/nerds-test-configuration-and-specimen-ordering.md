# NERDS Test Configuration And Specimen Ordering

Use this guide to configure a test for non-production training or validation, order it for a specimen, and verify that the order appears in Sample Results.

This is an application-setup reference, not a laboratory procedure or clinical interpretation guide. Use approved local or non-production data unless you are explicitly authorized to work elsewhere.

## Before You Start

The goal is to reach this state:

> The intended test is configured correctly, ordered for the correct specimen, and visible on that specimen's **Sample Results** page.

Reuse an existing, correct configuration whenever possible. Not every test requires a new tasklist template, dilution, offline order, or manual final-result entry.

Before making a change, record the intended environment, Soft Test ID and name, specimen type, NERDS test mapping, methodology, test family, required tasklist template and columns, default dilution, and training specimen.

## How The Records Relate

| Record | Purpose | Where to inspect it |
| --- | --- | --- |
| Soft test definition | Catalog entry with a test identifier, specimen type, NERDS mapping, and default dilution. | **Administration -> Test Administration -> Soft Tests** |
| NERDS test definition | NERDS-side configuration used to organize a test. | **Administration -> Test Administration -> NERDS Tests** |
| Tasklist file template | Defines tasklist-file columns and assigned NERDS tests. | **Administration -> Test Details -> Tasklist File Builder** |
| Dilution definition | Selects a template and the applicable file columns or runs. | **Administration -> Test Details -> Dilutions** |
| Ordered test | Connects a catalog test to a particular specimen. | Specimen -> **Sample Results** |
| Final result | Accepted outcome for an ordered test. | **Sample Results** / **Final Results** |

```text
Soft test definition
  |-- NERDS test mapping -------> NERDS test configuration
  |                                  |
  |                                  +--> tasklist template assignment
  |
  +-- Default dilution ---------> dilution definition
                                     |
                                     +--> template and selected columns

Specimen
  +--> ordered test record --> result(s)
```

### Important Identifier Differences

| Field | Meaning |
| --- | --- |
| Soft Test ID | Displayed test identifier; it is not derived from a dilution name. |
| Soft Test Code | Separate catalog code; it is not necessarily the database primary key. |
| `Tests.TestId` | Numeric catalog-record ID used when editing a Soft test through the API. |
| `OrderedTests.OrderedTestId` | Numeric ID for a test ordered on one specific specimen. |
| Default Dilution | Reference to a separately configured dilution; it is not another test ID. |

## Configuration Workflow

Follow these steps in dependency order. Skip creation when the correct record already exists.

### 1. Find The Soft Test

1. Open **Administration -> Test Administration -> Soft Tests**.
2. Search by **Soft Test ID** or **Soft Test Name**.
3. Confirm the specimen-type variant; for example, serum and CSF definitions are separate.
4. Open **Edit** and review **Active**, **NERDS Test**, **Default Dilution**, and **Specimen Type**.
5. Record missing or differing values without guessing a mapping.

If the Soft definition is missing, do not create a NERDS test as a substitute. Determine whether it should arrive through the Soft import or an approved migration/data process.

```http
GET /api/codes/load-external-tests
```

This operation can synchronize eligible Soft definitions into the catalog, but it does not create a NERDS test mapping, tasklist configuration, dilution, or specimen order. Although it uses `GET`, it can write data; run it deliberately.

### 2. Find Or Create The NERDS Test

1. Open **Administration -> Test Administration -> NERDS Tests**.
2. Search for the verified NERDS test name and check archived records before creating a duplicate.
3. If it is genuinely missing, use **Add New**, enter the exact name, and save.
4. Review **Active**, **Clinical**, **Archived**, **Methodology**, **Test Family**, and applicable file/result settings against a trusted reference.
5. Save only intended changes.

Adding a NERDS test name does not create a complete workflow. File settings, template assignment, dilutions, results, plate configuration, and integrations can all be separate concerns.

**Test Family** can be disabled when a tasklist for that NERDS test is in progress. Do not bypass this restriction to reconfigure a test that is already in use.

### 3. Verify The Tasklist Template Assignment

For workflows that use a tasklist file:

1. Open **Administration -> Test Details -> Tasklist File Builder**.
2. Open **Create Tasklist File** temporarily, select the NERDS test's methodology, and find the test in **NERDS Tests Available**.
3. A crossed-out test normally indicates it is already assigned to a template; inspect that template before changing anything.
4. Verify the intended template's **Test(s) Assigned** list.

One NERDS test can have one template assignment in this editor, while one template can contain multiple NERDS tests. If an assignment must change, first identify dependent dilutions and active work. Remove only the intended test from its prior template; do not repurpose a shared template without reviewing its other users.

### 4. Create Or Edit The Tasklist Template

Only create a template when the required one does not already exist.

1. In **Tasklist File Builder**, search for the desired template.
2. Edit it, or choose **Create Tasklist File**.
3. Set the template name and methodology.
4. Add the intended NERDS test and verify **Test(s) Assigned**.
5. Configure file columns in the required order.
6. Save, reopen, and verify the configuration.

| Configuration | Question it answers |
| --- | --- |
| Tasklist File Builder | What columns appear in the tasklist file? |
| Plate Layout | How are plate wells and controls arranged? |
| Pipetting Scheme | In what order are plate positions traversed? |

These are separate configurations. A template alone does not prove that the plate, instrument, inventory, or workflow configuration is complete.

**Column Identifier** is the file-column name, while **Pipetting Spot Identifier** is a separate run/position identifier. Do not infer pipetting behavior from a column name. The fixed columns are **Accession #** and **Lab #**; additional columns are added through the editor.

### 5. Create Or Verify Dilutions

1. Open **Administration -> Test Details -> Dilutions**.
2. Search for the exact definition before adding a duplicate.
3. Create or edit the definition, then set the required name and **Active** status.
4. Select the intended **Tasklist Template** and the required **Tasklist File Columns**.
5. Save, reopen, and verify both the template and selected columns.

The template provides available columns; the dilution selects the columns or runs that apply. A dilution name is not a complete laboratory preparation instruction. Treat specimen-type variants as separate configurations.

### 6. Link The Soft Test

1. Return to **Soft Tests** and edit the confirmed test/specimen-type variant.
2. Set the verified **NERDS Test** mapping.
3. Set **Default Dilution** when the workflow requires it.
4. Confirm **Specimen Type**, **Active**, and any approved result/interpretation settings.
5. Save, reopen, and confirm the mapping.

The default-dilution dropdown can preserve an already-selected inactive definition. Creating a dilution does not automatically make it the test default.

```http
PATCH /api/codes/ext-tests/{testId}
```

This edits an existing catalog definition. It does not create a Soft test or order it for a specimen.

## Order The Test For A Specimen

### Choose The Specimen And Route

1. Identify an approved local or non-production training specimen.
2. Confirm the specimen identifier and type in the application.
3. Review existing ordered tests and results.
4. If the target test already exists, determine whether the existing record meets the need before creating another order.

| Route | Use it for |
| --- | --- |
| Incoming Soft order | External/integration-driven ordering. |
| Lab Dash clinical offline order | Requesting an existing catalog test for an existing specimen in NERDS. |
| Existing ordered-test record | Reusing an order that already meets the test objective. |

### Order Through Lab Dash

1. Open **Lab Dash -> Clinical -> Single Order**.
2. Search for and select the approved training specimen.
3. Confirm its identifier and specimen type again.
4. Under **Testing Requested**, locate the methodology and NERDS test heading.
5. Select the intended Soft test and review every test that becomes selected.
6. Preserve unrelated existing requests.
7. Enter meaningful testing instructions and choose an accurate **Requested By** value.
8. Select **Order Offline Testing** or **Update Offline Testing**, as available.
9. Wait for confirmation, then inspect the Dashboard row.

Some NERDS test groups use multi-select behavior: selecting one test can select other tests in that group. Review the resulting selection before saving. Do not rename or duplicate a NERDS test to bypass grouped selection.

The ordering screen is not the entire catalog. A missing option can result from an inactive Soft test, inactive NERDS mapping, incompatible specimen type, existing workflow status, or an intentionally hidden test.

## Verify The Ordered Test

1. Use the main application search to find the specimen.
2. Open the matching record and confirm the specimen identifier.
3. Select **Sample Results**.
4. Locate the exact ordered test and review its workflow status and dilution.
5. Compare the order with the expected configuration.

Ordering copies the catalog default dilution into the ordered-test record. Changing a catalog default later does not prove existing orders changed; verify the order itself. A **Pending** order means work remains, not that a final result exists.

## Optional: Manual Final-Result Testing

Use this only when the intended test and workflow expose **Add Final Result**.

1. Open **Add Final Result** for the correct ordered test.
2. Confirm the popup identifies the intended test.
3. Confirm the backend uses the appropriate ODM environment.
4. Enter only a value from approved requirements or test cases.
5. Select **Send to ODM**, then compare the returned value and display state with the test's acceptance criteria.
6. Use **Sign Out** only when intentionally saving a valid final result, then verify persistence.

| Control | Meaning |
| --- | --- |
| Decision | Proposed input. |
| Send to ODM | Requests verification or translation; it is not the final save. |
| Final Result | Value returned by the NERDS/ODM flow. |
| Sign Out | Saves the accepted final result. |

If the app reports **Could not connect to ODM**, treat it as a connection problem until confirmed otherwise. It can represent a timeout, name-resolution, TLS/certificate, or related connectivity issue; it does not prove the decision value was invalid. Do not change a test mapping or dilution as a presumed fix.

## Verification Checklist

- [ ] Confirmed the intended non-production UI, API, database, and external services.
- [ ] Identified the exact Soft test and specimen-type variant.
- [ ] Verified the NERDS test mapping and default dilution against a trusted reference.
- [ ] Reused correct existing configuration and avoided duplicate tests, templates, and dilutions.
- [ ] Checked tasklist template assignments before moving a test.
- [ ] Verified required template columns, identifiers, and dilution selections.
- [ ] Selected an appropriate training specimen and preserved unrelated orders.
- [ ] Confirmed the saved order in both Lab Dash and Sample Results.
- [ ] Verified the ordered-test dilution separately from the catalog default.
- [ ] When final-result testing is in scope, used test-specific acceptance criteria and verified persistence.
