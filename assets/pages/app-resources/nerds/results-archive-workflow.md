# NERDS Results Archive Workflow

## Normal archiving

When a task list is completed, NERDS copies result files from the instrument output location into the appropriate `Archived` directory. Files are normally removed from the active instrument location after successful archiving.

A failed task list may leave its files in the instrument location. NERDS does not archive those files unless the lab later requests that action. Do not treat every file remaining in an instrument folder as ready for manual archiving.

## Production locations

Use the **Restrictive LAN Share for PROD**:

```plaintext
\\rchappsvm01.mayo.edu\DLMPIM_DI_CRITICAL\LPEA_DI_NEURO_IMM\NERDS
```

[Open the production share in Finder](smb://rchappsvm01.mayo.edu/DLMPIM_DI_CRITICAL/LPEA_DI_NEURO_IMM/NERDS)

On macOS, you can also use Finder's **Go > Connect to Server** and paste:

```plaintext
smb://rchappsvm01.mayo.edu/DLMPIM_DI_CRITICAL/LPEA_DI_NEURO_IMM/NERDS
```

### Source folder

Replace the angle-bracket placeholders with the actual instrument and assay names:

```plaintext
\\rchappsvm01.mayo.edu\DLMPIM_DI_CRITICAL\LPEA_DI_NEURO_IMM\NERDS\Instruments\<instrument name>\Plate_Reader\<assay name>
```

The folder is named for the **assay**, not the task list. Result filenames begin with:

```plaintext
<assay name>_<tasklist name>
```

Several task lists can have files in the same assay folder. Confirm the complete task-list name and any remaining filename suffixes; do not select every file for that assay or rely on a partial prefix that could match another task list.

### Archive destination

```plaintext
\\rchappsvm01.mayo.edu\DLMPIM_DI_CRITICAL\LPEA_DI_NEURO_IMM\NERDS\Archived\<assay name>
```

## Find the instrument from a task-list name

Run this read-only query against the NERDS database for the affected environment using an approved database connection. Replace `ma21222262150` with the exact task-list name from the ticket.

```sql
SELECT
    tl.TasklistId,
    tl.TlFileName AS TasklistName,
    nt.NerdsTestName AS Assay,
    tl.InstrumentId,
    i.InstrumentName,
    i.InstrumentType
FROM dbo.Tasklists tl
LEFT JOIN dbo.NerdsTests nt
    ON nt.NerdsTestId = tl.NerdsTestId
LEFT JOIN dbo.Instruments i
    ON i.InstrumentId = tl.InstrumentId
WHERE tl.TlFileName = 'ma21222262150';
```

Use `InstrumentName` and `Assay` to identify the source folder under `Instruments/<instrument name>/Plate_Reader/<assay name>`. Confirm the actual folder names on the share before copying files. The query identifies the task list's instrument and assay; it does not establish task-list status or approval to archive.

If no row is returned, check the task-list name and database environment. If multiple rows are returned, confirm the intended `TasklistId`. The left joins retain the task-list row even when related assay or instrument data is missing; investigate null values rather than guessing a folder.

## Manual copy for a production ticket

1. Confirm the lab's request and record the instrument, assay, task-list name, and exact files to archive. Use the lookup query above if the instrument is unknown. For a failed task list, obtain the lab's request before proceeding.
2. Open the production restrictive share above. Verify that you are in the intended environment.
3. Navigate to `Instruments > <instrument name> > Plate_Reader > <assay name>`.
4. Identify only the result files belonging to the requested task list. Check the complete names against the request; do not copy unrelated files from the instrument directory.
5. Open `Archived > <assay name>` in a second window. If the expected destination is missing, confirm the location with the lab or support owner before creating or using a different folder.
6. Check whether any selected filenames already exist in the archive. If they do, stop and compare them with the owner; do not overwrite, rename, or skip a conflict without resolving which copy should be retained.
7. **Copy**, rather than move, the selected files into the assay's archive folder. Use Copy/Paste: **Command+C / Command+V** on macOS or **Ctrl+C / Ctrl+V** on Windows. Avoid drag-and-drop when its copy-versus-move behavior is unclear.
8. Wait for copying to finish. Verify that every selected filename exists at the destination, that file counts and sizes match, and that there are no copy errors. Count and size checks alone do not prove byte-for-byte equality; use an approved checksum comparison if stronger verification is required.
9. Record the source, destination, copied filenames, verification, and any conflicts in the ticket. Confirm completion with the lab.

**Do not delete the source files as part of these copy steps.** Automatic cleanup after normal completion is different from manual handling of a failed task list. Source removal requires explicit approval after verification. Copying files manually does not itself change the task-list status in NERDS.

## Ma2 example

The supplied example shows a `Plate_Reader/Ma2` folder containing `.xls` result files, including:

```plaintext
Ma2_Ma2_01.03_1_010324_163035.xls
```

This illustrates the assay/task-list filename prefix followed by additional suffixes. Confirm the exact task-list name in NERDS or the lab request rather than guessing how to split a filename containing multiple underscores.

For an approved Ma2 request, select the relevant files from:

```plaintext
Instruments/<instrument name>/Plate_Reader/Ma2/
```

Copy those files into:

```plaintext
\\rchappsvm01.mayo.edu\DLMPIM_DI_CRITICAL\LPEA_DI_NEURO_IMM\NERDS\Archived\Ma2
```

[Open the Ma2 archive in Finder](smb://rchappsvm01.mayo.edu/DLMPIM_DI_CRITICAL/LPEA_DI_NEURO_IMM/NERDS/Archived/Ma2)

The example is a naming reference, not an instruction to archive that particular historical file or the entire Ma2 folder.

## Ticket record

```plaintext
Lab request / approval:
Environment: PROD
Instrument:
Assay:
Task-list name and status:
Source folder:
Archive folder:
Exact filenames copied:
Copy completed at (with timezone):
Verification performed:
Existing-file conflicts / resolution:
Source files retained: Yes
Separate cleanup approval, if applicable:
Lab notified:
```

Include only the information needed for the support request; avoid unrelated patient information.
