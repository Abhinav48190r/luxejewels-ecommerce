const validate = (schema) => {
  return async (req, res, next) => {
    try {
      const result = await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      });

      req.body = result.body || req.body;
      req.query = result.query || req.query;
      req.params = result.params || req.params;

      next();
    } catch (error) {
      if (error.errors) {
        const errors = error.errors.map((err) => ({
          field: err.path.join("."),
          message: err.message,
          received: err.path.reduce((acc, k) => acc?.[k], req.body),
        }));

        console.error("❌ Validation failed for", req.method, req.originalUrl);
        console.error("   Body:", JSON.stringify(req.body, null, 2));
        console.error("   Errors:", JSON.stringify(errors, null, 2));

        return res.status(400).json({
          success: false,
          message: `Validation error: ${errors.map((e) => `${e.field} - ${e.message}`).join("; ")}`,
          errors,
        });
      }
      next(error);
    }
  };
};

export default validate;
