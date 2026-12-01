# SMASH App Specifics

## App Overview

**SMASH (Specimen Management and Specimen Handling)** is a full-stack clinical laboratory
application at Mayo Clinic for managing exceptional specimens and specialized testing workflows.
It integrates with laboratory information systems to retrieve patient and test results, tracks
specimen handling and laboratory investigations, and supports technologist documentation, reviewer
and consultant workflows, and report generation.

The application combines an Angular frontend with Java/Spring Boot REST APIs and PostgreSQL
persistence. Its containerized Google Cloud infrastructure is provisioned through Terraform and
supported by automated build pipelines.

**Tech stack:** Java, Spring Boot, Spring Security, Spring Data JPA, Angular 17, TypeScript,
RxJS, PrimeNG, Bootstrap, PostgreSQL, Liquibase, Maven, Docker, Terraform, Google Cloud
(Cloud Run, Cloud SQL, Artifact Registry, Secret Manager, and Cloud Build), Azure DevOps, and
Microsoft Entra ID authentication.

## Dependency App

`CliApi`

Endpoints:

1. `/v1/Sslv/SampleInfo`
2. `/v1/Sslv/Result`
3. `/v1/SoftMic/Patient/getDemographics`

## Dependency Auth Server

`Azure Entra ID`

1. Azure Tenant ID: `a25fff9c-3f63-4fb2-9a8a-d9bdd0321f9a`
2. App roles: `ADMINISTRATOR`, `TECH`, `SPECIALIST`, `CONSULTANT`
