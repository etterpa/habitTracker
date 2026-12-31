# Deploy on AWS Amplify

```text
Browser → Amplify Hosting (dist/)
        → Cognito (sign-in)
        → AppSync → DynamoDB (one record per item, readable only by its owner)
```

The browser calls Cognito and AppSync directly, so no `/api` rewrite is needed.

## One-time setup

1. **Service role:** Amplify console → **App settings** → **IAM roles**. The role needs permission to deploy Gen 2 backends, such as the AWS managed policy `AmplifyBackendDeployFullAccess`.
2. **SPA rewrite:** Amplify console → **Hosting** → **Rewrites and redirects**, so that `/journal` and similar links open directly:

   ```json
   [
     {
       "source": "</^[^.]+$|\\.(?!(css|gif|ico|jpg|js|png|txt|svg|woff|woff2|ttf|map|json|webp)$)([^.]+$)/>",
       "target": "/index.html",
       "status": "200"
     }
   ]
   ```

3. **Domain:** `pellegri.no` must be attached to this Amplify app under **Hosting** → **Custom domains**. If its DNS still points at a separate S3 + CloudFront site, Amplify deploys never reach it.

## Each deploy

Push to the connected branch. `amplify.yml` deploys the backend, which writes `amplify_outputs.json`, then builds the UI with it. Each branch gets its own users and data.

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| `aws sts get-caller-identity failed` | Assign the service role (step 1) |
| `UnresolvedAccount` or insufficient permissions | Check the service role's policy |
| "Sign-in is off because no backend is deployed" | The UI was built without `amplify_outputs.json`; check the backend phase of the build |
| Confirmation email missing | Check spam. Cognito's default sender has a low daily limit; configure Amazon SES for real traffic |
