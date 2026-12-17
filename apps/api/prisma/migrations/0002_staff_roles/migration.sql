-- CreateEnum
CREATE TYPE "AccessLevel" AS ENUM ('READ', 'WRITE');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "staffRoleId" TEXT;

-- CreateTable
CREATE TABLE "StaffRole" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "isSystem" BOOLEAN NOT NULL DEFAULT false,
    "isOwner" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StaffRole_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RolePermission" (
    "id" TEXT NOT NULL,
    "roleId" TEXT NOT NULL,
    "module" TEXT NOT NULL,
    "level" "AccessLevel" NOT NULL,

    CONSTRAINT "RolePermission_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "StaffRole_key_key" ON "StaffRole"("key");

-- CreateIndex
CREATE UNIQUE INDEX "StaffRole_name_key" ON "StaffRole"("name");

-- CreateIndex
CREATE UNIQUE INDEX "RolePermission_roleId_module_key" ON "RolePermission"("roleId", "module");

-- CreateIndex
CREATE INDEX "User_staffRoleId_idx" ON "User"("staffRoleId");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_staffRoleId_fkey" FOREIGN KEY ("staffRoleId") REFERENCES "StaffRole"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RolePermission" ADD CONSTRAINT "RolePermission_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "StaffRole"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Seed the system roles (kept in step with SYSTEM_ROLES in @luxe/shared/permissions)
INSERT INTO "StaffRole" ("id", "key", "name", "description", "isSystem", "isOwner", "updatedAt") VALUES ('role_owner', 'owner', 'Owner', 'Everything, including staff and roles', true, true, CURRENT_TIMESTAMP);
INSERT INTO "RolePermission" ("id", "roleId", "module", "level") VALUES ('rp_owner_reports', 'role_owner', 'reports', 'WRITE');
INSERT INTO "RolePermission" ("id", "roleId", "module", "level") VALUES ('rp_owner_orders', 'role_owner', 'orders', 'WRITE');
INSERT INTO "RolePermission" ("id", "roleId", "module", "level") VALUES ('rp_owner_refunds', 'role_owner', 'refunds', 'WRITE');
INSERT INTO "RolePermission" ("id", "roleId", "module", "level") VALUES ('rp_owner_catalogue', 'role_owner', 'catalogue', 'WRITE');
INSERT INTO "RolePermission" ("id", "roleId", "module", "level") VALUES ('rp_owner_inventory', 'role_owner', 'inventory', 'WRITE');
INSERT INTO "RolePermission" ("id", "roleId", "module", "level") VALUES ('rp_owner_pricing', 'role_owner', 'pricing', 'WRITE');
INSERT INTO "RolePermission" ("id", "roleId", "module", "level") VALUES ('rp_owner_coupons', 'role_owner', 'coupons', 'WRITE');
INSERT INTO "RolePermission" ("id", "roleId", "module", "level") VALUES ('rp_owner_reviews', 'role_owner', 'reviews', 'WRITE');
INSERT INTO "RolePermission" ("id", "roleId", "module", "level") VALUES ('rp_owner_customers', 'role_owner', 'customers', 'WRITE');
INSERT INTO "RolePermission" ("id", "roleId", "module", "level") VALUES ('rp_owner_content', 'role_owner', 'content', 'WRITE');
INSERT INTO "RolePermission" ("id", "roleId", "module", "level") VALUES ('rp_owner_chat', 'role_owner', 'chat', 'WRITE');
INSERT INTO "RolePermission" ("id", "roleId", "module", "level") VALUES ('rp_owner_settings', 'role_owner', 'settings', 'WRITE');
INSERT INTO "RolePermission" ("id", "roleId", "module", "level") VALUES ('rp_owner_activity', 'role_owner', 'activity', 'WRITE');
INSERT INTO "RolePermission" ("id", "roleId", "module", "level") VALUES ('rp_owner_bespoke', 'role_owner', 'bespoke', 'WRITE');
INSERT INTO "RolePermission" ("id", "roleId", "module", "level") VALUES ('rp_owner_goldScheme', 'role_owner', 'goldScheme', 'WRITE');
INSERT INTO "StaffRole" ("id", "key", "name", "description", "isSystem", "isOwner", "updatedAt") VALUES ('role_store_manager', 'store_manager', 'Store manager', 'Orders, refunds, inventory, coupons, reviews', true, false, CURRENT_TIMESTAMP);
INSERT INTO "RolePermission" ("id", "roleId", "module", "level") VALUES ('rp_store_manager_reports', 'role_store_manager', 'reports', 'READ');
INSERT INTO "RolePermission" ("id", "roleId", "module", "level") VALUES ('rp_store_manager_orders', 'role_store_manager', 'orders', 'WRITE');
INSERT INTO "RolePermission" ("id", "roleId", "module", "level") VALUES ('rp_store_manager_refunds', 'role_store_manager', 'refunds', 'WRITE');
INSERT INTO "RolePermission" ("id", "roleId", "module", "level") VALUES ('rp_store_manager_inventory', 'role_store_manager', 'inventory', 'WRITE');
INSERT INTO "RolePermission" ("id", "roleId", "module", "level") VALUES ('rp_store_manager_coupons', 'role_store_manager', 'coupons', 'WRITE');
INSERT INTO "RolePermission" ("id", "roleId", "module", "level") VALUES ('rp_store_manager_reviews', 'role_store_manager', 'reviews', 'WRITE');
INSERT INTO "RolePermission" ("id", "roleId", "module", "level") VALUES ('rp_store_manager_catalogue', 'role_store_manager', 'catalogue', 'READ');
INSERT INTO "RolePermission" ("id", "roleId", "module", "level") VALUES ('rp_store_manager_customers', 'role_store_manager', 'customers', 'READ');
INSERT INTO "RolePermission" ("id", "roleId", "module", "level") VALUES ('rp_store_manager_content', 'role_store_manager', 'content', 'WRITE');
INSERT INTO "StaffRole" ("id", "key", "name", "description", "isSystem", "isOwner", "updatedAt") VALUES ('role_pricing_manager', 'pricing_manager', 'Pricing manager', 'Rates, approvals, Master Panel', true, false, CURRENT_TIMESTAMP);
INSERT INTO "RolePermission" ("id", "roleId", "module", "level") VALUES ('rp_pricing_manager_reports', 'role_pricing_manager', 'reports', 'READ');
INSERT INTO "RolePermission" ("id", "roleId", "module", "level") VALUES ('rp_pricing_manager_pricing', 'role_pricing_manager', 'pricing', 'WRITE');
INSERT INTO "RolePermission" ("id", "roleId", "module", "level") VALUES ('rp_pricing_manager_catalogue', 'role_pricing_manager', 'catalogue', 'READ');
INSERT INTO "StaffRole" ("id", "key", "name", "description", "isSystem", "isOwner", "updatedAt") VALUES ('role_bespoke_designer', 'bespoke_designer', 'Bespoke designer', 'Custom design quotes and CAD stages', true, false, CURRENT_TIMESTAMP);
INSERT INTO "RolePermission" ("id", "roleId", "module", "level") VALUES ('rp_bespoke_designer_bespoke', 'role_bespoke_designer', 'bespoke', 'WRITE');
INSERT INTO "RolePermission" ("id", "roleId", "module", "level") VALUES ('rp_bespoke_designer_catalogue', 'role_bespoke_designer', 'catalogue', 'READ');
INSERT INTO "RolePermission" ("id", "roleId", "module", "level") VALUES ('rp_bespoke_designer_customers', 'role_bespoke_designer', 'customers', 'READ');
INSERT INTO "StaffRole" ("id", "key", "name", "description", "isSystem", "isOwner", "updatedAt") VALUES ('role_scheme_executive', 'scheme_executive', 'Scheme executive', 'Enrolments, in-store instalments, redemption', true, false, CURRENT_TIMESTAMP);
INSERT INTO "RolePermission" ("id", "roleId", "module", "level") VALUES ('rp_scheme_executive_goldScheme', 'role_scheme_executive', 'goldScheme', 'WRITE');
INSERT INTO "RolePermission" ("id", "roleId", "module", "level") VALUES ('rp_scheme_executive_customers', 'role_scheme_executive', 'customers', 'READ');
INSERT INTO "StaffRole" ("id", "key", "name", "description", "isSystem", "isOwner", "updatedAt") VALUES ('role_support_executive', 'support_executive', 'Support executive', 'Reads orders and customers, handles chat', true, false, CURRENT_TIMESTAMP);
INSERT INTO "RolePermission" ("id", "roleId", "module", "level") VALUES ('rp_support_executive_orders', 'role_support_executive', 'orders', 'READ');
INSERT INTO "RolePermission" ("id", "roleId", "module", "level") VALUES ('rp_support_executive_customers', 'role_support_executive', 'customers', 'READ');
INSERT INTO "RolePermission" ("id", "roleId", "module", "level") VALUES ('rp_support_executive_chat', 'role_support_executive', 'chat', 'WRITE');

-- Everyone who had admin access before roles existed keeps full access
UPDATE "User" SET "staffRoleId" = 'role_owner' WHERE "role" = 'ADMIN';
