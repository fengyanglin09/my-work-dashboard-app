# NERDS Local Run Quick Reference

Use this page to start the NERDS API from IntelliJ. The related `10-configuration-reference.md` remains in the NERDS API repository for deeper configuration explanations.

> **Keep passwords local.** The strings below contain `<your-local-sa-password>` and `<your-password>`. Type the real value only into the IntelliJ run configuration (`.idea/` is git-ignored), never into this file. The `nerds-dev` one is your Mayo account password.

---

## Start Here

1. In IntelliJ, open **Run > Edit Configurations > `NerdsApiApplication`**.
2. Select **Environment variables**.
3. Choose the configuration that matches the database you need.
4. Replace the password placeholder in both datasource URLs.
5. Paste the complete line, keeping the double quotes exactly as written.

| Use case | Choose | Important note |
| --- | --- | --- |
| Normal feature work and isolated testing | **Local database** | This is the usual and safest choice. |
| You need current shared development data | **Shared `nerds-dev` database** | Any save through the API changes the shared environment. |

## Local Database

Use this configuration for your local SQL Server database. Replace `<your-local-sa-password>` in both datasource URLs with the password for your local `sa` account.

```env
AzureKeyVaultBaseUrl=https://cad-dev-napi-v3nc-kv.vault.azure.net;AzureWebJobsStorage="UseDevelopmentStorage=true";NerdsToSoftTestResultsQueueName=nerds-local;spring.datasource.reporting.url="jdbc:sqlserver://localhost:1433;databaseName=nerds-local;encrypt=true;trustServerCertificate=true;user=sa;password=<your-local-sa-password>";spring.datasource.url="jdbc:sqlserver://localhost:1433;databaseName=nerds-local;encrypt=true;trustServerCertificate=true;user=sa;password=<your-local-sa-password>";spring.profiles.active=localdb;useIntelliJAzureCredentials=CLI
```

Seven settings. You confirmed this exact line starts the app (2026-12-02, after the two telemetry settings were removed). The local database should be named `nerds-local` and listen on port `1433`.

## Shared `nerds-dev` Database

Use this only when you need dev data. It is the team's shared database, so anything you save through the API changes it for everyone. Replace `<your-password>` (it appears in both URLs) with your Mayo account password. Read the shared-development details below before using it.

```env
AzureKeyVaultBaseUrl=https://cad-dev-napi-v3nc-kv.vault.azure.net;AzureWebJobsStorage="UseDevelopmentStorage=true";NerdsToSoftTestResultsQueueName=nerds-local;spring.datasource.url="jdbc:sqlserver://mcqnrd801ncsqlmi.97716e376a1c.database.windows.net:1433;database=nerds-dev;user=lin.pengpeng@mayo.edu;password=<your-password>;authentication=ActiveDirectoryPassword;encrypt=true";spring.flyway.enabled=false;spring.profiles.active=localdb;useIntelliJAzureCredentials=CLI;spring.datasource.reporting.url="jdbc:sqlserver://mcqnrd801ncsqlmi.97716e376a1c.database.windows.net:1433;database=nerds-dev;user=lin.pengpeng@mayo.edu;password=<your-password>;authentication=ActiveDirectoryPassword;encrypt=true"
```

### Shared Development Safeguards

- Keep `spring.flyway.enabled=false`; local-only migrations must not run against the shared database.
- Keep `AzureWebJobsStorage="UseDevelopmentStorage=true"` and `NerdsToSoftTestResultsQueueName=nerds-local` so storage and result-queue activity stays local.
- Any `POST`, `PUT`, `PATCH`, or `DELETE` request can change shared development data.
- Before using shared development data, update your checkout and confirm it matches `origin/develop`.

```shell
git pull --ff-only
git fetch
git log HEAD..origin/develop
```

---

## Before You Run

| Check | How |
|---|---|
| Local SQL Server is up on port 1433, with a database named `nerds-local` and the `sa` login from the string | Connect with the `@localhost` data source in IntelliJ |
| You are signed in to Azure CLI | `az account show` prints your account. If not, run `az login`. |
| Azurite is running, if you touch documents or the results queue | Ports 10000 to 10002 (`AzureWebJobsStorage=UseDevelopmentStorage=true` points at it) |

Run these checks before starting the API:

```shell
az account show
lsof -nP -iTCP:10000 -sTCP:LISTEN
lsof -nP -iTCP:10001 -sTCP:LISTEN
lsof -nP -iTCP:10002 -sTCP:LISTEN
```

