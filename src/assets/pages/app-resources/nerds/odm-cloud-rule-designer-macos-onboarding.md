# IBM ODM on Cloud Rule Designer — macOS onboarding

Verified during a setup session on **December 16, 2026**, on an Apple Silicon Mac.

This guide covers downloading Eclipse, installing the cloud Rule Designer plug-ins, configuring update sites, importing an IT-provided Zscaler CA certificate, and authenticating to the cloud portal. It stops before importing or publishing a decision service.

## 1. Use the versions offered by your tenant

Sign in to your **IBM ODM on Cloud portal** using company SSO. Open:

**Navigation menu → Download resources → Rule Designer**

Record the Eclipse version and Rule Designer update-site URL displayed there. Use the tenant's information when repeating this guide; the values below are the versions offered during this session, not a recommendation to use them indefinitely.

| Component | Verified setup |
| --- | --- |
| Operating system / architecture | macOS / Apple Silicon, AArch64 |
| Eclipse package | Eclipse Modeling Tools 2024-12, platform 4.34 |
| Cloud Rule Designer | 9.5.0.1-IF020, from the tenant's 2025.07 update site |
| Java running Eclipse | Bundled Eclipse JustJ Java 21.0.5 |
| Application location | `/Applications/Eclipse-ODM-Cloud/Eclipse.app` |
| Workspace | `$HOME/eclipse-workspace-odm-cloud` |

Portal URL for this team's tenant:

```text
https://cv-eims-mdf-odm.bpm.ibmcloud.com/
```

Update-site URL supplied by that portal:

```text
https://raw.githubusercontent.com/DecisionsDev/ruledesigner/2025.07-ooc-9.5.0.x/p2
```

The `9.5.0.x` repository offered **9.5.0.1-IF020** in this session. The version offered by a repository can change. Its name alone does not establish the tenant's currently running server build.

**Edition matters:** our existing Eclipse had **IBM ODM for Developers 9.6**. It did not include the cloud connection wizard. Install **IBM ODM on Cloud – Rule Designer** in the separate application described below.

## 2. Download and place Eclipse in a separate folder

