# GFR App Specifics

## App Overview

**GFR (Glomerular Filtration Rate)** is a clinical application for managing renal-clearance
testing, patient assessments, laboratory integrations, calculations, and report or worksheet
generation.

It supports patient lookup, nursing assessments, no-show tracking, clearance scheduling, LIS
integration, automated calculations, pharmacy worksheets, PDF generation, and review workflows
across multiple clearance test types.

**Tech stack:** Java 17, Spring Boot, Spring MVC/JPA/JDBC, REST and WebFlux, JPA/Hibernate,
Microsoft SQL Server, HikariCP, Maven, Angular 17, TypeScript, RxJS, Angular Material, PrimeNG,
Bootstrap, FHIR/MDM integrations, Azure web security, iText 7, Thymeleaf, Jasypt, Lombok, JUnit,
Jasmine, Karma, and Azure DevOps CI/CD.

## Dependency App

`CliApi`

Endpoints:

1. `/v1/Result/bioChem`
2. `/v1/Sslv/SampleInfo`
3. `/v1/Sslv/Result`
4. `/v1/SoftMic/Patient/getDemographics`
5. `/v1/Case/SoftId/Search`

## Dependency Auth Server

`Azure Entra ID`

1. Azure Tenant ID: `a25fff9c-3f63-4fb2-9a8a-d9bdd0321f9a`
2. App roles: `ADMINISTRATOR`, `TECH`, `NURSE`
