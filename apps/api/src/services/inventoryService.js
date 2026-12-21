// Inventory page: stock list with filters, and single-row stock edits.
import { inventoryRepository as repo } from "../repositories/inventoryRepository.ts";
import { lowStockIds } from "./stockService.js";
import { invalidateProductCache } from "../utils/cache.js";
import { badRequest, notFound } from "../lib/errors.ts";
import { pageOf } from "../lib/paging.ts";

export async function listInventory(query = {}) {
  const { page, limit, skip } = pageOf(query, { max: 100 });
  const { rows, total, healthy, low, out } = await repo.page(
    { search: query.search ? String(query.search) : undefined, filter: query.filter, lowIds: await lowStockIds() },
    skip,
    limit,
  );
  return {
    data: rows.map((inv) => ({
      id: inv.id,
      stockQuantity: inv.stockQuantity,
      reservedQuantity: inv.reservedQuantity,
      soldQuantity: inv.soldQuantity,
      lowStockThreshold: inv.lowStockThreshold,
      product: inv.productVariant?.product,
      variant: {
        id: inv.productVariant?.id,
        sku: inv.productVariant?.sku,
        madeToOrder: !!inv.productVariant?.madeToOrder,
        size: inv.productVariant?.size,
        metalType: inv.productVariant?.metalType,
        metalPurity: inv.productVariant?.metalPurity,
        metalColor: inv.productVariant?.metalColor,
      },
    })),
    meta: { total, page, limit, totalPages: Math.ceil(total / limit), stats: { all: healthy + low + out, healthy, low, out } },
  };
}

const whole = (v) => (/^\d{1,6}$/.test(String(v).trim()) ? parseInt(v, 10) : null);

export async function updateInventory(id, body = {}, staffId = null) {
  const data = {};
  if (body.stockQuantity !== undefined) {
    data.stockQuantity = whole(body.stockQuantity);
    if (data.stockQuantity === null) throw badRequest("Stock must be a whole number from 0 to 999999");
  }
  if (body.lowStockThreshold !== undefined) {
    data.lowStockThreshold = whole(body.lowStockThreshold);
    if (data.lowStockThreshold === null) throw badRequest("Low-stock alert must be a whole number");
  }
  if (!(await repo.exists(id))) throw notFound("Inventory item not found");
  const row = await repo.update(id, data, staffId);
  invalidateProductCache(); // stock shows on cached product pages
  return row;
}
