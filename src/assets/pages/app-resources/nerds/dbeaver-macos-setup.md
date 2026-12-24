# DBeaver on macOS: installation, Zscaler certificates, and NERDS connections

Updated: December 24, 2026. Tested installation: DBeaver Community 26.3.1 on an Apple Silicon Mac.

## Scope and verification status

Use DBeaver as a standalone workspace for database connections and saved SQL scripts.
It does not install SQL Server or automatically synchronize connections with IntelliJ.

- **Verified:** the driver-download failure was caused by an untrusted Zscaler certificate chain.
- **Verified:** importing the supplied Zscaler Root CA into DBeaver's bundled Java truststore fixed HTTPS access to Maven. A Java HTTPS request returned HTTP 200 with normal certificate validation enabled.
- **User confirmed:** the subsequent DBeaver retry worked.
- **User confirmed, December 24:** the local and Azure connections are set up. The Projects screenshot shows all eight saved connection profiles listed below.
- **Observed in the DEV settings screenshot:** Azure SQL Server driver, Host connection mode, **Active Directory - Password**, a work-email username, and the checked options recorded in section 5.
- **Evidence boundary:** detailed settings were shown for `NERDS_DEV` only. The screenshots do not show individual connection-test results, the other profiles' authentication settings, or the Driver properties tab. Recommendations are distinguished from observed settings below.

No application code or database data was changed by the certificate repair.

## 1. Install DBeaver Community

