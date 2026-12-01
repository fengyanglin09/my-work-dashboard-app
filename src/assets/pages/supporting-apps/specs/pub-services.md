# Pub Services App Specifics

## App Overview

**Genomics Publication Services** is a cloud-based REST API and Java SDK for integrating
genomics-literature data into downstream applications. It searches PubMed and GeneReviews,
retrieves publication details, and stores and compares search results over time.

The service supports authenticated access and provides a consistent interface for publication-data
search and retrieval.

**Tech stack:** Java, Spring Boot, PostgreSQL, Google Cloud SQL, Secret Manager, Cloud Build,
Docker, Maven, and Azure Active Directory.

## Client Apps

1. [NGS Workbench (NGSWB)](https://cadwiki.mayo.edu/dokuwiki/doku.php?id=application:ngswb)
2. [Microarray Workbench (MaWB/ACGH)](https://cadwiki.mayo.edu/dokuwiki/doku.php?id=application:acgh)
3. [Mayo Gene Knowledge (MGK)](https://cadwiki.mayo.edu/dokuwiki/doku.php?id=application:mgk)
