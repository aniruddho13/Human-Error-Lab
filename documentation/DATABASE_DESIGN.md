# Data model

MySQL 8.4 stores lab entities. All records have an integer primary key and timestamps. Relations shown below use indexed foreign keys. Project deletion cascades to its evidence. DemoMart has its own account, database and disposable JSON state per synthetic shopper. No cross-schema foreign keys are used.

```mermaid
erDiagram
User ||--o| UserPreferences : user
User ||--o{ Project : user
Project ||--o| ProjectSettings : project
Project ||--o{ Workflow : project
Workflow ||--o{ WorkflowStep : workflow
ErrorScenario ||--o{ WorkflowStep : scenario
ErrorCategory ||--o{ ErrorScenario : category
User ||--o{ SimulationProfile : user
Project ||--o{ SimulationRun : project
SimulationRun ||--o{ SimulationStep : run
ErrorScenario ||--o{ SimulationStep : scenario
SimulationStep ||--o| TestResult : step
TestResult ||--o{ Assertion : result
TestResult ||--o| Screenshot : result
SimulationRun ||--o{ ExecutionLog : run
Project ||--o{ Defect : project
Defect ||--o{ DefectOccurrence : defect
TestResult ||--o{ DefectOccurrence : result
SimulationRun ||--o{ DefectOccurrence : run
Defect ||--o{ DefectComment : defect
User ||--o{ DefectComment : user
SimulationRun ||--o{ FailureCluster : run
DefectOccurrence ||--o{ ReproductionAttempt : occurrence
DefectOccurrence ||--o| MinimizedSequence : occurrence
User ||--o{ Report : user
User ||--o{ Notification : user
```