After startup, open [Swagger UI](http://localhost:8080/swagger-ui.html) to confirm the API is available.

---

## Why These Settings Matter

| Setting | What it is for | Details |
|---|---|---|
| `spring.profiles.active=localdb` | Loads `application-localdb.yaml`: the local Flyway folder, SQL echoed to the log, the `qa.*` bypass switches on, the dev Soft address. | NERDS API configuration reference: profile settings |
| `spring.datasource.url` | The **PRIMARY** database: your local SQL Server. The `user=` and `password=` inside the URL are the login. | NERDS API configuration reference: database |
| `spring.datasource.reporting.url` | The **REPORTING** connection, pointed at the same local database. **Keep it.** The app starts without it, but the first reporting query (reports, history and similar) then uses the dev vault's URL, which signs in with a managed identity and fails on a laptop. | NERDS API configuration reference: local reporting database |
| `AzureKeyVaultBaseUrl` | Address of the dev Key Vault. The app reads its Soft, ODM, Cleo and Entra settings from there at start-up. Unset means the vault is skipped. | NERDS API configuration reference: Azure sign-in and Key Vault |
| `useIntelliJAzureCredentials=CLI` | Sign in to the vault with your `az login` session. Any value also makes the app ignore the vault's database, storage and queue values, so you never touch the shared ones. | NERDS API configuration reference: Azure sign-in and Key Vault |
| `AzureWebJobsStorage="UseDevelopmentStorage=true"` | Use the local storage emulator (Azurite) instead of real Azure Storage. | NERDS API configuration reference: Azure Storage and results queue |
| `NerdsToSoftTestResultsQueueName=nerds-local` | A local queue name, so results you post never reach a shared queue. | NERDS API configuration reference: Azure Storage and results queue |

**Left out on purpose.** Older run configurations also carried two telemetry settings. Neither is needed:
- `APPLICATIONINSIGHTS_CONNECTION_STRING` tells the Application Insights Java agent where to send telemetry. It does something only if the app also starts with `-javaagent:<path>/applicationinsights-agent-<version>.jar` in the VM options, which no run configuration on this machine has.
- `azure.activedirectory.allow-telemetry=true` is read by nothing: no NERDS code and no Azure or MSAL library on the classpath contains the name. It was copied from a teammate's run configuration (commit `c674740af`, October 2025).

---

## Common Startup Problems

| What you see | Cause | Fix |
|---|---|---|
| `ReportingDB-ConnectionPool - Starting...`, then repeated `No route to host: /169.254.169.254:80` | The reporting URL is missing, so the vault's managed-identity one is used. It shows up on the first reporting request, not at start-up | Put `spring.datasource.reporting.url` back |
| Start-up fails while reading the vault | Your Azure CLI sign-in is missing or expired | `az login`, then restart |
| `'url' must start with "jdbc"` | The database URL is still the placeholder | Check `spring.datasource.url` is in the string |
| `Could not resolve placeholder 'AzureWebJobsStorage'` (or another name) | The vault was not loaded, or a variable is missing. For `NerdsToSoftTestResultsQueueName` and `AzureWebJobsStorage` the vault's copy is removed on purpose, so they must be in your string | Check `AzureKeyVaultBaseUrl` and your sign-in, and that both names are in the string |
| The same error for `NerdsToSoftTestResultsQueueName` while the string looks complete | The profile setting is misspelt (`spring.profile.active`), so `application-localdb.yaml` is not loaded | Write `spring.profiles.active=localdb`, with the **s** |
| `IntelliJ authentication not available` after switching to `INTELLIJ` | The Azure Toolkit plugin holds no sign-in, or its saved one expired | Sign in again through the plugin, or stay on `CLI` |
| `Failed to authenticate the user ... (Authentication=ActiveDirectoryPassword)` with `FailedAuthentication`, repeated | With the `nerds-dev` string: the password in the URL was rejected | Retype the password before trying again. |
| 500 errors on the review pages, and `Invalid object name '...'` in the API console (seen with `'TestConsultants'`) | The `nerds-dev` database is ahead of your code: a newer migration renamed or added a table | Run `git pull --ff-only` on `develop`, reimport Maven if `pom.xml` changed, then restart. |

More symptoms are in section 6 of `10-configuration-reference.md` in the NERDS API repository.

---

## Shared `nerds-dev` Details

What differs from the local string, and what to know:

| Part | What it does here |
|---|---|
| `spring.datasource.url="jdbc:sqlserver://...nerds-dev;user=...;password=...;authentication=ActiveDirectoryPassword;encrypt=true"` | The PRIMARY database is the shared dev one. `ActiveDirectoryPassword` signs in with your Mayo account, so the user and password sit in the URL. |
| `spring.datasource.reporting.url="..."` | The REPORTING connection, pointed at the same dev database with the same sign-in. **Needed:** without it the vault's reporting URL is used, and a laptop cannot sign in to that one. |
| `encrypt=true` inside the URL | A SQL Server driver option: encrypt the connection (TLS) between the app and the database. Azure SQL requires it. |
| `spring.flyway.enabled=false` | **Keep it.** With the `localdb` profile, Flyway would run the local-only script `db/migration_local/V1_879_1__...sql` (an UPDATE on the `Tests` table) on dev, out of order, plus any migration your checkout has that dev lacks. |
| `spring.profiles.active=localdb` | Loads `application-localdb.yaml`: all the `qa.*` bypass switches on, and SQL parameter values logged at `trace` level, which prints dev data in your console. |
| `NerdsToSoftTestResultsQueueName=nerds-local` and `AzureWebJobsStorage="UseDevelopmentStorage=true"` | Keep the queue and storage local, so nothing you do reaches a shared queue. |

- **Two settings do nothing.** The standalone `encrypt=true` and `trustServerCertificate=true` are separate environment variables, and nothing reads them. The URL carries its own `encrypt=true`. You can delete both. (Inside a URL, `trustServerCertificate=true` means "accept any server certificate". A local SQL Server needs that, Azure SQL does not.)
- **The reporting URL is in the string, and it matters.** It is the same URL as the primary one. You confirmed on 2026-12-02 that adding it made the app work. Without it the vault's reporting URL is used, which signs in with a managed identity and fails on a laptop. The app still starts without it, because the reporting pool connects only on the first reporting query (reports, history, tasklist and lot queries, control and reporting rules, diagnostics), so the failure shows up only when a request reaches one. An empty value is an alternative; see **Common Adjustments** below.
- **Starting does not change the database, but using it can.** Flyway is off, Hibernate is set not to alter tables, and the start-up hooks only read. Any request that saves (the UI, or a POST, PUT, PATCH or DELETE in Swagger) writes to `nerds-dev` as you.
- **Dev can be ahead of your code, and this has already bitten.** On 2026-12-03 the review pages returned 500 with `Invalid object name 'TestConsultants'`. Dev had `V1_1069` applied, which renames `TestConsultants` to `NerdsTestConsultants` and adds `InterpretiveCommentConsultants`, while the checkout (`develop` @ 82f816430) still queried the old name. Pulling `develop` (PR 611168, @ d417b1cc5) fixed the mismatch. Before using this string, run `git fetch` and check `git log HEAD..origin/develop` is empty. On 2026-12-02 dev's history held 651 applied scripts, the latest `V1_1069`.
- **If the sign-in fails** with `FailedAuthentication`, stop and check the password before retrying. The driver retries about 19 times per start, which can lock an account. The `nerds-dev` data source in IntelliJ (Test Connection) is a quick check. A password-free alternative, which I have not tried, is `authentication=ActiveDirectoryDefault`, which uses your `az login` session.

---

## Common Adjustments

- **Use a different local database:** change `databaseName=` in **both** URLs, keeping them identical.
- **Send telemetry from your machine (rarely wanted):** add `APPLICATIONINSIGHTS_CONNECTION_STRING=<connection string>` to the environment variables and `-javaagent:<path to applicationinsights-agent-3.7.10.jar in ~/.m2>` to the VM options. A 2025 teammate configuration also added `--add-opens java.base/java.lang=ALL-UNNAMED`. The connection string is in the commented-out line of `.vscode/nerds-local.env.example`. I have not tried this setup.
- **Sign in through IntelliJ instead of `az`:** change `CLI` to `INTELLIJ`, after signing in through the Azure Toolkit plugin. Its saved sign-in on this machine was last updated 2026-05-07, so expect to sign in again.
- **Make reporting use the primary database without repeating the URL:** give `spring.datasource.reporting.url` an explicit empty value, for example the VM option `-Dspring.datasource.reporting.url=` (an environment variable `SPRING_DATASOURCE_REPORTING_URL=` should do the same). An empty value from your own settings beats the vault's, and the code treats an empty URL as "not configured", so it falls back to the primary pool. Tested in isolation with the project's Spring Boot jars (all three forms); not tried in IntelliJ.
- **Run from a terminal instead:** use the `start-api` skill (`.claude/skills/start-api/SKILL.md`). It passes dotted names such as `spring.datasource.url` as `-D` options.

---

_Last verified: 2026-12-02. Both strings are the ones you pasted, with the passwords replaced by placeholders. You confirmed on 2026-12-02 that each starts the app (the `nerds-dev` one only once the reporting URL was added); I did not run either myself. That the reporting pool connects only on first use was tested in isolation with the project's Spring Boot and Hikari jars. The deeper explanations remain in `10-configuration-reference.md` in the NERDS API repository._
