# ODM Rule Synchronization And RES Connections

Recorded from the successful setup on **December 20, 2026**.

This guide covers two tasks:

1. Download the `Consultant` branch of `Nerds Rules` from Decision Center into the local Git working copy.
2. Configure Rule Execution Server (RES) connections and resolve the local deployment configuration errors.

The session ended with **0 errors and 26 warnings** in Eclipse. This procedure does not publish changes to Decision Center or deploy a RuleApp.

## Setup and terminology

Use the cloud Rule Designer installation described in **ODM Cloud Rule Designer Setup (macOS)** in this Integration category.

| Item | Value used in this session |
| --- | --- |
| Eclipse workspace | `~/eclipse-workspace-odm-cloud/NERDS-ODM` |
| Git checkout | `~/eclipse-workspace-odm-cloud/NERDS-ODM/NERDS_ODM` |
| Imported projects | `Nerds Rules`, `Nerds XOM` |
| Local Git branch | `learning-lin`, created from `consultant` |
| Decision Center project | `Nerds Rules` |
| Decision Center branch | `Consultant` |
| Decision Center URL | `https://cv-eims-mdf-odm.bpm.ibmcloud.com/odm/dev/decisioncenter` |

**The two branches are independent.** Decision Center's `Consultant` selects which rules to download. Git's `learning-lin` determines where those downloaded file changes will be recorded when committed.

Before downloading, preserve any local work with a Git commit or a backup. Updating from Decision Center can replace local files, and incoming deletions can remove files.

The Java XOM source project was already available from Git. Synchronizing Decision Center can download the packaged XOM resource, but does not replace the separate `Nerds XOM` Java source checkout. This session used Java SE 8 for that project's compilation; Eclipse itself continued to run on its bundled Java runtime.

## 1. Download the rules from Decision Center

### 1.1 Connect the existing rule project

1. In **Project Explorer**, right-click **Nerds Rules → Decision Center → Connect**.
2. Enter the Decision Center URL shown above and authenticate through the configured cloud connection.
3. Select the Decision Center project **Nerds Rules**.
4. Select the branch **Consultant**, preserving its capitalization.
5. Complete the wizard and inspect the **Synchronize** view.

In this session, the datasource field was left blank, the project filter was unchecked, and Decision Governance and enforced project security were not selected. These are session settings, not requirements for every tenant.

### 1.2 Use the download direction

| Command | Direction / purpose |
| --- | --- |
| Update | Bring incoming Decision Center changes into the local project. |
| Override and Update | Resolve a conflict by taking the Decision Center version. |
| Publish | Send local changes to Decision Center. |
| Override and Publish | Resolve a conflict by sending the local version to Decision Center. |

