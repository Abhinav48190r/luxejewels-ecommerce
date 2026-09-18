#!/bin/bash

echo "=========================================="
echo "DEPLOYING LUXEJEWELS"
echo "=========================================="

# 1. Install dependencies
echo "1. Installing dependencies..."
npm install
cd server && npm install
cd ../client && npm install

# 2. Generate Prisma client
echo "2. Generating Prisma client..."
cd ../server
npx prisma generate

# 3. Run migrations
echo "3. Running database migrations..."
npx prisma migrate deploy

# 4. Seed database (optional)
# echo "4. Seeding database..."
# npx prisma db seed

# 5. Build frontend
echo "5. Building frontend..."
cd ../client
npm run build

# 6. Start production server
echo "6. Starting production server..."
cd ../server
NODE_ENV=production npm start

echo "=========================================="
echo "DEPLOYMENT COMPLETE!"
echo "=========================================="