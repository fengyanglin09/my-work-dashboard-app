# SAA Dashboard App Specifics

## App Overview

**SAA Dashboard** is a secure, cloud-native platform that centralizes application and
infrastructure-resource catalogs with AI-assisted chat and natural-language-to-SQL exploration.

It integrates Vertex AI Gemini through Spring AI with deterministic SQL parsing, schema allow-listing,
read-only validation, and guarded query execution.

**Application stack:** Angular 21, TypeScript, Angular Material, AG Grid, Chart.js, MSAL, Java 17,
Spring Boot 3.5, Spring Data JPA, jOOQ, Liquibase, PostgreSQL/Cloud SQL, Entra ID OAuth2/OIDC,
and Microsoft Graph.

**Delivery and infrastructure:** Docker, Cloud Build, Artifact Registry, and multi-environment GCP
infrastructure provisioned with Terraform. The platform includes Cloud Run, Cloud SQL private IP,
VPC connectors, Private Service Connect, IAM, Secret Manager, Cloud Storage, HTTPS load balancing,
Cloud Armor, and Cloud DNS.
