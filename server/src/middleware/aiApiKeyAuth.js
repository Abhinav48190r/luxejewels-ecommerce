import env from "../config/env.js";

/**
 * Authenticates Tawk.to AI Assist calls via a shared API key.
 * Tawk.to is configured to send this key in the `X-AI-Api-Key` header.
 */
export const requireAiApiKey = (req, res, next) => {
  const provided = req.headers["x-ai-api-key"] || req.headers["x-api-key"];

  if (!provided) {
    return res.status(401).json({
      success: false,
      message: "Missing AI API key",
    });
  }

  if (!env.tawk.aiApiKey || provided !== env.tawk.aiApiKey) {
    return res.status(403).json({
      success: false,
      message: "Invalid AI API key",
    });
  }

  next();
};
