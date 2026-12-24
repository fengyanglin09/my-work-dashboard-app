# DBeaver macOS Setup And NERDS Connections

Use DBeaver for database connections and saved SQL scripts. It does not install SQL Server or automatically synchronize connections with IntelliJ. Menu labels can vary by version.

## 1. Install DBeaver Community

Download the appropriate Apple Silicon or Intel DMG from the [official download page](https://dbeaver.io/download/), then drag DBeaver into Applications. Alternatively, use Homebrew:

```bash
brew install --cask dbeaver-community
```

Use one installation method. Launch `/Applications/DBeaver.app`. The bundled application includes its Java runtime.

## 2. Organize connections

Create or select a project named **NERDS**. Keep local, DEV, INT, and PROD connections separately named, and save reusable queries in its Scripts area.

Use a distinct color for production and request database-enforced read-only permissions for investigation. A connection name, color, or client-side setting is not a substitute for database permissions.

## 3. Connect to local SQL Server

First confirm that the Podman container is running and note its published host port:

```bash
podman ps --format '{{.Names}}\t{{.Ports}}\t{{.Status}}'
```

In DBeaver, create a connection under NERDS and select **SQL Server** using the Microsoft JDBC driver, not the old jTDS driver.

### Local settings

This block is a field checklist, not a configuration file to import. Replace the port, database, and login if your container differs.

```plaintext
Connection name: NERDS_LOCAL
Driver: SQL Server (Microsoft JDBC)
Connect by: Host
Host: localhost
Port: 1433
Database: nerds-local
Authentication: SQL Server Authentication
Username: sa
encrypt: true
trustServerCertificate: true
```

Enter your container's password in DBeaver's password field. `sa` is for the existing local development setup, not a suggested shared-environment login. The database must already exist; some local runbooks use `nerds` instead of `nerds-local`.

For **Connect by: URL**, copy this JDBC URL and adjust the port/database:

```plaintext
jdbc:sqlserver://localhost:1433;databaseName=nerds-local;encrypt=true;trustServerCertificate=true
```

**Local-only exception:** `trustServerCertificate=true` bypasses server-certificate validation. Limit this exception to the known local development server; do not copy it into Azure profiles.

Select **Test Connection**, accept the Microsoft driver download if prompted, and save with **Finish** after success. If downloading fails with a PKIX error, use the certificate section below.

## 4. Configure Azure SQL connections

Connect to the approved corporate network/VPN. Create a connection using **Azure SQL Server** with the Microsoft JDBC driver. Enter the host/database from the environment reference below.

### Authentication and TLS

Use your own authorized work account, not an App Service managed-identity name.

| Authorized access method | DBeaver authentication choice |
| --- | --- |
| Directory account/password, where permitted | Active Directory - Password |
| Interactive work-account sign-in with MFA | Active Directory - MFA, where supported |
| Separate SQL login | SQL Server Authentication |
| Azure workload identity | MSI; not the normal desktop setup |

The supplied DEV setup uses **Active Directory - Password**. Confirm the approved method for each environment; if policy requires MFA, use the approved interactive method. See [DBeaver SQL Server connection documentation](https://dbeaver.com/docs/dbeaver/Database-driver-Microsoft-SQL-Server/).

Use these validated-TLS settings for new Azure profiles:

```plaintext
Driver: Azure SQL Server
Port: 1433
Username: your authorized work account
encrypt: true
trustServerCertificate: false
```

Enter passwords separately and save them only if organizational policy permits. Show All Databases and Show All Schemas are optional browsing preferences, not access grants. If no Port field is shown, verify the driver settings or use a JDBC URL with the port specified.

An existing profile may have **Trust Server Certificate** enabled. That bypasses certificate validation; it is not required by the Maven/Zscaler download repair. Review changes to existing profiles with the database/security team and test afterward. Do not bypass a certificate error just to make an Azure connection succeed.

### Environment reference

These are the supplied NERDS connection mappings, not a live inventory. Confirm with the database team if infrastructure changes. Access to one environment does not imply access to the others.

| Connection name | Database | Host group |
| --- | --- | --- |
| `NERDS_DEV` | `nerds-dev` | DEV |
| `NERDS_DEV2` | `nerds-dev2` | DEV |
| `NERDS_DEV3` | `nerds-dev3` | DEV |
| `NERDS_INT` | `nerds-int` | INT |
| `NERDS_INT2` | `nerds-int2` | INT |
| `NERDS_INT3` | `nerds-int3` | INT |
| `NERDS_PROD` | `nerds-prod` | PROD |

**DEV host**

```plaintext
mcqnrd801ncsqlmi.97716e376a1c.database.windows.net
```

**INT host**

```plaintext
mcqnrd901ncsqlmi.97716e376a1c.database.windows.net
```

**PROD host**

```plaintext
mcqnrd001ncsqlmi.87ee6c734738.database.windows.net
```

### Copyable JDBC URLs

These URLs configure the server, database, and TLS only. Set authentication and credentials separately in DBeaver. They are recommended configuration examples, not exports of tested profiles.

**NERDS_DEV**

```plaintext
jdbc:sqlserver://mcqnrd801ncsqlmi.97716e376a1c.database.windows.net:1433;databaseName=nerds-dev;encrypt=true;trustServerCertificate=false
```

**NERDS_DEV2**

```plaintext
jdbc:sqlserver://mcqnrd801ncsqlmi.97716e376a1c.database.windows.net:1433;databaseName=nerds-dev2;encrypt=true;trustServerCertificate=false
```

**NERDS_DEV3**

```plaintext
jdbc:sqlserver://mcqnrd801ncsqlmi.97716e376a1c.database.windows.net:1433;databaseName=nerds-dev3;encrypt=true;trustServerCertificate=false
```

**NERDS_INT**

```plaintext
jdbc:sqlserver://mcqnrd901ncsqlmi.97716e376a1c.database.windows.net:1433;databaseName=nerds-int;encrypt=true;trustServerCertificate=false
```

**NERDS_INT2**

```plaintext
jdbc:sqlserver://mcqnrd901ncsqlmi.97716e376a1c.database.windows.net:1433;databaseName=nerds-int2;encrypt=true;trustServerCertificate=false
```

**NERDS_INT3**

```plaintext
jdbc:sqlserver://mcqnrd901ncsqlmi.97716e376a1c.database.windows.net:1433;databaseName=nerds-int3;encrypt=true;trustServerCertificate=false
```

**NERDS_PROD**

```plaintext
jdbc:sqlserver://mcqnrd001ncsqlmi.87ee6c734738.database.windows.net:1433;databaseName=nerds-prod;encrypt=true;trustServerCertificate=false
```

Select **Test Connection** before saving. Use **Finish** for a new profile or **OK** for intentional edits to an existing profile. Azure authentication may require additional driver dependencies.

## 5. Verify the active database

Run this read-only query before working in any SQL editor, especially after reopening an old script:

```sql
SELECT @@SERVERNAME AS ServerName,
       DB_NAME() AS DatabaseName,
       SUSER_SNAME() AS LoginName;
```

Confirm the server, database, and login match the intended environment. A successful connection test does not prevent selecting the wrong connection later.

## 6. Repair Zscaler driver-download trust

Use this section only when driver-download details show a certificate-chain error such as:

```text
PKIX path building failed
unable to find valid certification path to requested target
```

A Maven artifact-resolution error alone does not prove a certificate issue. Expand **Details** first. A PKIX error contacting Maven concerns HTTPS trust for the driver repository, not the SQL password or database TLS settings. Changing **Trust Server Certificate** in a database profile will not repair Maven downloads.

DBeaver's bundled Java has its own truststore. See [DBeaver corporate-CA guidance](https://dbeaver.com/docs/dbeaver/Importing-CA-certificates-from-your-local-Java-into-DBeaver/).

### Inspect before changing trust

This diagnostic command displays the certificate chain presented by Maven; it neither installs a certificate nor proves that Java trusts it:

```bash
/Applications/DBeaver.app/Contents/Eclipse/jre/Contents/Home/bin/keytool \
  -printcert -sslserver repo1.maven.org:443
```

Obtain the approved corporate CA through IT. Verify its fingerprint against that trusted source, not merely against a certificate presented by the failing connection. PEM or DER can be used; import only the approved certificate.

Quit DBeaver with **Command+Q**. Run the following steps in the same terminal session. Adjust the application path if necessary and change the CA path if your file is elsewhere. Stop if a step fails.

### Step 1: Set paths and inspect the CA

```bash
dbeaver_java='/Applications/DBeaver.app/Contents/Eclipse/jre/Contents/Home'
dbeaver_ca="$HOME/Downloads/zscalercert.pem"
"$dbeaver_java/bin/keytool" -printcert -file "$dbeaver_ca"
```

Confirm the CA identity, validity, and SHA-256 fingerprint with IT before continuing.

### Step 2: Back up the truststore

```bash
dbeaver_backup="$dbeaver_java/lib/security/cacerts.before-zscaler-$(date +%Y%m%d-%H%M%S)"
cp -p -n "$dbeaver_java/lib/security/cacerts" "$dbeaver_backup" &&
cmp "$dbeaver_java/lib/security/cacerts" "$dbeaver_backup" &&
printf 'Verified backup: %s\n' "$dbeaver_backup"
```

Continue only after the verified-backup message appears. Keep that path for recovery. If the truststore is managed or not writable, use the approved administrator process; do not loosen filesystem permissions.

### Step 3: Check the alias

```bash
"$dbeaver_java/bin/keytool" -list -v -cacerts -storepass changeit \
  -alias zscaler-root-ca-user-provided
```

If the alias exists and its fingerprint matches the approved CA, skip the import. If it exists with a different certificate, stop and consult IT. An alias-not-found error permits proceeding to the import; other errors need investigation.

### Step 4: Import the approved CA if absent

This modifies DBeaver's Java truststore. It trusts that CA for connections using this runtime, not just Maven.

```bash
"$dbeaver_java/bin/keytool" -importcert \
  -alias zscaler-root-ca-user-provided \
  -file "$dbeaver_ca" \
  -cacerts -storepass changeit
```

Review the prompt and answer **yes** only for the approved certificate. Expected result: `Certificate was added to keystore`.

`changeit` is the default Java truststore password, not a database credential. If your organization changed it, obtain the approved procedure rather than assuming this value works.

### Step 5: Verify and retry

```bash
"$dbeaver_java/bin/keytool" -list -v -cacerts -storepass changeit \
  -alias zscaler-root-ca-user-provided
```

Check the fingerprint, reopen DBeaver, and retry **Test Connection > Download**. Do not disable HTTPS validation or switch Maven to HTTP.

### Updates and rollback

Updates can replace DBeaver's bundled Java/truststore. If the error returns, inspect the updated installation and reapply only the approved CA if needed; do not overwrite a new truststore wholesale with an old backup.

Only when undoing this specific import, quit DBeaver and confirm the alias belongs to the certificate you added before running:

```bash
/Applications/DBeaver.app/Contents/Eclipse/jre/Contents/Home/bin/keytool \
  -delete -alias zscaler-root-ca-user-provided -cacerts -storepass changeit
```

Removing it may break Zscaler-inspected HTTPS again. Restoring an entire backup can discard subsequent trust changes.

### Optional JDBC JAR fallback

If downloads remain unavailable, obtain a compatible Microsoft JDBC JAR from an approved source and use **Edit Driver > Libraries > Add File**. Replace the unresolved core driver reference rather than loading multiple core versions. Do not select a sources JAR. This supplies the driver only; it does not repair HTTPS trust or necessarily supply Azure authentication dependencies.

## 7. Save reusable SQL scripts

1. Select the intended connection and open a new script from **SQL Editor**.
2. Run the identity-check query above.
3. Save with **Command+S** in the NERDS project's Scripts area or an intentional repository location.
4. Use names such as `check-connection.sql` or `tasklist-instrument.sql`.
5. Recheck the active connection before every execution.

A disconnected editor needs an active session; reconnect the intended profile and verify its identity. Workspace scripts are not automatically version-controlled. Keep passwords, tokens, patient/specimen data, and exported results out of committed scripts.

## Troubleshooting

| Symptom | First check |
| --- | --- |
| Maven PKIX/certificate-path error | DBeaver Java truststore and approved corporate CA |
| Maven artifact/version cannot be resolved | Expand Details; distinguish certificate, network, and version failures |
| Download fails after an update | Bundled Java/truststore may have changed |
| Local connection refused | Podman container and published host port |
| Azure timeout or DNS failure | Corporate network/VPN, routing, and hostname |
| Login failed | Authentication method, identity, and permissions |
| Cannot open database | Exact database name and login access |
| MFA sign-in fails | Tenant/account policy and authentication dependencies; capture only non-secret errors |
| SQL Server certificate error | Database TLS chain/hostname; do not enable blanket trust for Azure |

For local backups, see [Back Up And Restore Local NERDS Database](local-podman-mssql-backup-restore.md). Adjust its example database name to your local setup. Never run its restore commands against shared DEV, INT, or PROD.
