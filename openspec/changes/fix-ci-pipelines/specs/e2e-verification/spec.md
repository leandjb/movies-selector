## ADDED Requirements

### Requirement: Live smoke failures are attributable from the job output
When a live smoke journey fails, the job output SHALL name the failing journey, the engine, and the underlying error, including the HTTP status of any failed real-service request. This SHALL hold without repository credentials and without rerunning the job. Reporting SHALL NOT change the non-blocking behavior of the live smoke.

#### Scenario: Failed journey names its cause
- **WHEN** a live smoke journey fails in one engine because a real-service request returned an error status
- **THEN** the job output names the journey, the engine, and the status of that request

#### Scenario: Reporting does not block deployment
- **WHEN** a live smoke job fails
- **THEN** no deployment job is affected and no deployment is rolled back
