# LISTIT-PLUS App Specifics

## App Overview

**LISTIT (LIST-IT)** stands for **Laboratory Information System Test Information Tracking**.

LIST-IT PLUS is a full-stack laboratory test-implementation tracking application for Mayo Clinic's
Department of Laboratory Medicine and Pathology. It modernizes a legacy Spring MVC/JSP system and
supports request intake, configurable workflows, test identifiers, implementation tracking,
role-based access, and automated notifications, with Microsoft Graph and SFTP integrations.

**Tech stack:** Angular 21, TypeScript, Angular Material, NgRx, RxJS, Java 21, Spring Boot,
Spring Security with OAuth2/OIDC, Spring Data JPA, jOOQ, Microsoft SQL Server, Liquibase, Maven,
Spock, and Vitest.

## Database Connections

| Environment | JDBC connection string |
| --- | --- |
| Dev | `jdbc:jtds:sqlserver://ROEFDN835Q/dlmp_listit_dev;domain=MFAD;useNTLMv2=true` |
| INT / Test | `jdbc:jtds:sqlserver://ROEFDN930Q/dlmp_listit_int;domain=MFAD;useNTLMv2=true` |
| Prod | `jdbc:jtds:sqlserver://ROEFDN042Q/dlmp_listit_prod;domain=MFAD;useNTLMv2=true` |

## Work Accounts

| Environment | Work account |
| --- | --- |
| Non-prod | `WA06691` |
| Prod | `TU01163` |

## Notes

- The connection strings use jTDS SQL Server connections with the `MFAD` domain and NTLMv2.
- Non-prod work account applies to development and integration/test access unless a more specific environment account is confirmed.
