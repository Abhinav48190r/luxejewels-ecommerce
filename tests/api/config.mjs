// Settings for the QA suites — all from environment variables, with local-dev defaults.
//   QA_API           API base (default http://127.0.0.1:5000/api)
//   QA_WEB           storefront URL, only for the few checks that load client routes (optional)
//   QA_ADMIN_EMAIL / QA_ADMIN_PASSWORD, QA_CUSTOMER_EMAIL / QA_CUSTOMER_PASSWORD (demo logins)
//   RAZORPAY_KEY_SECRET  the server's Razorpay TEST secret (payment-signature checks need it)
//   TAWK_AI_API_KEY      key for the AI tool endpoints (optional)
//   QA_SERVER_LOG        path of the API's stdout log (password-reset mail check reads it)
export const API = (process.env.QA_API || "http://127.0.0.1:5000/api").replace(/\/$/, "");
export const HEALTH = API.replace(/\/api$/, "") + "/health";
export const WEB = (process.env.QA_WEB || "").replace(/\/$/, "");
export const ADMIN = { email: process.env.QA_ADMIN_EMAIL || "admin.demo@luxejewels.com", password: process.env.QA_ADMIN_PASSWORD || "Admin@12345" };
export const CUSTOMER = { email: process.env.QA_CUSTOMER_EMAIL || "customer.demo@luxejewels.com", password: process.env.QA_CUSTOMER_PASSWORD || "Customer@123" };
// same names the API accepts for its Razorpay secret
export const RZP_SECRET = process.env.RAZORPAY_KEY_SECRET || process.env.RAZORPAY_SECRET || process.env.PAYMENT_SECRET || "";
export const AI_KEY = process.env.TAWK_AI_API_KEY || "";
export const SERVER_LOG = process.env.QA_SERVER_LOG || "";
export const FIXTURES = new URL("./fixtures/", import.meta.url);
