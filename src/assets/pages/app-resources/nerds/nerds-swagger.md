# NERDS Swagger Manual Endpoints

Use this page for the shared-environment Swagger URLs and endpoints that are handy to run manually.

## Shared Environment Swagger UI

| Environment | Swagger URL | Deployment |
| --- | --- | --- |
| PROD | [https://nerds-api.mayo.edu/swagger-ui/index.html](https://nerds-api.mayo.edu/swagger-ui/index.html) | `cad-prod-nerdsapi-v3` |
| INT | [https://nerds-int-api.mayo.edu/swagger-ui/index.html](https://nerds-int-api.mayo.edu/swagger-ui/index.html) | `cad-int-nerdsapi-v3` |
| INT2 | [https://nerds-int-api2.mayo.edu/swagger-ui/index.html](https://nerds-int-api2.mayo.edu/swagger-ui/index.html) | `cad-int-nerdsapi2-v3` |
| INT3 | [https://nerds-int-api3.mayo.edu/swagger-ui/index.html](https://nerds-int-api3.mayo.edu/swagger-ui/index.html) | `cad-int-nerdsapi3-v3` |
| DEV | [https://nerds-dev-api.mayo.edu/swagger-ui/index.html](https://nerds-dev-api.mayo.edu/swagger-ui/index.html) | `cad-dev-nerdsapi-v3` |
| DEV2 | [https://nerds-dev2-api.mayo.edu/swagger-ui/index.html](https://nerds-dev2-api.mayo.edu/swagger-ui/index.html) | `cad-dev-nerdsapi2-v3` |
| DEV3 | [https://nerds-dev3-api.mayo.edu/swagger-ui/index.html](https://nerds-dev3-api.mayo.edu/swagger-ui/index.html) | `cad-dev-nerdsapi3-v3` |

## Local Swagger UI

[Open local Swagger UI](http://localhost:8080/swagger-ui/index.html#)

```text
http://localhost:8080/swagger-ui/index.html#
```

## Useful Endpoints

### Create Local QA Samples

Use this endpoint to create samples for **local development only**. Do not run it against a shared DEV, INT, or PROD environment.

| Request detail | Value |
| --- | --- |
| Method | `POST` |
| Endpoint | `/api/qa-pending-samples/create-samples` |
| Required query parameters | `noOfSamples`, `specimenType` |
| Optional query parameters | `softTests`, `withSerumNumber` |

| Parameter | Type | Purpose |
| --- | --- | --- |
| `noOfSamples` | integer | Number of samples to create. |
| `specimenType` | string | Specimen type for the generated samples, such as `SCF`. |
| `softTests` | array of strings | Standalone Soft tests to add. Omit it to create samples with no ordered standalone test. |
| `withSerumNumber` | boolean | When `true`, assign each sample a QA serum number. |

Example: create 10 local SCF samples without standalone Soft tests or QA serum numbers.

```bash
curl -X POST 'http://localhost:8080/api/qa-pending-samples/create-samples?noOfSamples=10&specimenType=SCF&withSerumNumber=false'
```

In Swagger, enter the required values, leave **softTests** empty when no standalone tests are needed, then select **Execute**.

### Load Specimens From Soft

This endpoint has two operations. Both can update existing NERDS specimens or create new ones from Soft data, so use them deliberately.

#### Get Most Recently Updated Specimens

| Request detail | Value |
| --- | --- |
| Method | `GET` |
| Endpoint | `/api/specimen/loadFromSoft` |
| Parameters | None |

Use this operation to retrieve the most recently updated specimens from Soft and update or create their NERDS specimen records.

```bash
curl -X GET 'http://localhost:8080/api/specimen/loadFromSoft'
```

#### Load Specific Orders

| Request detail | Value |
| --- | --- |
| Method | `POST` |
| Endpoint | `/api/specimen/loadFromSoft` |
| Content-Type | `application/json` |
| Request body | JSON array of specific Soft order numbers |

Use this operation when you want to load specimens for known, specific Soft orders. In Swagger, provide a JSON array of order numbers. For example:

```json
["M901033331"]
```

```bash
curl -X POST 'http://localhost:8080/api/specimen/loadFromSoft' \
  -H 'Content-Type: application/json' \
  -d '["M901033331"]'
```

For DEV3, use the same path in the DEV3 Swagger UI:

```text
POST /api/specimen/loadFromSoft
```

### Load External Tests From Soft

| Request detail | Value |
| --- | --- |
| Method | `GET` |
| Endpoint | `/api/codes/load-external-tests` |
| Parameters | None |

Use this operation to retrieve the most recently updated tests from Soft and update or create their NERDS test records. Although it uses `GET`, it can change NERDS data, so run it deliberately.

```bash
curl -X GET 'http://localhost:8080/api/codes/load-external-tests'
```

Use the same endpoint path in a shared environment's Swagger UI when needed:

```text
GET /api/codes/load-external-tests
```

Code reference: `NERDS_API/src/main/java/edu/mayo/lpea/small_custom_apps/nerds/controllers/CodeController.java:193`
