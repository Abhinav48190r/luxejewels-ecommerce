export const getPagination = (page, limit) => {
  const currentPage = Math.max(1, parseInt(page) || 1);
  const currentLimit = Math.min(100, Math.max(1, parseInt(limit) || 20));
  const skip = (currentPage - 1) * currentLimit;

  return {
    currentPage,
    currentLimit,
    skip,
    take: currentLimit,
  };
};

export const getPaginationMeta = (total, page, limit) => {
  const currentPage = Math.max(1, parseInt(page) || 1);
  const currentLimit = Math.min(100, Math.max(1, parseInt(limit) || 20));
  const totalPages = Math.ceil(total / currentLimit);

  return {
    total,
    page: currentPage,
    limit: currentLimit,
    totalPages,
    hasNextPage: currentPage < totalPages,
    hasPreviousPage: currentPage > 1,
  };
};
