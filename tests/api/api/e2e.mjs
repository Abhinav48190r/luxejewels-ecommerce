// End-to-end functional test for LuxeJewels API. Run: node e2e.mjs <projectRoot>
import crypto from "crypto";
import { API, HEALTH, ADMIN, RZP_SECRET, AI_KEY } from "../config.mjs";


const B = API;
const adminPw = ADMIN.password;
const CUST = { email: "probe_role_test@example.com", password: "Probe12345!" };
const secret = RZP_SECRET;
const aiKey = AI_KEY;

const results = [];
let section = "";
const sec = (s) => { section = s; console.log(`\n== ${s}`); };

async function call(method, url, { token, body, headers = {} } = {}) {
  const h = { "Content-Type": "application/json", ...headers };
  if (token) h.Authorization = `Bearer ${token}`;
  const r = await fetch(B + url, { method, headers: h, body: body !== undefined ? JSON.stringify(body) : undefined });
  let j; const t = await r.text();
  try { j = JSON.parse(t); } catch { j = { raw: t.slice(0, 120) }; }
  return { s: r.status, j, d: j.data };
}

function check(name, cond, info = "") {
  const ok = !!cond;
  results.push({ section, name, ok, info });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${info ? "  — " + info : ""}`);
  return ok;
}
const exp = async (name, p, expected) => {
  const r = await p;
  const want = Array.isArray(expected) ? expected : [expected];
  check(name, want.includes(r.s), `${r.s}${want.includes(r.s) ? "" : " " + (r.j.message || r.j.raw || "")}`.slice(0, 140));
  return r;
};
const list = (d) => (Array.isArray(d) ? d : d?.items || d?.orders || d?.products || d?.data || []);

(async () => {
  // ---------------- PUBLIC CATALOG ----------------
  sec("Health & catalog (public)");
  const h = await fetch(HEALTH); check("GET /health", h.status === 200, h.status);
  const prods = await exp("List products", call("GET", "/products"), 200);
  const products = list(prods.d);
  check("Products returned", products.length > 0, `${products.length} items`);
  await exp("Filter by search", call("GET", "/products?search=ring"), 200);
  await exp("Sort + paginate", call("GET", "/products?page=1&limit=5&sortBy=price&sortOrder=asc"), [200]);
  await exp("Featured products", call("GET", "/products/featured"), 200);
  await exp("New arrivals", call("GET", "/products/new-arrivals"), 200);
  await exp("Best sellers", call("GET", "/products/best-sellers"), 200);
  const prodWithVariant = products.find((p) => p.name === "Classic Diamond Ring") || products.find((p) => p.variants?.length) || products[0];
  const pd = await exp("Product detail by slug", call("GET", `/products/${prodWithVariant.slug}`), 200);
  await exp("Unknown product slug -> 404", call("GET", "/products/does-not-exist-xyz"), 404);
  const cats = await exp("Categories", call("GET", "/categories"), 200);
  const cat = list(cats.d)[0];
  if (cat) await exp("Category by slug", call("GET", `/categories/${cat.slug}`), 200);
  const cols = await exp("Collections", call("GET", "/collections"), 200);
  const col = list(cols.d)[0];
  if (col) await exp("Collection by slug", call("GET", `/collections/${col.slug}`), 200);
  const kits = await exp("Kits", call("GET", "/kits"), 200);
  await exp("Featured kits", call("GET", "/kits/featured"), 200);
  const kit = list(kits.d)[0];
  if (kit) await exp("Kit by slug", call("GET", `/kits/${kit.slug}`), 200);
  await exp("Metal rates", call("GET", "/pricing/today"), 200);
  await exp("Banners", call("GET", "/banners"), 200);
  await exp("Available coupons", call("GET", "/coupons/available"), [200, 401]);
  await exp("Product reviews", call("GET", `/reviews/product/${prodWithVariant.id}`), 200);
  await exp("Product reviews with ?limit=5", call("GET", `/reviews/product/${prodWithVariant.id}?limit=5`), 200);

  // ---------------- AUTH ----------------
  sec("Auth");
  await exp("Login wrong password -> 401", call("POST", "/auth/login", { body: { email: CUST.email, password: "Wrong12345!" } }), 401);
  await exp("Login unknown user -> 401", call("POST", "/auth/login", { body: { email: "nobody_qa@example.com", password: "Wrong12345!" } }), 401);
  // make sure the account exists first, so the duplicate check is meaningful on a fresh database
  await call("POST", "/auth/register", { body: { name: "Probe QA", email: CUST.email, password: CUST.password } });
  await exp("Register duplicate email -> 409/400", call("POST", "/auth/register", { body: { name: "Dup", email: CUST.email, password: "Probe12345!" } }), [400, 409]);
  await exp("Register invalid email -> 400", call("POST", "/auth/register", { body: { name: "X", email: "bad", password: "Probe12345!" } }), 400);
  const login = await exp("Customer login", call("POST", "/auth/login", { body: CUST }), 200);
  let T = login.d?.token;
  await exp("No token on /auth/me -> 401", call("GET", "/auth/me"), 401);
  await exp("Garbage token -> 401", call("GET", "/auth/me", { token: "abc.def.ghi" }), 401);
  await exp("GET /auth/me", call("GET", "/auth/me", { token: T }), 200);
  await exp("Update profile name", call("PUT", "/auth/profile", { token: T, body: { name: "Probe QA" } }), 200);
  const oldT = T;
  const cp1 = await exp("Change password", call("PUT", "/auth/change-password", { token: T, body: { currentPassword: CUST.password, newPassword: "Probe12345!x" } }), 200);
  T = cp1.d?.token || T;
  await exp("Old token rejected after password change -> 401", call("GET", "/auth/me", { token: oldT }), 401);
  await exp("Login with new password", call("POST", "/auth/login", { body: { email: CUST.email, password: "Probe12345!x" } }), 200);
  const cp2 = await exp("Change password back", call("PUT", "/auth/change-password", { token: T, body: { currentPassword: "Probe12345!x", newPassword: CUST.password } }), 200);
  T = cp2.d?.token || T;
  await exp("Email change without password -> 400", call("PUT", "/auth/profile", { token: T, body: { email: "someone.else@example.com" } }), 400);
  await exp("Change password with wrong current -> 400", call("PUT", "/auth/change-password", { token: T, body: { currentPassword: "nope12345", newPassword: "Probe12345!y" } }), [400, 401]);
  await exp("Customer blocked from admin -> 403", call("GET", "/admin/dashboard", { token: T }), 403);

  // ---------------- ADDRESSES ----------------
  sec("Addresses");
  const addrBody = { fullName: "Probe QA", phone: "9876543210", addressLine1: "12 Test Street", city: "Mumbai", state: "Maharashtra", postalCode: "400001", country: "India", isDefault: true };
  const addr = await exp("Create address", call("POST", "/auth/addresses", { token: T, body: addrBody }), [200, 201]);
  const addrId = addr.d?.id;
  await exp("Invalid address -> 400", call("POST", "/auth/addresses", { token: T, body: { fullName: "x" } }), 400);
  await exp("List addresses", call("GET", "/auth/addresses", { token: T }), 200);
  await exp("Update address", call("PUT", `/auth/addresses/${addrId}`, { token: T, body: { city: "Pune" } }), 200);

  // ---------------- WISHLIST ----------------
  sec("Wishlist");
  const v = pd.d?.variants?.[0];
  await exp("Add to wishlist", call("POST", "/wishlist/add", { token: T, body: { productId: prodWithVariant.id } }), [200, 201]);
  await exp("Saving to wishlist twice is harmless (200/201)", call("POST", "/wishlist/add", { token: T, body: { productId: prodWithVariant.id } }), [200, 201]);
  const wl = await exp("Get wishlist", call("GET", "/wishlist", { token: T }), 200);
  const wItem = list(wl.d).find((i) => (i.productId || i.product?.id) === prodWithVariant.id);
  if (wItem) await exp("Remove from wishlist", call("DELETE", `/wishlist/${wItem.id}`, { token: T }), 200);

  // ---------------- CART ----------------
  sec("Cart");
  await call("DELETE", "/cart", { token: T });
  await exp("Add qty -1 -> 400", call("POST", "/cart/add", { token: T, body: { productId: prodWithVariant.id, variantId: v?.id, quantity: -1 } }), 400);
  await exp("Add qty 'abc' -> 400", call("POST", "/cart/add", { token: T, body: { productId: prodWithVariant.id, variantId: v?.id, quantity: "abc" } }), 400);
  await exp("Add item", call("POST", "/cart/add", { token: T, body: { productId: prodWithVariant.id, variantId: v?.id, quantity: 1 } }), 201);
  await exp("Add same item again (merge)", call("POST", "/cart/add", { token: T, body: { productId: prodWithVariant.id, variantId: v?.id, quantity: 1 } }), 201);
  let cart = await exp("Get cart", call("GET", "/cart", { token: T }), 200);
  const ci = cart.d?.items?.[0];
  check("Cart merged to qty 2, positive subtotal", ci?.quantity === 2 && cart.d.subtotal > 0, `qty=${ci?.quantity} subtotal=${cart.d?.subtotal}`);
  await exp("Update qty to 1", call("PUT", `/cart/${ci.id}`, { token: T, body: { quantity: 1 } }), 200);
  if (kit) await exp("Add kit to cart", call("POST", "/cart/add", { token: T, body: { kitId: kit.id, quantity: 1 } }), 201);
  cart = await call("GET", "/cart", { token: T });
  const kitItem = cart.d?.items?.find((i) => i.kitId);
  if (kitItem) await exp("Remove kit from cart", call("DELETE", `/cart/${kitItem.id}`, { token: T }), 200);

  // ---------------- COUPONS ----------------
  sec("Coupons");
  await exp("Invalid coupon -> 400/404", call("POST", "/coupons/validate", { token: T, body: { code: "NOPE_QA", subtotal: 1000 } }), [400, 404]);
  const coupons = list((await call("GET", "/coupons/available", { token: T })).d);
  if (coupons[0]) await exp(`Validate coupon ${coupons[0].code}`, call("POST", "/coupons/validate", { token: T, body: { code: coupons[0].code, subtotal: 100000 } }), [200, 400]);

  // ---------------- ORDER + PAYMENT (Razorpay TEST) ----------------
  sec("Checkout & payment (test mode)");
  // stock of the exact variant that gets ordered, read live from admin inventory (product pages are cached)
  const TADM = (await call("POST", "/auth/admin/login", { body: { email: ADMIN.email, password: ADMIN.password } })).d?.token;
  const stockOf = async (variantId) => {
    const r = await call("GET", `/admin/inventory?limit=100&search=${encodeURIComponent(prodWithVariant.name)}`, { token: TADM });
    const rows = Array.isArray(r.d) ? r.d : r.d?.items || r.d?.inventory || [];
    const row = rows.find((x) => (x.variant?.id || x.productVariantId || x.variantId) === variantId);
    return row ? Number(row.stockQuantity ?? row.stock) : undefined;
  };
  const cartNow = (await call("GET", "/cart", { token: T })).d;
  const orderedVariant = (cartNow?.items || []).find((i) => i.variantId)?.variantId;
  const stockBefore = orderedVariant ? await stockOf(orderedVariant) : undefined;
  await exp("Order without address -> 400", call("POST", "/orders", { token: T, body: {} }), 400);
  const ord = await exp("Create order", call("POST", "/orders", { token: T, body: { shippingAddressId: addrId, paymentMethod: "RAZORPAY" } }), [200, 201]);
  const order = ord.d?.order || ord.d;
  const stockAfter = orderedVariant ? await stockOf(orderedVariant) : undefined;
  // real stock goes down by 1; a made-to-order variant (marker 9999) keeps its marker
  if (stockBefore !== undefined) check("Stock taken (or made-to-order marker kept)", stockBefore >= 9999 ? stockAfter === stockBefore : stockAfter === stockBefore - 1, `${stockBefore} -> ${stockAfter}`);
  check("Order total > 0", Number(order?.total) > 0, `total=${order?.total}`);
  const pay = await exp("Create Razorpay payment", call("POST", "/payments/create", { token: T, body: { orderId: order.id } }), 201);
  const rz = pay.d?.razorpayOrderId;
  check("Razorpay test order created", rz?.startsWith("order_") && !pay.d?.isSimulated, rz);
  check("Amount (paise) matches order total", pay.d?.amount === Math.round(Number(order.total) * 100), `${pay.d?.amount}`);
  await exp("Verify with wrong razorpay_order_id -> 400", call("POST", "/payments/verify", { token: T, body: { orderId: order.id, razorpay_order_id: "order_FAKE", razorpay_payment_id: "pay_x", razorpay_signature: "x" } }), 400);
  await exp("Verify with forged signature -> 400", call("POST", "/payments/verify", { token: T, body: { orderId: order.id, razorpay_order_id: rz, razorpay_payment_id: "pay_QAtest123", razorpay_signature: "deadbeef" } }), 400);
  const sig = crypto.createHmac("sha256", secret).update(`${rz}|pay_QAtest123`).digest("hex");
  await exp("Verify with valid signature -> 200", call("POST", "/payments/verify", { token: T, body: { orderId: order.id, razorpay_order_id: rz, razorpay_payment_id: "pay_QAtest123", razorpay_signature: sig } }), 200);
  await exp("Verify again (idempotent) -> 200", call("POST", "/payments/verify", { token: T, body: { orderId: order.id, razorpay_order_id: rz, razorpay_payment_id: "pay_QAtest123", razorpay_signature: sig } }), 200);
  const od = await exp("Order detail", call("GET", `/orders/${order.id}`, { token: T }), 200);
  check("Order is CONFIRMED / PAID", od.d?.status === "CONFIRMED" && od.d?.paymentStatus === "PAID", `${od.d?.status}/${od.d?.paymentStatus}`);
  const ps = await exp("Payment status (owner)", call("GET", `/payments/status/${order.id}`, { token: T }), 200);
  check("Payment record PAID", ps.d?.status === "PAID", ps.d?.status);
  cart = await call("GET", "/cart", { token: T });
  check("Cart emptied after order", (cart.d?.items?.length ?? 0) === 0, `${cart.d?.items?.length} items`);
  const mo = await exp("My orders", call("GET", "/orders/my-orders", { token: T }), 200);
  check("New order in my orders", JSON.stringify(mo.d).includes(order.id));

  sec("Cancel flow");
  await call("POST", "/cart/add", { token: T, body: { productId: prodWithVariant.id, variantId: v?.id, quantity: 1 } });
  const cv = ((await call("GET", "/cart", { token: T })).d?.items || []).find((i) => i.variantId)?.variantId;
  const s1 = cv ? await stockOf(cv) : undefined;
  const o2 = (await call("POST", "/orders", { token: T, body: { shippingAddressId: addrId, paymentMethod: "RAZORPAY" } })).d;
  const order2 = o2?.order || o2;
  const s1b = cv ? await stockOf(cv) : undefined;
  if (s1 !== undefined) check("Stock held by the unpaid order (or made-to-order marker kept)", s1 >= 9999 ? s1b === s1 : s1b === s1 - 1, `${s1} -> ${s1b}`);
  await exp("Cancel unpaid order", call("POST", `/orders/${order2?.id}/cancel`, { token: T, body: { reason: "QA test" } }), 200);
  const s2 = cv ? await stockOf(cv) : undefined;
  if (s1 !== undefined) check("Stock restored after cancel", s1 === s2, `${s1} -> ${s2}`);
  await exp("Pay for cancelled order -> 400", call("POST", "/payments/create", { token: T, body: { orderId: order2?.id } }), [400]);

  // ---------------- REVIEWS ----------------
  sec("Reviews");
  await exp("Review too short -> 400", call("POST", `/reviews/product/${prodWithVariant.id}`, { token: T, body: { rating: 5, comment: "short" } }), 400);
  const rv = await exp("Create review", call("POST", `/reviews/product/${prodWithVariant.id}`, { token: T, body: { rating: 5, title: "QA", comment: "Automated QA review, will be deleted." } }), [200, 201, 409]);
  if (rv.d?.id) {
    await exp("Update review", call("PUT", `/reviews/${rv.d.id}`, { token: T, body: { rating: 4, comment: "Automated QA review, updated now." } }), 200);
    await exp("Delete own review", call("DELETE", `/reviews/${rv.d.id}`, { token: T }), 200);
  }

  // ---------------- ADMIN ----------------
  sec("Admin (read-only)");
  const al = await exp("Admin login", call("POST", "/auth/admin/login", { body: { email: ADMIN.email, password: adminPw } }), 200);
  const TA = al.d?.token;
  for (const p of ["/admin/dashboard", "/admin/analytics", "/admin/inventory", "/admin/inventory?search=ring", "/admin/products", "/admin/categories", "/admin/collections", "/admin/orders", "/admin/customers", "/admin/staff", "/admin/activity", "/admin/reviews", "/admin/coupons", "/admin/master/metals", "/admin/master/stats", "/admin/chat/sessions", "/admin/chat/stats"]) {
    await exp(`GET ${p}`, call("GET", p, { token: TA }), 200);
  }
  await exp("Admin order detail", call("GET", `/admin/orders/${order.id}`, { token: TA }), 200);
  await exp("Admin product detail", call("GET", `/admin/products/${prodWithVariant.id}`, { token: TA }), 200);
  await exp("Admin reads any payment status", call("GET", `/payments/status/${order.id}`, { token: TA }), 200);
  await exp("Customer reads another customer's payment -> 404", call("GET", `/payments/status/${order.id}`, { token: (await call("POST", "/auth/register", { body: { name: "Other QA", email: `other_qa@example.com`, password: "Probe12345!" } })).d?.token || (await call("POST", "/auth/login", { body: { email: "other_qa@example.com", password: "Probe12345!" } })).d?.token }), [404]);

  // ---------------- AI TOOLS (chatbot) ----------------
  sec("Chatbot AI tools");
  await exp("AI tool without key -> 401/403", call("GET", "/ai/tools/products/search?q=ring"), [401, 403]);
  if (aiKey) {
    const H = { "X-AI-Api-Key": aiKey };
    await exp("AI product search", call("GET", "/ai/tools/products/search?query=ring", { headers: H }), 200);
    await exp("AI recommend", call("GET", "/ai/tools/products/recommend", { headers: H }), 200);
    await exp("AI order lookup", call("GET", `/ai/tools/orders/lookup?email=${CUST.email}&orderNumber=${order.orderNumber}`, { headers: H }), 200);
    await exp("AI add qty -5 -> 400", call("POST", "/ai/tools/cart/add", { headers: H, body: { email: CUST.email, productId: prodWithVariant.id, quantity: -5 } }), [400, 500]);
  }

  // ---------------- CLEANUP ----------------
  sec("Cleanup");
  await call("DELETE", "/cart", { token: T });
  if (addrId) await exp("Delete address", call("DELETE", `/auth/addresses/${addrId}`, { token: T }), 200);

  const fails = results.filter((r) => !r.ok);
  console.log(`\n==== ${results.length - fails.length}/${results.length} passed ====`);
  fails.forEach((f) => console.log(`FAIL [${f.section}] ${f.name} — ${f.info}`));
  console.log(`\nTest order left in DB: ${order?.orderNumber} (PAID, test mode). Cancelled order: ${order2?.orderNumber}`);
})().catch((e) => { console.error("SCRIPT ERROR", e); process.exit(1); });
