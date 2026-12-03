// server/src/middleware/validationMiddleware.js

// ============================================
// ZOD ERROR FORMATTER
// ============================================
const formatZodError = (zodError) => {
  return zodError.issues.map((issue) => ({
    field: issue.path.join(".") || "_root",
    message: issue.message,
    code: issue.code,
  }));
};

// ============================================
// VALIDATE MIDDLEWARE
// ============================================
// Supports two schema shapes automatically:
//
//   1. Wrapped:  z.object({ body: z.object({...}) })   ← most common in this repo
//   2. Direct:   z.object({ email: z.string() })       ← auto-detected
//
// Auto-detects what to validate based on HTTP method:
//   GET / DELETE       → validates req.query
//   POST / PUT / PATCH → validates req.body
//
// Optionally pass target: 'body' | 'query' | 'params'
//
// Usage:
//   router.post("/", validate(createProductSchema), controller)
//   router.get("/", validate(productQuerySchema), controller)
// ============================================

const isWrappedSchema = (schema) => {
  if (!schema || typeof schema.shape !== "object") return false;
  const keys = Object.keys(schema.shape || {});
  // Heuristic: wrapped schema will have any of body/query/params keys
  return keys.some((k) => ["body", "query", "params"].includes(k));
};

const validate =
  (schema, target = "auto") =>
  (req, res, next) => {
    try {
      // Determine payload
      let payload;
      if (target === "body") {
        payload = req.body || {};
      } else if (target === "query") {
        payload = req.query || {};
      } else if (target === "params") {
        payload = req.params || {};
      } else {
        const method = (req.method || "").toUpperCase();
        if (method === "GET" || method === "DELETE") {
          payload = req.query || {};
        } else {
          payload = req.body || {};
        }
      }

      // 🔑 KEY FIX: If schema is wrapped ({ body: ..., query: ..., params: ... }),
      // send the full request shape so schema.path.body exists.
      // If schema is direct (flat object), send only the payload.
      const wrapped = isWrappedSchema(schema);

      const dataToValidate = wrapped
        ? {
            body: req.body || {},
            query: req.query || {},
            params: req.params || {},
          }
        : payload;

      const result = schema.safeParse(dataToValidate);

      if (!result.success) {
        const issues = formatZodError(result.error);
        const message = issues
          .map((i) => `${i.field} - ${i.message}`)
          .join("; ");

        return res.status(400).json({
          success: false,
          message: `Validation error: ${message}`,
          errors: issues,
        });
      }

      // Attach validated (and transformed) data
      req.validatedData = result.data;

      // Replace req.body/query/params with parsed version (transforms like lowercase,
      // coercion, defaults applied)
      if (wrapped) {
        if (result.data.body !== undefined) req.body = result.data.body;
        if (result.data.query !== undefined) {
          // req.query is read-only getter in Express 5; assign to a fresh object
          Object.keys(req.query).forEach((k) => delete req.query[k]);
          Object.assign(req.query, result.data.query);
        }
        if (result.data.params !== undefined) req.params = result.data.params;
      } else {
        // Direct schema — replace only the target payload
        if (
          target === "body" ||
          (target === "auto" &&
            !["GET", "DELETE"].includes((req.method || "").toUpperCase()))
        ) {
          req.body = result.data;
        }
      }

      next();
    } catch (error) {
      next(error);
    }
  };

export default validate;