For the verified setup, open the [Eclipse Modeling Tools 2024-12 package page](https://www.eclipse.org/downloads/packages/release/2024-12/r/eclipse-modeling-tools) and choose **macOS → AArch64**. For an Intel Mac, choose the matching x86_64 package instead; the runtime path in this guide would also need adjustment.

The Apple Silicon download used here was:

```text
eclipse-modeling-2024-12-R-macosx-cocoa-aarch64.dmg
```

1. Open the downloaded `.dmg`.
2. In Finder, open **Applications** and create a folder named **Eclipse-ODM-Cloud**.
3. Copy `Eclipse.app` from the disk image into that folder.
4. Launch the copied application from **Applications → Eclipse-ODM-Cloud**.
5. At the workspace prompt, choose a new folder under your home directory named `eclipse-workspace-odm-cloud`.

To print your own workspace path for copying into the dialog, run this in Terminal:

```bash
printf '%s\n' "$HOME/eclipse-workspace-odm-cloud"
```

Keep the existing local Eclipse application and workspace separate. In particular, do not open the original 9.6 workspace with this 9.5 setup. Later, import a separate copy of the learning projects and check compatibility before publishing.

## 3. Configure update sites BEFORE installing ODM

In the new Eclipse, open:

**Help → Install New Software… → Manage…**

This opens **Preferences → Install/Update → Available Software Sites**.

Configure the sites as follows for Eclipse 4.34:

| Site | State | Expected URL |
| --- | --- | --- |
| 2024-12 | Enabled | `https://download.eclipse.org/releases/2024-12` |
| The Eclipse Project Updates | Enabled | `https://download.eclipse.org/eclipse/updates/4.34` |
| IBM ODM Cloud 2025.07 | Enabled | Tenant update-site URL from step 1 |
| Latest Eclipse Simultaneous Release | Disabled | Rolling latest release |
| Latest Eclipse IDE Packages Release | Disabled | Rolling latest packages |
| JustJ JRE Updates for IDE Packages | Disabled | Rolling latest Java runtime |

If the IBM site is missing, click **Add…**:

- **Name:** `IBM ODM Cloud 2025.07`
- **Location:** paste the update-site URL from step 1.

Check the URLs, not just the display names. Click **Apply and Close**.

**Why this step matters:** our first installation pulled in `org.eclipse.search.core` version `3.17.0.v20261023-0643`, which required Java 25. Eclipse was running Java 21. That dependency prevented the ODM cloud plug-ins from starting even though installation had completed. The compatible search component in the clean Eclipse 4.34 package was `3.16.400.v20241111-2025`.

Eclipse documents that disabling a software site excludes it from update/install searches: [Available Software Sites](https://help.eclipse.org/latest/topic/org.eclipse.platform.doc.user/reference/ref-p2-siteprefs.htm).

## 4. Install cloud Rule Designer

1. Return to **Help → Install New Software…**.
2. In **Work with**, select **IBM ODM Cloud 2025.07**.
3. Select **IBM ODM on Cloud → IBM ODM on Cloud – Rule Designer**.
4. Click **Next** and allow dependency checking to complete.
5. Review **Install Details**. In this session, the selected version was `9.5.0.1-IF020`.
6. Click **Next**, review the license, and accept it if you agree.
7. Click **Finish**.

The installation used **Contact all update sites during install to find required software** with the rolling latest sites disabled as described above. A clean Install Details screen is not, by itself, proof that every dependency will start successfully; verify the wizard after restarting.

### Trust Authorities prompt

The expected update-site authority in this session was `https://raw.githubusercontent.com`, hosting the repository supplied by the IBM portal.

1. Select the checkbox beside that authority.
2. Clear **Remember selected authorities** for this one-time approval.
3. Leave **Always trust all authorities** unchecked.
4. Click **Trust Selected**.

### Trust Artifacts prompt

This installation displayed both:

- A PGP signer labeled **IBM Operational Decision Manager**.
- An **Unsigned / Unknown** group containing the cloud feature and IBM components at `9.5.0.1-IF020`.

Select each row to inspect its component list. For this verified repository and installation, both groups were selected to continue. Leave **Remember selected signers** and **Always trust all content** unchecked, then click **Trust Selected**. Component names alone are not independent proof of origin; confirm the repository is the one supplied by your tenant, and investigate unexpected items.

When installation finishes, choose **Restart Now**.

IBM's [cloud Rule Designer installation instructions](https://www.ibm.com/docs/en/odmoc?topic=services-installing-rule-designer) describe adding the tenant repository and using the cloud connection wizard.

## 5. Verify that the cloud integration loads

After restarting, the connection wizard may appear automatically. Otherwise open:

**File → Configure IBM ODM on Cloud or CP4BA aaS connection**

The wording may vary slightly by release. In this session, the wizard stated compatibility with **ODM on Cloud 2025.07**.

If the wizard appears, the cloud integration is loading. If it is missing, use the troubleshooting section before attempting to publish projects.

## 6. Configure Zscaler certificate trust for Eclipse's Java

On our company network, the first connection attempt failed with:

```text
Authentication failed
GBRSC0010E: Failed to contact server
Caused by: javax.net.ssl.SSLHandshakeException: PKIX path building failed
unable to find valid certification path to requested target
```

The failure occurred while contacting the authentication service at `www.bpm.ibmcloud.com`. This was a Java certificate-validation problem, not evidence of an incorrect SSO password.

The browser and Eclipse can use different certificate stores. Think of the Java truststore as Eclipse's own list of trusted certificate authorities: company trust in the browser does not automatically populate that list.

Obtain your organization's Zscaler or custom corporate CA certificate from IT, or export it from the company-managed certificate store following IT's instructions. In this session, the user confirmed that `zscalercert.der` was from an approved company source. Do not use an arbitrary certificate downloaded from a search result.

Zscaler documents the need to add the organization's CA to applications that use their own truststores: [Application-specific trust stores](https://help.zscaler.com/zia/adding-custom-certificate-application-specific-trust-store).

### 6.1 Quit cloud Eclipse and set the paths

Save the IT-provided certificate as `zscalercert.der` in your Downloads folder. **Quit cloud Eclipse** before changing the truststore.

Run the following commands in the **same Terminal window**, in order. `$HOME` automatically uses the current user's home directory. These commands target the specific bundled Java version verified in this guide.

```bash
ODM_CLOUD_DIR="/Applications/Eclipse-ODM-Cloud/Eclipse.app/Contents/Eclipse"
ODM_CLOUD_JRE="$ODM_CLOUD_DIR/plugins/org.eclipse.justj.openjdk.hotspot.jre.full.macosx.aarch64_21.0.5.v20241023-1957/jre"
ODM_CA_FILE="$HOME/Downloads/zscalercert.der"
ODM_TRUSTSTORE="$ODM_CLOUD_JRE/lib/security/cacerts"

ls -l "$ODM_CLOUD_JRE/bin/keytool" "$ODM_TRUSTSTORE" "$ODM_CA_FILE"
```

All three paths must exist. If any is missing, stop and correct the path before proceeding.

To check which Java runtime Eclipse actually uses:

```bash
awk '/^-vm$/ { getline; print; exit }' "$ODM_CLOUD_DIR/eclipse.ini"
```

For this setup, the output was:

```text
../Eclipse/plugins/org.eclipse.justj.openjdk.hotspot.jre.full.macosx.aarch64_21.0.5.v20241023-1957/jre/lib/libjli.dylib
```

The `jre` directory in that path must match `ODM_CLOUD_JRE`. If the installed runtime has a different version or architecture, adjust that variable. Do not import into a different JDK merely because its `keytool` happens to be on your shell's PATH.

### 6.2 Inspect the certificate

```bash
"$ODM_CLOUD_JRE/bin/keytool" -printcert -file "$ODM_CA_FILE"
```

Check the subject, issuer, validity dates, and SHA-256 fingerprint against the certificate supplied by IT. Our certificate identified **Zscaler Root CA**; another organization may use a custom corporate CA name.

### 6.3 Back up the existing truststore

```bash
ODM_TRUSTSTORE_BACKUP="${ODM_TRUSTSTORE}.before-zscaler-$(date +%Y%m%d-%H%M%S)"
cp -p "$ODM_TRUSTSTORE" "$ODM_TRUSTSTORE_BACKUP" &&
  printf 'Backup created: %s\n' "$ODM_TRUSTSTORE_BACKUP"
```

Keep the printed backup path. Proceed only after the backup succeeds. This preserves all existing trusted authorities; do not replace `cacerts` with the certificate file itself.

### 6.4 Import the certificate

```bash
"$ODM_CLOUD_JRE/bin/keytool" -importcert \
  -alias company-zscaler-root \
  -file "$ODM_CA_FILE" \
  -keystore "$ODM_TRUSTSTORE"
```

At the prompts:

1. **Enter keystore password:** enter `changeit`, the default password for this bundled truststore. This is not your company password. Terminal does not echo the characters.
2. Review the displayed certificate.
3. At **Trust this certificate?**, enter `yes` after confirming it is the approved CA.

Expected result:

```text
Certificate was added to keystore
```

If the password has been changed by IT, use the approved truststore password. Do not reset it or substitute your SSO password. If you receive a permissions error, ask IT for the appropriate access to this installation rather than changing permissions broadly.

### 6.5 Verify the imported entry

```bash
"$ODM_CLOUD_JRE/bin/keytool" -list -v \
  -alias company-zscaler-root \
  -keystore "$ODM_TRUSTSTORE"
```

Enter the truststore password. Confirm that the alias exists, the entry type is `trustedCertEntry`, and its SHA-256 fingerprint matches the approved certificate.

If the import reports that the alias already exists, use this verification command first. If the fingerprint matches, there is no need to import it again. If it differs, stop and resolve which certificate is appropriate with IT.

IBM documents importing a certificate into the JVM truststore used by Rule Designer: [Rule Designer certificate connection troubleshooting](https://www.ibm.com/support/pages/node/7278386).

## 7. Authenticate and save the cloud connection

1. Reopen **Applications → Eclipse-ODM-Cloud → Eclipse.app**.
2. Use the `eclipse-workspace-odm-cloud` workspace.
3. Open **File → Configure IBM ODM on Cloud or CP4BA aaS connection**.
4. Replace the entire sample Portal URL with:

   ```text
   https://cv-eims-mdf-odm.bpm.ibmcloud.com/
   ```

5. Click **Connect** and complete the company sign-in prompts.
6. Verify that the wizard displays your authenticated username and enables **Finish**.
7. Click **Finish** to save the configured connections.

The successful screenshot from this session showed the authenticated username and enabled Finish button after the certificate fix. That confirms authentication succeeded; it does not establish publishing or deployment permissions. Saving with Finish is the next UI action.

The URL above is the portal root. Do not use a Decision Center page, RES console page, or ruleset execution endpoint in this field. External API credentials for clients such as KeyRunner are a separate setup task.

## 8. Completion checklist

- [ ] A separate cloud Eclipse application and workspace exist.
- [ ] The installed version matches the package offered by the tenant.
- [ ] Rolling latest Eclipse/Java update sites are disabled for this pinned setup.
- [ ] The cloud connection wizard opens after restart.
- [ ] The IT-provided CA is present in the truststore of the Java runtime actually running Eclipse.
- [ ] A fresh connection attempt displays the authenticated username.
- [ ] Finish has been clicked to save the connection settings.

Next, open **Window → Perspective → Open Perspective → Other… → Rule**. Import a separate copy of the learning projects and validate them in this Rule Designer version before publishing to a distinct learning service.

## Troubleshooting and maintenance

| Symptom | Check / next action |
| --- | --- |
| Cloud connection command is absent | Check Installation Details for the **cloud** Rule Designer package, then inspect Eclipse's Error Log for plug-in startup failures. |
| Log mentions `osgi.ee=JavaSE` and `version=25` | A Java-25-dependent component may have entered the Java 21 setup. Check update sites and installed dependency versions. Do not change Java solely to hide the mismatch. |
| Rollback removes ODM but the startup problem remains | Inspect the actual dependency version. Our rollback retained the incompatible search component. A fresh copy of Eclipse from the original DMG, with pinned update sites configured before ODM installation, resolved this. |
| `PKIX path building failed` or `SSLHandshakeException` | Confirm the CA was imported into the JVM actually running Eclipse, restart, and retry. Persistent failures may require IT to check the certificate chain or proxy setup. |
| Alias already exists | Compare fingerprints with `keytool -list -v`; do not blindly delete or overwrite the entry. |
| Permission denied writing `cacerts` | Confirm the installation path and obtain the appropriate access from IT. |
| Certificate fix works until Eclipse or Java is replaced | The replacement runtime may have a new truststore. Recheck `-vm`, back up the new store, and import the approved CA again if needed. |
| Authentication succeeds but publishing fails | Check Decision Center permissions and service identity separately. Authentication does not grant publishing rights automatically. |

### Error-log location

The cloud workspace log is:

```text
~/eclipse-workspace-odm-cloud/.metadata/.log
```

It can also be inspected through Eclipse's **Error Log** view. Authentication errors may contain token-bearing URLs. Redact tokens, cookies, passwords, and authorization headers before sharing logs or screenshots.

### Recovery approach used in this session

The first installation completed but loaded an incompatible dependency. Reverting through **About Eclipse IDE → Installation Details → Installation History** removed ODM but did not restore the older search component. We then quit cloud Eclipse, renamed the broken application to `Eclipse-before-repair.app`, copied a fresh `Eclipse.app` from the DMG into the cloud application folder, and reconfigured update sites before reinstalling. The original local Eclipse and projects were kept separate throughout.

The guide places update-site configuration before installation to avoid that detour on new machines. It never requires disabling TLS certificate validation.
