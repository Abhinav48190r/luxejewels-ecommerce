#!/bin/bash
# Single-server deploy (API + built storefront). Run from the repo root.
set -euo pipefail

echo "1. Installing dependencies (all workspaces)..."
npm ci

echo "2. Generating Prisma client..."
npm run db:generate

echo "3. Applying database migrations..."
npm run db:migrate:deploy

echo "4. Building the storefront..."
npm run build

echo "5. Starting the API..."
NODE_ENV=production npm start