1. Download from the [official DBeaver Community download page](https://dbeaver.io/download/).
2. Choose the macOS **Apple Silicon** DMG for an M-series Mac, or **Intel** DMG for an Intel Mac.
3. Open the DMG and drag DBeaver into **Applications**.
4. Launch `/Applications/DBeaver.app` and complete the normal macOS confirmation prompts.

If Homebrew is already your preferred installation method, the official alternative is:

```bash
brew install --cask dbeaver-community
```

Use one installation method. A separate Java installation is not required to run this bundled application.

## 2. Organize the workspace

The **NERDS** project now contains these saved connections, using underscores in their names:

```text
NERDS
  Connections
    NERDS_DEV
    NERDS_DEV2
    NERDS_DEV3
    NERDS_INT
    NERDS_INT2
    NERDS_INT3
    NERDS_LOCAL
    NERDS_PROD
  Scripts
```

Select this project when adding future connections. `NERDS_PROD` is the actual saved name;
read-only permissions have not been verified. Prefer database-enforced read-only permissions
for production investigation and a distinct connection color. A name or color is not an access control.

## 3. Connect to local SQL Server in Podman

The SQL Server container must already be running with its SQL port published to the Mac.
Check the container and port mapping without changing anything:

```bash
podman ps --format '{{.Names}}\t{{.Ports}}\t{{.Status}}'
```

In DBeaver:

1. Create a new database connection under **NERDS**.
2. Select **SQL Server** in the database list.
3. On the driver-selection screen, choose the first **SQL Server** option: Microsoft JDBC.
4. Do not choose **SQL Server (Old driver, jTDS)** for this setup.
5. Enter these connection settings:

| Field | Local setting |
|---|---|
| Connection name | `NERDS_LOCAL` |
| Connect by | Host |
| Host | `localhost` |
| Port | `1433`, or the actual published host port |
| Database/Schema | `nerds-local`, if that database exists in this container |
| Authentication | SQL Server Authentication |
| Username | `sa` for this existing local development setup |
| Password | The local SQL Server password configured for the container |
| Trust Server Certificate | Checked for this known local development server |
| Driver property `encrypt` | `true` |

Click **Test Connection**. On the first connection, accept the Microsoft driver download.
After a successful test, click **Finish** to save the connection.

### URL alternative

Select **Connect by: URL** and enter:

```text
jdbc:sqlserver://localhost:1433;databaseName=nerds-local;encrypt=true;trustServerCertificate=true
```

Keep the username and password in their separate fields; do not embed credentials in saved URLs.
The database name must match the actual container. Other local runbooks may use `nerds` instead.
A connection configuration does not create a database.

**Local development exception:** `trustServerCertificate=true` skips server-certificate validation.
Do not assume it is needed for Azure because it is used locally. The observed Azure DEV setting
and its separate security caveat are recorded in section 5.

## 4. Fix the Zscaler driver-download certificate issue

### Recognize the error

The first dialog may only say:

```text
Driver file download failed.
Maven artifact 'com.microsoft.sqlserver:mssql-jdbc:RELEASE'
cannot be resolved in external repositories
```

Expand **Details**. In this incident, attempting to read driver versions revealed:

```text
Exception during a connection to
https://repo1.maven.org/maven2/com/microsoft/sqlserver/mssql-jdbc/
(certificate_unknown) PKIX path building failed
unable to find valid certification path to requested target
```

That is a failure to validate the HTTPS certificate for the **driver repository**.
It is not evidence of a wrong SQL password, a missing database, or a SQL Server TLS failure.
Changing the database's **Trust Server Certificate** checkbox does not fix it.

Think of DBeaver's bundled Java as having its own address book of trusted certificate authorities.
Trust configured for another Java installation or browser does not necessarily appear in that address book.

### Confirm the certificate issuer

This command displays the certificate chain presented to DBeaver's Java runtime:

```bash
/Applications/DBeaver.app/Contents/Eclipse/jre/Contents/Home/bin/keytool \
  -printcert -sslserver repo1.maven.org:443
```

In this incident, the Maven certificate's issuer was a **Zscaler Intermediate Root CA**,
and the chain led to **Zscaler Root CA**. Displaying a certificate is diagnostic;
it does not prove that Java trusts it and does not install it.

### Inspect the approved CA certificate

Use a CA certificate obtained through your organization's approved process.
Do not trust a certificate merely because it was presented by a failing connection.

The supplied files on this Mac were:

```text
/Users/lin.pengpeng/Downloads/zscalercert.pem
/Users/lin.pengpeng/Downloads/zscalercert.der
```

Both contained the same root certificate in different encodings. Only one is needed.
Inspect the PEM before importing:

```bash
/Applications/DBeaver.app/Contents/Eclipse/jre/Contents/Home/bin/keytool \
  -printcert -file /Users/lin.pengpeng/Downloads/zscalercert.pem
```

Recorded certificate details:

| Property | Observed value |
|---|---|
| Subject and issuer | Zscaler Root CA, Zscaler Inc. |
| CA certificate | `CA:true` |
| Expiration | May 5, 2042 |
| SHA-256 fingerprint | `04:F6:1F:1D:13:AA:E1:D1:65:73:DC:2C:37:F7:96:FD:F4:AC:97:71:3A:69:59:EB:B1:1D:24:73:95:8B:1A:53` |

This fingerprint records the certificate used here, not every future organizational certificate.
If yours differs, verify the new fingerprint with your IT-provided source rather than importing blindly.

### Back up and import into DBeaver's Java only

First quit DBeaver with **⌘Q**. These commands assume the application path shown above.
Run the steps in the same terminal session, and stop if any step fails.
On another Mac, change the certificate path to the approved local file.

1. Define the paths and create a uniquely named backup:

```bash
dbeaver_java='/Applications/DBeaver.app/Contents/Eclipse/jre/Contents/Home'
dbeaver_ca='/Users/lin.pengpeng/Downloads/zscalercert.pem'
dbeaver_backup="$dbeaver_java/lib/security/cacerts.before-zscaler-$(date +%Y%m%d-%H%M%S)"
cp -p -n "$dbeaver_java/lib/security/cacerts" "$dbeaver_backup"
cmp "$dbeaver_java/lib/security/cacerts" "$dbeaver_backup"
```

`cmp` should exit successfully with no output. Keep the backup path for recovery.

2. Check whether the alias is already installed:

```bash
"$dbeaver_java/bin/keytool" -list -cacerts -storepass changeit \
  -alias zscaler-root-ca-user-provided
```

If it exists with the expected fingerprint, skip the import. An alias-not-found error means
this alias is not installed; other errors should be investigated before continuing.

3. If absent, import the inspected certificate:

```bash
"$dbeaver_java/bin/keytool" -importcert \
  -alias zscaler-root-ca-user-provided \
  -file "$dbeaver_ca" \
  -cacerts -storepass changeit
```

Review the certificate information and answer `yes` only for the approved certificate.
Expected result: `Certificate was added to keystore`.
`changeit` is the default password for this Java certificate store, not a database password.
If the file is managed or not writable, use your organization's approved administrator process;
do not change broad filesystem permissions.

4. Repeat the alias-list command to confirm the fingerprint.
5. Reopen DBeaver and retry **Test Connection → Download**.
6. Finish saving the database connection once the test succeeds.

This repair preserves HTTPS validation. Do not disable SSL checks or switch Maven to HTTP.
It adds a trust anchor for connections using this DBeaver runtime, not just Maven, so use only
an approved CA.

The original backup created during this incident is:

```text
/Applications/DBeaver.app/Contents/Eclipse/jre/Contents/Home/lib/security/cacerts.before-zscaler-20261223
```

To undo only this import, quit DBeaver and remove the exact alias:

```bash
/Applications/DBeaver.app/Contents/Eclipse/jre/Contents/Home/bin/keytool \
  -delete -alias zscaler-root-ca-user-provided -cacerts -storepass changeit
```

Removing it may make Zscaler-inspected HTTPS fail again. Restoring a whole backup can also
discard later truststore changes; use a full restore only after checking that it is still appropriate.

**Upgrades:** DBeaver updates can replace its bundled Java and truststore. If this error returns,
inspect the new installation and reapply the approved CA as needed. Do not overwrite a new
Java truststore wholesale with an old backup.

[DBeaver's corporate-CA guidance](https://dbeaver.com/docs/dbeaver/Importing-CA-certificates-from-your-local-Java-into-DBeaver/)
also explains why bundled Java may need corporate certificates. This procedure adds one approved
CA instead of replacing the entire certificate store.

### Optional fallback: use an existing JDBC JAR

If downloads remain unavailable, a trusted local driver can be added through
**Edit Driver → Libraries → Add File**. The compatible JAR found on this Mac was:

```text
/Users/lin.pengpeng/.m2/repository/com/microsoft/sqlserver/mssql-jdbc/13.2.1.jre11/mssql-jdbc-13.2.1.jre11.jar
```

Replace the unresolved core `mssql-jdbc` library reference with the local JAR; avoid loading multiple
core versions. Do not select a `-sources.jar`. This avoids downloading that driver but does not
repair certificate trust or supply every dependency needed for Azure authentication.
The certificate repair above succeeded, so this fallback was not needed.

## 5. Configure Azure SQL Managed Instance connections

### Choose the driver

Select **SQL Server** in the database catalog, then **Azure SQL Server** on the driver screen.
The ordinary **SQL Server** option also works with Azure SQL Managed Instance.

Inspection of the installed DBeaver 26.3.1 driver definitions confirmed that both use
`com.microsoft.sqlserver.jdbc.SQLServerDriver` and the same Microsoft JDBC artifact.
The Azure definition additionally lists the optional Microsoft authentication library `msal4j`.
This does not mean it automatically signs you in or gives you access.

### Use the correct identity

The API App Services use managed identities such as `cad-dev-nerdsapi-v3`.
Those are application identities, not usernames to enter on your Mac.
Your desktop connection needs your own authorized database access.

The December 24 `NERDS_DEV` screenshot confirms **Active Directory - Password**, not MFA or MSI.
The username shown is `lin.pengpeng@mayo.edu`; another user should enter their own authorized
work account. The password is masked in the screenshot and is intentionally not recorded here.

| How you are authorized to connect | Authentication choice |
|---|---|
| Work directory account and password, as configured for `NERDS_DEV` | **Active Directory - Password** |
| Work Microsoft account with interactive MFA | **Active Directory – MFA** |
| Separate SQL database login and password | **SQL Server Authentication** |
| Azure-hosted workload using its assigned identity | MSI; not the normal desktop setup |

For this documented DEV profile, use the observed password authentication method.
The earlier MFA suggestion was conditional, not the configuration ultimately shown.
For another user or environment, follow the authorized method required by the database team;
do not assume Azure hosting alone determines it. If policy requires MFA, use the approved
interactive method rather than trying to bypass that requirement with password authentication.

DBeaver documents these [SQL Server authentication choices and connection fields](https://dbeaver.com/docs/dbeaver/Database-driver-Microsoft-SQL-Server/).
Labels and availability can vary by edition/version.

### Recorded DEV configuration

Connect to the approved corporate network/VPN needed to reach the managed instance.
To review the saved profile, open **Edit Connection** for `NERDS_DEV`.
These are the values visible in its **Main** tab on December 24:

| Field | Value |
|---|---|
| Connection name | `NERDS_DEV` |
| Driver | Azure SQL Server |
| Connect by | Host |
| Host | `mcqnrd801ncsqlmi.97716e376a1c.database.windows.net` |
| Database/Schema | `nerds-dev` |
| Authentication | Active Directory - Password |
| Username | `lin.pengpeng@mayo.edu` (use your own authorized account) |
| Password | Entered, masked; not included in this guide |
| Save password | Checked |
| Show All Databases | Checked |
| Show All Schemas | Checked |
| Trust Server Certificate | Checked |

There is no separate Port field visible in this Azure driver Main tab. The driver default and
existing connection reference use `1433`. The screenshot does not expose the complete generated
URL or the `encrypt` driver property, so their exact saved values were not independently checked.
Save passwords only as permitted by organizational policy; never put them or access tokens in this guide.

**Security note — observed setting versus recommended target:** the screenshot has
**Trust Server Certificate checked**. That skips database server-certificate validation when TLS
is used; it does not itself prove that encryption is enabled. This is not the same as the Zscaler
Maven truststore repair, and that repair does not require this checkbox to be enabled.
The recommended Azure target remains `encrypt=true` and `trustServerCertificate=false`, with a
valid trusted server certificate chain. This documentation update does not change the saved setting
or establish that the checked box is necessary. Validate any change with the database/security team
and test the connection afterward.

For reference, a DEV URL using that **recommended validated-TLS configuration**, not an exact
copy of the screenshot's saved settings, is:

```text
jdbc:sqlserver://mcqnrd801ncsqlmi.97716e376a1c.database.windows.net:1433;databaseName=nerds-dev;encrypt=true;trustServerCertificate=false
```

For a new profile, click **Test Connection** and then **Finish** after success. For an existing
profile, use **Test Connection** and **OK** to save intentional edits. Driver authentication
dependencies may require an additional download.

### Environment reference

The saved profile names are confirmed by the December 24 Projects screenshot. Database and full
host mappings come from the earlier supplied NERDS reference and connection inventory; DEV's
full host and database are also visible in the new settings screenshot. Recheck if infrastructure changes.

| Saved connection | Database | Host |
|---|---|---|
| `NERDS_DEV` | `nerds-dev` | `mcqnrd801ncsqlmi.97716e376a1c.database.windows.net` |
| `NERDS_DEV2` | `nerds-dev2` | `mcqnrd801ncsqlmi.97716e376a1c.database.windows.net` |
| `NERDS_DEV3` | `nerds-dev3` | `mcqnrd801ncsqlmi.97716e376a1c.database.windows.net` |
| `NERDS_INT` | `nerds-int` | `mcqnrd901ncsqlmi.97716e376a1c.database.windows.net` |
| `NERDS_INT2` | `nerds-int2` | `mcqnrd901ncsqlmi.97716e376a1c.database.windows.net` |
| `NERDS_INT3` | `nerds-int3` | `mcqnrd901ncsqlmi.97716e376a1c.database.windows.net` |
| `NERDS_PROD` | `nerds-prod` | `mcqnrd001ncsqlmi.87ee6c734738.database.windows.net` |

The reference port is `1433`. The Azure icons in the Projects screenshot identify the seven remote
profiles; `NERDS_LOCAL` has the ordinary SQL Server icon and shows `localhost:1433`.
The other remote profiles' detailed authentication and checkbox values were not shown, so inspect
each before assuming it has identical settings. Access to one database does not imply access to the others.

The first screenshot also shows a **Disconnected** editor with **Reconnect to the database**.
That indicates the editor needs an active session, not that its saved profile has disappeared.
Reconnect the intended profile and run the identity-check query below before continuing.

## 6. Verify where a SQL editor is connected

Before investigating or changing anything, run this read-only query:

```sql
SELECT @@SERVERNAME AS ServerName,
       DB_NAME() AS DatabaseName,
       SUSER_SNAME() AS LoginName;
```

Check that the database and login match your intent. A successful connection test does not
prevent accidentally running a script against the wrong environment later.

## 7. Save reusable SQL scripts

1. Select the intended connection and open a new SQL script from **SQL Editor**.
2. Start with the identity-check query above.
3. Save with **⌘S** under the NERDS project's Scripts area, or deliberately choose a repository path.
4. Use descriptive filenames such as `check-connection.sql` or `tasklist-instrument.sql`.
5. Recheck the editor's active connection before every execution, especially when opening an older script.

Scripts saved in DBeaver's workspace are not automatically committed to this repository.
Keep passwords, access tokens, patient/specimen data, and exported results out of committed scripts.

## 8. Troubleshooting checklist

| Symptom | First check |
|---|---|
| Maven `PKIX` / certificate-path error | DBeaver's Java truststore and approved corporate CA; not SQL login settings |
| Maven artifact/version cannot be resolved | Expand Details; distinguish certificate, network, and actual version errors |
| PKIX after a DBeaver update | The bundled Java truststore may have been replaced |
| Local connection refused | Podman container status and published host port |
| Azure timeout or hostname resolution failure | Corporate routing/VPN, DNS, and approved network access |
| Login failed | Authentication method, correct identity, and database permissions |
| Cannot open requested database | Exact database name and that login's access |
| Azure MFA sign-in fails | Capture the non-secret error; check tenant/account policy and authentication dependencies |
| SQL Server certificate validation error | Investigate the database TLS chain/hostname separately; do not enable blanket trust for Azure |

For a local database backup before experiments, see
[the Podman backup/restore runbook](local-podman-mssql-backup-restore.md).
That runbook uses `nerds` in examples: adjust to the actual local database name, and never run
its restore commands against shared DEV, INT, or PROD.
