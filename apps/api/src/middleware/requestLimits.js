import express from "express";

// Small JSON body (default for most routes)
export const smallBody = express.json({ limit: "100kb" });

// Medium body (products with variants)
export const mediumBody = express.json({ limit: "2mb" });

// Large body (bulk imports, banners)
export const largeBody = express.json({ limit: "10mb" });
