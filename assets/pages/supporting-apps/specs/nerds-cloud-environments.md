# NERDS Cloud Environments

## Microsoft Azure Server URLs

### Environment Purpose

| Environment | Purpose |
| --- | --- |
| DEV / INT | Development work for future releases. |
| DEV2 / INT2 | Current UAT release; moves to production when ready. |
| DEV3 / INT3 | New NERDS tests that release on a separate schedule. |
| DEV4 / INT4 | Development work for Automation Enhanced NERDS (AEN). |

## NERDS UI - Angular App

| Environment | UI URL | Azure app service |
| --- | --- | --- |
| PROD | [nerds.mayo.edu](https://nerds.mayo.edu) | `cad-prod-nerdsui-v3` |
| INT | [nerds-int.mayo.edu](https://nerds-int.mayo.edu) | `cad-int-nerdsui-v3` |
| INT2 | [nerds-int2.mayo.edu](https://nerds-int2.mayo.edu) | `cad-int-nerdsui2-v3` |
| INT3 | [nerds-int3.mayo.edu](https://nerds-int3.mayo.edu) | `cad-int-nerdsui3-v3` |
| DEV | [nerds-dev.mayo.edu](https://nerds-dev.mayo.edu) | `cad-dev-nerdsui-v3` |
| DEV2 | [nerds-dev2.mayo.edu](https://nerds-dev2.mayo.edu) | `cad-dev-nerdsui2-v3` |
| DEV3 | [nerds-dev3.mayo.edu](https://nerds-dev3.mayo.edu) | `cad-dev-nerdsui3-v3` |

## NERDS API - Swagger

| Environment | Swagger URL | Azure app service |
| --- | --- | --- |
| PROD | [nerds-api.mayo.edu](https://nerds-api.mayo.edu/swagger-ui/index.html) | `cad-prod-nerdsapi-v3` |
| INT | [nerds-int-api.mayo.edu](https://nerds-int-api.mayo.edu/swagger-ui/index.html) | `cad-int-nerdsapi-v3` |
| INT2 | [nerds-int-api2.mayo.edu](https://nerds-int-api2.mayo.edu/swagger-ui/index.html) | `cad-int-nerdsapi2-v3` |
| INT3 | [nerds-int-api3.mayo.edu](https://nerds-int-api3.mayo.edu/swagger-ui/index.html) | `cad-int-nerdsapi3-v3` |
| DEV | [nerds-dev-api.mayo.edu](https://nerds-dev-api.mayo.edu/swagger-ui/index.html) | `cad-dev-nerdsapi-v3` |
| DEV2 | [nerds-dev2-api.mayo.edu](https://nerds-dev2-api.mayo.edu/swagger-ui/index.html) | `cad-dev-nerdsapi2-v3` |
| DEV3 | [nerds-dev3-api.mayo.edu](https://nerds-dev3-api.mayo.edu/swagger-ui/index.html) | `cad-dev-nerdsapi3-v3` |

## Database Connections

The NERDS databases run in Azure SQL Managed Instance infrastructure. Each NERDS API app service uses its matching managed identity (MSI) to connect to its database, so an individual work-account password is not used for these connections.

| Environment | Managed identity | Database | Server |
| --- | --- | --- | --- |
| DEV | `cad-dev-nerdsapi-v3` | `nerds-dev` | `mcqnrd801ncsqlmi.97716e376a1c.database.windows.net` |
| DEV2 | `cad-dev-nerdsapi2-v3` | `nerds-dev2` | `mcqnrd801ncsqlmi.97716e376a1c.database.windows.net` |
| DEV3 | `cad-dev-nerdsapi3-v3` | `nerds-dev3` | `mcqnrd801ncsqlmi.97716e376a1c.database.windows.net` |
| INT | `cad-int-nerdsapi-v3` | `nerds-int` | `mcqnrd901ncsqlmi.97716e376a1c.database.windows.net` |
| INT2 | `cad-int-nerdsapi2-v3` | `nerds-int2` | `mcqnrd901ncsqlmi.97716e376a1c.database.windows.net` |
| INT3 | `cad-int-nerdsapi3-v3` | `nerds-int3` | `mcqnrd901ncsqlmi.97716e376a1c.database.windows.net` |
| PROD | `cad-prod-nerdsapi-v3` | `nerds-prod` | `mcqnrd001ncsqlmi.87ee6c734738.database.windows.net` |
