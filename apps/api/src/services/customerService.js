// Admin Customers pages: customer list, (de)activation and the email log.
import { customerRepository as repo } from "../repositories/customerRepository.ts";
import { badRequest, notFound } from "../lib/errors.ts";
import { pageOf } from "../lib/paging.ts";

export async function listCustomers(query = {}) {
  const { page, limit, skip } = pageOf(query, { max: 100 });
  const search = query.search && String(query.search).trim() ? String(query.search).trim() : undefined;
  const { rows, total, active, inactive, buyers } = await repo.page({ search, filter: query.filter }, skip, limit);
  return { data: rows, meta: { total, page, limit, totalPages: Math.ceil(total / limit), stats: { all: active + inactive, active, inactive, buyers } } };
}

export async function getCustomer(id) {
  const customer = await repo.detail(id);
  if (!customer) throw notFound("Customer not found");
  return customer;
}

export async function setCustomerActive(id, isActive) {
  if (typeof isActive !== "boolean") throw badRequest("isActive must be true or false");
  const user = await repo.findRole(id);
  if (!user) throw notFound("User not found");
  // staff accounts are managed on the Staff page (owner only), never from here
  if (user.role !== "CUSTOMER") throw badRequest("This is a staff account; manage it from Staff");
  return repo.setActive(id, isActive);
}

export async function listEmails(query = {}) {
  const { page, limit, skip } = pageOf(query, { max: 50 });
  const kind = query.kind ? String(query.kind).slice(0, 40) : undefined;
  const { rows, total } = await repo.emailPage(kind, skip, limit);
  return { data: rows, meta: { page, limit, total, pages: Math.ceil(total / limit) } };
}

export async function getEmail(id) {
  const row = await repo.findEmail(id);
  if (!row) throw notFound("Email not found");
  return row;
}
