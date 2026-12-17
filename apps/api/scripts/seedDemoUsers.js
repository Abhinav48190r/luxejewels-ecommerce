// ============================================================
// Demo logins used by the showcase and the automated QA suite (tests/api/).
//   node scripts/seedDemoUsers.js
// Passwords come from QA_ADMIN_PASSWORD / QA_CUSTOMER_PASSWORD (demo defaults otherwise).
// Refuses to run when NODE_ENV=production unless --force is given.
// ============================================================
import "dotenv/config";
import prisma from "../src/config/database.js";
import { hashPassword } from "../src/utils/password.js";

if (process.env.NODE_ENV === "production" && !process.argv.includes("--force")) {
  console.error("Refusing to create demo logins in production (pass --force if you really mean it).");
  process.exit(1);
}

const ADMIN = { email: "admin.demo@luxejewels.com", name: "Demo Admin", role: "ADMIN", staffRoleId: "role_owner", password: process.env.QA_ADMIN_PASSWORD || "Admin@12345" };
// Limited staff to try the role permissions (roles come from migration 0002_staff_roles)
const STAFF_PASSWORD = process.env.QA_STAFF_PASSWORD || "Staff@12345";
const MANAGER = { email: "manager.demo@luxejewels.com", name: "Demo Store Manager", role: "ADMIN", staffRoleId: "role_store_manager", password: STAFF_PASSWORD };
const SUPPORT = { email: "support.demo@luxejewels.com", name: "Demo Support", role: "ADMIN", staffRoleId: "role_support_executive", password: STAFF_PASSWORD };
const CUSTOMER = { email: "customer.demo@luxejewels.com", name: "Demo Customer", role: "CUSTOMER", password: process.env.QA_CUSTOMER_PASSWORD || "Customer@123" };

for (const u of [ADMIN, MANAGER, SUPPORT, CUSTOMER]) {
  const password = await hashPassword(u.password);
  await prisma.user.upsert({
    where: { email: u.email },
    update: { password, role: u.role, staffRoleId: u.staffRoleId ?? null, isActive: true, failedLoginAttempts: 0, lockedUntil: null },
    create: { email: u.email, name: u.name, role: u.role, staffRoleId: u.staffRoleId ?? null, password, isActive: true },
  });
  console.log(`✅ ${u.staffRoleId ? u.staffRoleId.replace("role_", "") : "customer"} login ready: ${u.email}`);
}

const customer = await prisma.user.findUnique({ where: { email: CUSTOMER.email } });
if (!(await prisma.address.count({ where: { userId: customer.id } }))) {
  await prisma.address.create({
    data: { userId: customer.id, fullName: "Demo Customer", phone: "9876543210", addressLine1: "1 Test Road", city: "Mumbai", state: "Maharashtra", postalCode: "400001", country: "India", isDefault: true },
  });
  console.log("✅ demo customer address added");
}
await prisma.$disconnect();
