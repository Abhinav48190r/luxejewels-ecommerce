import jwt from "jsonwebtoken";
import env from "../config/env.ts";

// Access token (short-lived in production, longer in dev for convenience)
export const generateToken = (payload) => {
  return jwt.sign({ ...payload, iatMs: Date.now() }, env.jwt.secret, {
    expiresIn: env.jwt.expiresIn,
  });
};

// Refresh token (long-lived)
export const generateRefreshToken = (payload) => {
  return jwt.sign({ ...payload, type: "refresh", iatMs: Date.now() }, env.jwt.secret, {
    expiresIn: env.jwt.refreshExpiresIn,
  });
};

export const verifyToken = (token) => {
  try {
    return jwt.verify(token, env.jwt.secret);
  } catch (error) {
    throw new Error("Invalid or expired token", { cause: error });
  }
};

export const verifyRefreshToken = (token) => {
  try {
    const decoded = jwt.verify(token, env.jwt.secret);
    if (decoded.type !== "refresh") {
      throw new Error("Not a refresh token");
    }
    return decoded;
  } catch (error) {
    throw new Error("Invalid or expired refresh token", { cause: error });
  }
};