For this download-only task, use **Update** and **Override and Update**. IBM describes these directions in [Synchronization commands in Rule Designer](https://www.ibm.com/docs/en/odmoc?topic=designer-synchronization-commands-in-rule).

1. Review the listed differences. Double-click an artifact to compare **Local File** with **Remote File**.
2. For conflicts where Decision Center is the intended source, select **Override and Update**.
3. Refresh the synchronization comparison.
4. Select remaining incoming artifacts and choose **Update**, including newly added rules and ruleflows.
5. Refresh again and check that all intended incoming changes have been downloaded.

**Observed issue:** the first override updated existing artifacts but left incoming additions. The downloaded main `Consultant.rfl` referenced subflows that were still missing locally. Updating the remaining incoming artifacts brought in the subflows and cleared those errors.

Refreshing the comparison alone does not download files. Also, a comparison saying **No Difference** applies to the artifact being compared; it does not establish that the entire project is synchronized.

### 1.3 Resolve the same-name, different-ID conflict if it occurs

The local `dev consultant.dep` and the Decision Center artifact had the same name but different IDs. Rule Designer reported:

> There are conflicts with elements that have the same name but not the same IDs.

The dialog also indicated that continuing would leave those elements unmodified. For this case, the desired artifact was the one in Decision Center.

1. Abort the operation that would skip the conflicting artifact.
2. Confirm that the local deployment file is recoverable from Git or a backup and has no local work that needs preserving.
3. In **Project Explorer**, delete only the conflicting local `dev consultant.dep` file.
4. Refresh the Decision Center synchronization comparison.
5. Download the Decision Center artifact using **Update** when it appears as incoming. If the local deletion appears as an outgoing change or conflict, use **Override and Update** to restore the server version.
6. Verify that the local deployment file exists again and that the name/ID conflict is gone.

Do not publish the temporary local deletion. Do not manually change UUIDs to make the artifacts appear identical.

Both `dev consultant.dep` and `prod consultant.dep` were ultimately restored from Decision Center in this session. Deleting deployment files merely to remove their error markers is not a completed repair.

If a generic overwrite confirmation appears, confirm that the initiating command was **Override and Update** before proceeding. The dialog alone is not sufficient to establish the direction.

### 1.4 Separate synchronization problems from connection problems

After the download, the deployment configurations referenced these target names:

| Downloaded file | Target references |
| --- | --- |
| `deployment/dev consultant.dep` | `Development Environment`, `Test Environment` |
| `deployment/prod consultant.dep` | `Production Environment` |

At this point, errors about targets that “cannot be retrieved” indicated missing local RES connection definitions. Repeating the rule download did not supply those workspace connections.

## 2. Configure Rule Execution Server Connections

### 2.1 Find the environment's RES URL

1. Sign in to the [ODM cloud portal](https://cv-eims-mdf-odm.bpm.ibmcloud.com/).
2. Locate the desired environment: Development, Test, or Production.
3. Launch that environment's **Rule Execution Server console**.
4. Copy its browser address. For the Eclipse connection, use the address through `/res`, removing the trailing `/ui` and any UI navigation suffix.

For example, the Test console opened at:

```text
https://cv-eims-mdf-odm.bpm.ibmcloud.com/odm/test/res/ui
```

Its Eclipse connection URL was:

```text
https://cv-eims-mdf-odm.bpm.ibmcloud.com/odm/test/res
```

| Exact connection name | Environment type | Connection URL |
| --- | --- | --- |
| `Development Environment` | Nonproduction | `https://cv-eims-mdf-odm.bpm.ibmcloud.com/odm/dev/res` |
| `Test Environment` | Nonproduction | `https://cv-eims-mdf-odm.bpm.ibmcloud.com/odm/test/res` |
| `Production Environment` | Production | Copy the Production console's actual address through `/res`. |

**Production URL note:** the user created the Production connection successfully, and the final screenshot shows the errors cleared. Its exact URL was not captured in the session screenshots. Retrieve it from the portal instead of guessing an environment path.

The names must match the references in the downloaded deployment configurations, including spaces. IBM's [deployment tutorial](https://www.ibm.com/docs/en/odmoc?topic=designer-task-5-deploying-your-decision-service) also shows the Development connection URL ending in `/odm/dev/res`.

### 2.2 Add the connections in Eclipse

1. Open the **Rule Execution Server Connections** view. If it is hidden, use **Window → Show View → Other…** and find it by name.
2. Click **New connection to a remote Rule Execution Server**, the server icon with a green plus. Use a remote connection for these cloud endpoints.
3. Enter the exact connection name, environment type, and URL from the table above.
4. Use the configured cloud authentication. In this session, the Server Properties dialog displayed the authenticated user.
5. Click **Test Connection** and resolve any reported connection failure.
6. Click **OK** or **Finish**, as offered by the dialog, to save the connection.
7. Repeat for the other environments referenced by the deployment files.

These definitions associate symbolic target names with actual server addresses in this Eclipse workspace. Testing or saving a connection does not deploy the rules.

### 2.3 Rebuild to refresh stale error markers

A successful Development connection test initially left the old errors visible.

1. Save open editors.
2. Choose **Project → Clean…** and clean the affected projects, `Nerds Rules` and `Nerds XOM`.
3. Allow the rebuild to finish. If automatic building is disabled, build the projects explicitly.
4. Recheck the **Problems** view.

After rebuilding in this session, the Development target error and its associated XOM deployment error disappeared. The unresolved Test and Production references remained until their connections were configured.

### 2.4 Fix the single-target validation error in the local configuration

After the Test connection became available, `dev consultant.dep` reported:

> A deployment configuration can target one server only.

The **Target Servers** tab showed both Development and Test with resolved URLs. The local fix used in this session was:

1. Open **Nerds Rules → deployment → dev consultant.dep**.
2. Select the **Target Servers** tab.
3. Select **Test Environment** in that tab's target list.
4. Click the red **X** above that list to remove the target reference.
5. Keep **Development Environment** as the single target.
6. Save with **⌘S**, then rebuild if the marker persists.

Keep the Test connection in the separate **Rule Execution Server Connections** view. Removing a target from a deployment configuration and deleting a workspace connection are different operations.

**This is a local adjustment to the downloaded `.dep` file.** It makes that file differ from the Decision Center version. Publishing it would send the adjustment to Decision Center; overriding it with another update would restore the server version and could bring back the two-target error. If an exact copy of the Decision Center configuration is required, stop before this adjustment and resolve the configuration compatibility question with the project owner.

IBM's cloud guidance calls for a deployment configuration per environment: [Configuring deployment in Rule Designer](https://www.ibm.com/docs/en/odmoc?topic=applications-configuring-deployment-in-rule-designer). Creating a separate Test deployment configuration was not needed for this session's local setup.

### 2.5 Resolve the Production errors

The remaining errors referenced `prod consultant.dep`:

- `Production Environment` could not be retrieved.
- The configuration only referenced Java SE RES connections, so XOM deployment was unsupported.

Creating the remote **Production Environment** connection resolved the remaining errors in this session. There was no need to disable XOM deployment or modify the Java source to address these diagnostics.

## Result and Git checkpoint

The final screenshot showed:

- Development, Test, and Production listed in **Rule Execution Server Connections**.
- `dev consultant.dep` targeting only **Development Environment**.
- **0 errors, 26 warnings** in **Problems**.

This verifies that the displayed local validation errors were cleared. The warnings were not reviewed as part of this task, and this result does not establish successful rule execution or deployment.

Before committing on `learning-lin`, review **Git Staging** for the downloaded rules, ruleflows, BOM/mapping changes, packaged XOM, and deployment files. Identify the Development-only target adjustment as a local configuration change rather than describing the entire checkout as an exact copy of Decision Center.

The repository's earlier cleanup ignored `Nerds Rules/output/` and `Nerds XOM/bin/`. Keep generated build output out of the source commit; the managed XOM archive under `Nerds Rules/resources/xom-libraries/` is a separate tracked resource. Keep Eclipse workspace metadata and credentials out of Git.

A Git commit records local files. **Publish** changes Decision Center, and **Deploy** sends a RuleApp to RES. Neither Publish nor Deploy is part of this guide.
