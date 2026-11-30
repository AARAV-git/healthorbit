#!/usr/bin/env bash
# One-command deploy / redeploy of the whole HealthOrbit stack (backend + website).
#   SES_SENDER=you@example.com ./deploy.sh
# Optional: REGION (default ap-south-1), BEDROCK_MODEL_ID
set -euo pipefail

REGION="${REGION:-ap-south-1}"
: "${SES_SENDER:?Set SES_SENDER to your SES-verified sender email, e.g. SES_SENDER=you@example.com ./deploy.sh}"
BEDROCK_MODEL_ID="${BEDROCK_MODEL_ID:-anthropic.claude-3-haiku-20240307-v1:0}"
HOSTING_STACK="healthorbit-web"
API_STACK="healthorbit"
out() { aws cloudformation describe-stacks --region "$REGION" --stack-name "$1" --query "Stacks[0].Outputs[?OutputKey=='$2'].OutputValue" --output text; }

echo "==> 1/5  Website hosting (S3 + CloudFront)"
aws cloudformation deploy --region "$REGION" --stack-name "$HOSTING_STACK" --template-file infra/frontend-hosting.yaml --no-fail-on-empty-changeset
SITE_URL="$(out $HOSTING_STACK SiteUrl)"; BUCKET="$(out $HOSTING_STACK BucketName)"; DIST_ID="$(out $HOSTING_STACK DistributionId)"

echo "==> 2/5  Backend (Cognito, API Gateway, Lambda, DynamoDB, EventBridge)"
( cd backend && sam build && sam deploy --region "$REGION" --stack-name "$API_STACK" --resolve-s3 \
    --capabilities CAPABILITY_IAM --no-confirm-changeset --no-fail-on-empty-changeset \
    --parameter-overrides "SesSenderEmail=$SES_SENDER" "AllowedOrigin=$SITE_URL" "BedrockModelId=$BEDROCK_MODEL_ID" )
API_URL="$(out $API_STACK ApiUrl)"; POOL_ID="$(out $API_STACK UserPoolId)"; CLIENT_ID="$(out $API_STACK UserPoolClientId)"

echo "==> 3/5  Writing frontend/.env"
cat > frontend/.env <<ENV
VITE_API_URL=$API_URL
VITE_USER_POOL_ID=$POOL_ID
VITE_USER_POOL_CLIENT_ID=$CLIENT_ID
VITE_AWS_REGION=$REGION
ENV

echo "==> 4/5  Building and uploading the website"
( cd frontend && npm ci --no-audit --no-fund 2>/dev/null || npm install --no-audit --no-fund; npm run build )
aws s3 sync frontend/dist/ "s3://$BUCKET" --delete --region "$REGION"

echo "==> 5/5  Refreshing CloudFront cache"
aws cloudfront create-invalidation --distribution-id "$DIST_ID" --paths "/*" >/dev/null

cat <<DONE

Deployed!
  Website : $SITE_URL
  API     : $API_URL
  UserPool: $POOL_ID

Next (first time only): load demo data
  cd backend && python scripts/seed_data.py --region $REGION --pool-id $POOL_ID
DONE
