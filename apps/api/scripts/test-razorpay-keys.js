// apps/api/scripts/test-razorpay-keys.js
import Razorpay from "razorpay";
import env from "../src/config/env.ts";

async function main() {
  console.log("Testing Razorpay credentials...\n");
  console.log("Key ID:", env.payment.key);
  console.log("Key Secret length:", env.payment.secret?.length);

  if (!env.payment.key || !env.payment.secret) {
    console.log("\n❌ Keys are missing in .env");
    process.exit(1);
  }

  const razorpay = new Razorpay({
    key_id: env.payment.key,
    key_secret: env.payment.secret,
  });

  try {
    // Try to create a test order for ₹1
    const order = await razorpay.orders.create({
      amount: 100,
      currency: "INR",
      receipt: `test_${Date.now()}`,
    });

    console.log("\n✅ Credentials VALID");
    console.log("Order ID:", order.id);
    console.log("Amount:", order.amount / 100, "INR");
    console.log("Status:", order.status);
  } catch (error) {
    console.log("\n❌ Credentials INVALID");
    console.log("Error:", error.error?.description || error.message);
    console.log("\nFixes:");
    console.log(
      "1. Regenerate test keys at https://dashboard.razorpay.com/app/keys",
    );
    console.log("2. Make sure Test Mode is ON");
    console.log(
      "3. Copy BOTH Key ID and Key Secret together (they must be from the same pair)",
    );
    console.log("4. No quotes/spaces in .env values");
  }
}

main();
