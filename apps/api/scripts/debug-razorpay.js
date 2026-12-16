// apps/api/scripts/debug-razorpay.js
// Run: node scripts/debug-razorpay.js

import dotenv from "dotenv";
dotenv.config();

console.log("════════════════════════════════════════");
console.log("  RAZORPAY CREDENTIALS FORENSIC CHECK");
console.log("════════════════════════════════════════\n");

const key = process.env.PAYMENT_KEY;
const secret = process.env.PAYMENT_SECRET;

if (!key) {
  console.log("❌ PAYMENT_KEY is MISSING from environment\n");
} else {
  console.log("PAYMENT_KEY:");
  console.log("  Raw:         [" + key + "]");
  console.log("  Length:      " + key.length + " chars");
  console.log("  Starts with rzp_test_: " + key.startsWith("rzp_test_"));
  console.log("  Has quotes:  " + (key.includes('"') || key.includes("'")));
  console.log("  Has spaces:  " + (key.includes(" ") || key.includes("\t")));
  console.log("  First 8:     " + key.substring(0, 8));
  console.log("  Last 4:      " + key.substring(key.length - 4));
  console.log(
    "  Char codes:  " + [...key].map((c) => c.charCodeAt(0)).join(","),
  );
  console.log("");
}

if (!secret) {
  console.log("❌ PAYMENT_SECRET is MISSING from environment\n");
} else {
  console.log("PAYMENT_SECRET:");
  console.log("  Raw:         [" + secret + "]");
  console.log("  Length:      " + secret.length + " chars");
  console.log(
    "  Has quotes:  " + (secret.includes('"') || secret.includes("'")),
  );
  console.log(
    "  Has spaces:  " + (secret.includes(" ") || secret.includes("\t")),
  );
  console.log("  First 4:     " + secret.substring(0, 4));
  console.log("  Last 4:      " + secret.substring(secret.length - 4));
  console.log(
    "  Char codes:  " + [...secret].map((c) => c.charCodeAt(0)).join(","),
  );
  console.log("");
}

// Check for hidden characters
const hasHidden = (str) => /[^\x20-\x7E]/.test(str);
if (key && hasHidden(key)) {
  console.log("⚠️  PAYMENT_KEY contains non-ASCII or hidden characters!");
}
if (secret && hasHidden(secret)) {
  console.log("⚠️  PAYMENT_SECRET contains non-ASCII or hidden characters!");
}

console.log("════════════════════════════════════════");
console.log("  .env file raw bytes (first 500 chars):");
console.log("════════════════════════════════════════");

import fs from "fs";
try {
  const envContent = fs.readFileSync("./.env", "utf8");
  const paymentLines = envContent
    .split("\n")
    .filter((l) => l.startsWith("PAYMENT_"));
  paymentLines.forEach((line) => {
    console.log("  Raw line: [" + line + "]");
  });
} catch (e) {
  console.log("  Could not read .env:", e.message);
}
