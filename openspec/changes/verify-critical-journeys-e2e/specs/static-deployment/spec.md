# Spec Delta

## MODIFIED Requirements

### Requirement: Site deploys to GitHub Pages automatically
A push to `main` SHALL build the site and publish it to `https://leandjb.github.io/movies-selector/` through GitHub Actions, using only free GitHub features. Publishing MUST NOT happen unless the full automated suite passes in the same run. That suite includes the hermetic end-to-end level in Chromium, Firefox, WebKit, and Chromium 79. The post-deploy live smoke SHALL NOT gate or roll back publishing.

#### Scenario: Green push deploys
- **WHEN** a commit is pushed to `main` and every test level passes
- **THEN** the workflow builds the site and deploys it to GitHub Pages

#### Scenario: Red push does not deploy
- **WHEN** a commit is pushed to `main` and any test fails
- **THEN** the deploy job does not run and the published site is unchanged

#### Scenario: An engine failure blocks deployment
- **WHEN** a commit is pushed to `main` and the hermetic end-to-end level fails in any one of Chromium, Firefox, WebKit, or Chromium 79
- **THEN** the build and deploy jobs do not run

#### Scenario: Live smoke does not gate deployment
- **WHEN** the post-deploy live smoke fails after a successful deployment
- **THEN** the published site stays deployed and the failure is reported only by the live smoke workflow
