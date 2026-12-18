# NERDS ODM Integration

## ODM Portal

[Open the NERDS ODM portal](https://cv-eims-mdf-odm.bpm.ibmcloud.com/)

## What ODM Is

IBM Operational Decision Manager (ODM) is a decision-management platform. It keeps business rules and decision logic in decision services that an application can call, allowing approved rule changes to be managed independently of application code.

For NERDS, use the ODM portal as the starting point for locating the applicable decision service, rule set, and deployment environment. The related source repository is available from Supporting Apps -> NERDS -> Repo -> **ODM**.

## NERDS Rulesets And Branch Strategy

NERDS has two ODM rulesets: **Consultant** and **testruns**.

### Consultant

The Consultant ruleset uses the branch structure **main -> Consultant**.

### testruns

The testruns ruleset uses these primary branches:

| Branch | Purpose |
| --- | --- |
| `Sandbox` | Reflects what is currently in production. |
| `SandboxNextRelease` | Reflects what is currently in UAT. |
| `SandboxX-XX` | Used for a specific release in development when compatibility issues prevent use of `SandboxNextRelease`. |

Other branches beneath these primary branches are feature branches. Three to four lab team members may work on rules for different tests at the same time. Each person creates a feature branch for their work, then merges finalized changes into `Sandbox` or `SandboxNextRelease`, following a workflow similar to application pull requests.

## Working With Rules Safely

1. Confirm the target environment and the decision service before viewing or changing anything.
2. Identify the rule, decision table, or rule flow that implements the requested behavior.
3. Capture the current version and expected outcome before making a change.
4. Test the change with representative inputs in the appropriate non-production environment.
5. Follow the team's review and promotion process before deploying a production rule change.

Do not assume that a rule update is isolated: one decision service can be called by multiple workflows. Confirm the scope and regression-test affected scenarios before promotion.

## Useful Terms

| Term | Meaning |
| --- | --- |
| Decision service | A deployable service that evaluates business decisions. |
| Business rule | A condition-and-action definition of business policy or logic. |
| Decision table | A tabular way to express multiple rule conditions and outcomes. |
| Rule set | The executable collection of rules used by a decision service. |

## Information To Capture For NERDS

Add project-specific details here as they become known:

- Decision-service and rule-set names used by NERDS.
- Which NERDS workflows call each service.
- Environment URLs and promotion path.
- Test cases or sample requests for validating rule changes.
- Support owner and approval process.

## References

- [IBM ODM decision automation overview](https://www.ibm.com/docs/en/dbaoc?topic=manager-decision-automation)
- [IBM ODM decision services and business rules](https://www.ibm.com/docs/en/dbaoc?topic=flow-using-odm-business-rules)
