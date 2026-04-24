# Deployment

Deployments are automated through GitHub Actions. A push to `main` triggers the
staging deployment; a tagged release triggers production.

## Environments

- `staging` — mirrors production, uses synthetic data
- `production` — serves real traffic behind a CDN

## Rollback

To roll back, revert the offending commit and let the pipeline redeploy. Do
not roll back by retagging — it confuses the release history.
