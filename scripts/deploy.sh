#!/bin/bash
# Enhanced deploy script for Silas Anderson's website

set -e  # Exit on error

echo ""
echo "🚀 Deploying Silas Anderson's website to Cloudflare..."
echo ""

# cf, Cloudflare's command line tool, comes with npm install
if [ ! -x node_modules/.bin/cf ]; then
    echo "❌ cf not found. Please install the project first:"
    echo "   npm install"
    exit 1
fi

# Run pre-deployment checks
echo "🔍 Running pre-deployment checks..."
npm run lint --silent
echo "✅ Linting passed"

npm run test --silent
echo "✅ Tests passed"

echo "✅ Pre-deployment checks complete!"
echo ""

# Deploy to Cloudflare
echo "☁️ Uploading to Cloudflare..."
npx cf deploy .

echo ""
echo "✅ Deployment complete!"
echo "🌐 Live at: https://silasanderson.us"
echo "📊 View deployments in the Cloudflare dashboard, under the silas-site Worker"
echo ""
