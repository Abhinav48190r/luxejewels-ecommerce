// Public catalogue lists must only show live items, whatever ?isActive= the caller sends.
// (Admin lists use the /admin routes, which allow isActive=all|true|false.)
export const activeOnly = (req, _res, next) => {
  req.query.isActive = "true";
  next();
};
