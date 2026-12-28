import { ResourceCategory } from '../../../core/model/cheatsheet.model';
import { doc, download, link } from '../../../core/model/resource-item.factory';

export const APP_RESOURCES: ResourceCategory[] = [
    {
        id: 0,
        label: 'Laptop Setup',
        activeItemId: 'laptop-setup',
        name: 'laptop-setup',
        description: 'Laptop Setup app-specific resources',
        resources: [
            {
                label: 'Workstation Basics',
                items: [
                    doc('Workstation Software Checklist', 'assets/pages/app-resources/laptop-setup/workstation-software-checklist.md'),
                    doc('Set Up SSH Keys On macOS', 'assets/pages/development-resources/git/ssh-public-key-macos.md')
                ]
            },
            {
                label: 'macOS Productivity',
                items: [
                    doc('Finder Favorites And Network Share Aliases', 'assets/pages/app-resources/laptop-setup/mac-finder-favorites-quick-reference.md')
                ]
            },
            {
                label: 'Java',
                items: [
                    link('SDKMAN', 'https://sdkman.io/'),
                    doc('Install And Manage Java With SDKMAN', 'assets/pages/app-resources/laptop-setup/java-sdkman.md'),
                    doc('Java Versions With Homebrew And jEnv', 'assets/pages/development-resources/java/manage-java-versions.md'),
                    doc('JDK 21 Upgrade Plan', 'assets/pages/development-resources/java/jdk-upgrade-plan.md')
                ]
            },
            {
                label: 'Containers',
                items: [
                    link('Docker', 'https://docker.com'),
                    link('Podman', 'https://podman.io/')
                ]
            },
            {
                label: 'Database Tools',
                items: [
                    doc('DBeaver macOS Setup And NERDS Connections', 'assets/pages/app-resources/nerds/dbeaver-macos-setup.md'),
                    doc('MSSQL Local Installation - Podman macOS', 'assets/pages/development-resources/database/sql-server-mac-m4-podman.md'),
                    doc('MSSQL Local Setup Summary', 'assets/pages/development-resources/database/sql-server-mac-setup-summary.md')
                ]
            },
            {
                label: 'AI Tools',
                items: [
                    doc('Claude Code Local Setup', 'assets/pages/development-resources/ai-resources/claude-code-llm-gateway.md'),
                    doc('Claude Code CLI Commands', 'assets/pages/development-resources/ai-resources/claude-code-cli-commands.md')
                ]
            },
            {
                label: 'API Tools',
                items: [
                    doc('Client Credential API Tool Setup', 'assets/pages/development-resources/security/oauth-setup-keyrunner.md')
                ]
            },
            {
                label: 'Certificates And Connectivity',
                items: [
                    doc('Java cacerts Import Reference', 'assets/pages/app-resources/nerds/Java_cacerts_Import_Reference.md'),
                    doc('Understanding Java Keystores and Truststores', 'assets/pages/app-resources/nerds/understanding_java_keystores_truststores.md'),
                    download('Zscaler Certificate DER', 'assets/pages/app-resources/nerds/zscalercert.der'),
                    download('Zscaler Certificate PEM', 'assets/pages/app-resources/nerds/zscalercert.pem'),
                    link('Mayo Zscaler Knowledge Page', 'https://mcsm.service-now.com/now/nav/ui/classic/params/target/kb_view.do%3Fsysparm_article%3DKB0231309')
                ]
            }
        ]
    },
    {
        id: 1,
        label: 'Nerds',
        activeItemId: 'nerds',
        name: 'nerds',
        description: 'Nerds app-specific resources',
        resources: [
            {
                label: 'LocalSetup',
                items: [
                    doc('NERDS Local Setup And Run Guide', 'assets/pages/app-resources/nerds/nerds-steup.md'),
                    doc('NERDS Local Run Quick Reference', 'assets/pages/app-resources/nerds/nerds-local-run-quick-reference.md'),
                    doc('DBeaver macOS Setup And NERDS Connections', 'assets/pages/app-resources/nerds/dbeaver-macos-setup.md'),
                    doc('Set Up Git Formatting Hooks On macOS', 'assets/pages/app-resources/nerds/macos-git-hooks-formatting.md')
                ]
            },
            {
                label: 'Local Database',
                items: [
                    doc('SQL Server BACPAC Import - Podman macOS', 'assets/pages/app-resources/nerds/sqlserver_bacpac_import_podman_macos.md')
                ]
            },
            {
                label: 'Certificates And Connectivity',
                items: [
                    doc('Java cacerts Import Reference', 'assets/pages/app-resources/nerds/Java_cacerts_Import_Reference.md'),
                    doc('Understanding Java Keystores and Truststores', 'assets/pages/app-resources/nerds/understanding_java_keystores_truststores.md'),
                    download('Zscaler Certificate DER', 'assets/pages/app-resources/nerds/zscalercert.der'),
                    download('Zscaler Certificate PEM', 'assets/pages/app-resources/nerds/zscalercert.pem'),
                    link('Mayo Zscaler Knowledge Page', 'https://mcsm.service-now.com/now/nav/ui/classic/params/target/kb_view.do%3Fsysparm_article%3DKB0231309')
                ]
            },
            {
                label: 'Integration',
                items: [
                    doc('NERDS LAN Shares And Excel Files', 'assets/pages/app-resources/nerds/nerds-lan-shares.md'),
                    doc('NERDS ODM Integration', 'assets/pages/app-resources/nerds/nerds-odm-integration.md'),
                    doc('ODM Cloud Rule Designer Setup (macOS)', 'assets/pages/app-resources/nerds/odm-cloud-rule-designer-macos-onboarding.md'),
                    doc('ODM Java Version Troubleshooting', 'assets/pages/app-resources/nerds/odm-java-version-troubleshooting.md'),
                    doc('ODM Rule Synchronization And RES Connections', 'assets/pages/app-resources/nerds/odm-rule-synchronization-res-connections.md'),
                    doc('ODM Cloud Publish And Synchronize Guide', 'assets/pages/app-resources/nerds/odm-cloud-connect-publish-sync.md'),
                    doc('ODM Development Deployment And REST Testing', 'assets/pages/app-resources/nerds/odm-development-deploy-rest-keyrunner.md')
                ]
            },
            {
                label: 'Production Support',
                items: [
                    doc('Azure Application Insights Error Investigation', 'assets/pages/app-resources/nerds/azure-app-insights-error-investigation.md'),
                    doc('Azure Application Insights KQL Reference', 'assets/pages/app-resources/nerds/azure-application-insights-kql-reference.md'),
                    doc('Results Archive Workflow', 'assets/pages/app-resources/nerds/results-archive-workflow.md'),
                    doc('Premature Repeat Decision Recovery', 'assets/pages/app-resources/nerds/premature-repeat-resolution-reference.md')
                ]
            },
            {
                label: 'Creating Task Lists',
                items: [
                    doc('NERDS Task List Creation Steps', 'assets/pages/app-resources/nerds/nerds-tasklist-creation-steps.md'),
                    doc('Back Up And Restore Local NERDS Database', 'assets/pages/app-resources/nerds/local-podman-mssql-backup-restore.md')
                ]
            },
            {
                label: 'Sprint And Story Management',
                items: [
                    doc('Story Management Guide', 'assets/pages/app-resources/nerds/story-management-guide.md')
                ]
            },
            {
                label: 'App Specs',
                items: [
                    doc('NERDS Enums And Statuses', 'assets/pages/app-resources/nerds/nerds-enums-and-statuses.md'),
                    doc('Lot, Plate, And Slide Lab Process', 'assets/pages/app-resources/nerds/lot-plate-slide-lab-process.md'),
                    doc('Test Configuration And Specimen Ordering', 'assets/pages/app-resources/nerds/nerds-test-configuration-and-specimen-ordering.md'),
                    doc('Swagger Manual Endpoints', 'assets/pages/app-resources/nerds/nerds-swagger.md')
                ]
            }
        ]
    },
    {
        id: 2,
        label: 'LIST-IT PLUS',
        activeItemId: 'listit',
        name: 'listit',
        description: 'LIST-IT PLUS application resources',
        resources: [
            {
                label: 'App Knowledge',
                items: [
                    doc('Essential Application Knowledge', 'assets/pages/app-resources/listit/essential-app-knowledge.md')
                ]
            }
        ]
    }
];
