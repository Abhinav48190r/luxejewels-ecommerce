// apps/api/scripts/test-payment.js
// Usage: node scripts/test-payment.js <orderId>

import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

const BASE = "http://localhost:5000/api";
const orderId = process.argv[2];

async function main() {
  if (!orderId) {
    console.log("❌ Usage: node scripts/test-payment.js <orderId>");
    console.log(
      "   Example: node scripts/test-payment.js cmu3sd5yl0002m8wr4hwug1fj",
    );
    process.exit(1);
  }

  // ============================================
  // STEP 1: LOGIN
  // ============================================
  console.log("1️⃣  Logging in as test2@example.com...");
  const loginRes = await fetch(`${BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "test2@example.com",
      password: "Test1234",
    }),
  });
  const loginData = await loginRes.json();

  if (!loginData.success) {
    console.log("❌ Login failed:", loginData.message);
    process.exit(1);
  }

  const token = loginData.data.token;
  console.log("✅ Logged in. Token:", token.substring(0, 30) + "...");
  console.log("");

  // ============================================
  // STEP 2: CREATE PAYMENT
  // ============================================
  console.log("2️⃣  Creating payment for order:", orderId);
  const payRes = await fetch(`${BASE}/payments/create`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ orderId }),
  });
  const payData = await payRes.json();

  console.log("   Status:", payRes.status);
  console.log("   Response:", JSON.stringify(payData, null, 2));
  console.log("");

  if (!payData.success) {
    console.log("❌ Payment create FAILED");
    console.log("   Reason:", payData.message);
    process.exit(1);
  }

  console.log("✅ Payment created successfully!");
  console.log("");

  // ============================================
  // STEP 3: VERIFY PAYMENT (simulate)
  // ============================================
  console.log("3️⃣  Verifying payment (simulated)...");
  const verifyRes = await fetch(`${BASE}/payments/verify`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      orderId,
      razorpay_order_id: payData.data.razorpayOrderId,
      razorpay_payment_id: `pay_sim_${Date.now()}`,
      razorpay_signature: "simulated",
    }),
  });
  const verifyData = await verifyRes.json();

  console.log("   Status:", verifyRes.status);
  console.log("   Response:", JSON.stringify(verifyData, null, 2));
  console.log("");

  if (!verifyData.success) {
    console.log("❌ Payment verification FAILED");
    process.exit(1);
  }

  console.log("════════════════════════════════════════");
  console.log("🎉 FULL PAYMENT FLOW SUCCEEDED!");
  console.log("════════════════════════════════════════");

  // ============================================
  // STEP 4: VERIFY IN DB
  // ============================================
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { payment: true },
  });

  console.log("\n📊 Database check:");
  console.log("   Order status:", order.status);
  console.log("   Payment status:", order.paymentStatus);
  console.log("   Payment record:", order.payment?.status);
}

main()
  .catch((e) => {
    console.error("❌ Error:", e.message);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
