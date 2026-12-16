// ============================================
// SURGICAL XSS PREVENTION
// Removes only dangerous HTML/JS — keeps legit text with < or > intact
// ============================================

const stripDangerous = (str) => {
  if (typeof str !== "string") return str;

  return (
    str
      // Remove <script>...</script>
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
      // Remove <iframe>...</iframe>
      .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, "")
      // Remove inline event handlers (onclick=, onerror=, etc.)
      .replace(/\son\w+\s*=\s*["'][^"']*["']/gi, "")
      .replace(/\son\w+\s*=\s*[^\s>]+/gi, "")
      // Remove javascript: protocol in URLs
      .replace(/javascript\s*:/gi, "")
      // Remove data: URLs (except images)
      .replace(/data\s*:\s*text\/html/gi, "")
  );
};

const sanitizeValue = (value) => {
  if (value === null || value === undefined) return value;

  if (typeof value === "string") return stripDangerous(value);

  if (Array.isArray(value)) return value.map(sanitizeValue);

  if (typeof value === "object") {
    const cleaned = {};
    for (const [key, val] of Object.entries(value)) {
      // Skip sensitive fields
      if (
        key === "password" ||
        key === "currentPassword" ||
        key === "newPassword" ||
        key === "confirmPassword"
      ) {
        cleaned[key] = val;
      } else {
        cleaned[key] = sanitizeValue(val);
      }
    }
    return cleaned;
  }

  return value;
};

export const sanitizeInput = (req, res, next) => {
  if (req.body) req.body = sanitizeValue(req.body);
  if (req.params) req.params = sanitizeValue(req.params);
  // Do NOT sanitize query — breaks array/boolean filters
  next();
};

export default sanitizeInput;
