// Guards the routes of a module that may be switched off (PRD FR-P10).
// When the module is off, its endpoints answer 404 as if they did not exist.
import type { NextFunction, Request, Response } from "express";
import type { FeatureKey } from "@luxe/shared/features";
import settingsService from "../services/settingsService.js";
import { notFound } from "../lib/errors.ts";

export const requireFeature = (key: FeatureKey) => async (_req: Request, _res: Response, next: NextFunction) => {
  try {
    if (await settingsService.isFeatureOn(key)) return next();
    return next(notFound("This feature is not available"));
  } catch (err) {
    return next(err);
  }
};

export default requireFeature;
