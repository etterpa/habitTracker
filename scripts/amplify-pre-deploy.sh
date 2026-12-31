#!/usr/bin/env bash
set -euo pipefail

# CDK needs an explicit account/region during `ampx pipeline-deploy` on CodeBuild.
if [ -z "${AWS_REGION:-}" ]; then
  echo "ERROR: AWS_REGION is not set on the build job."
  exit 1
fi

export CDK_DEFAULT_REGION="${AWS_REGION}"
export AWS_DEFAULT_REGION="${AWS_REGION}"

if ! ACCOUNT="$(aws sts get-caller-identity --query Account --output text 2>/dev/null)"; then
  echo "ERROR: aws sts get-caller-identity failed."
  echo "Assign an IAM service role to this Amplify app with permission to deploy Gen 2 backends"
  echo "(Amplify console → App settings → IAM roles → Service role → AdministratorAccess-Amplify)."
  exit 1
fi

export CDK_DEFAULT_ACCOUNT="${ACCOUNT}"
echo "CDK deploy target: account=${CDK_DEFAULT_ACCOUNT} region=${CDK_DEFAULT_REGION}"