// The JSON envelope every API response uses (apps/api/src/utils/response.js).

/** Paging info sent with list responses. */
export interface PageMeta {
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
  nextCursor?: string | null;
  [key: string]: unknown;
}

export interface ApiSuccess<T, M = PageMeta> {
  success: true;
  message: string;
  data: T;
  meta?: M;
}

export interface ApiFailure {
  success: false;
  message: string;
  errors?: { field?: string; message: string }[] | string[];
}

export type ApiResponse<T, M = PageMeta> = ApiSuccess<T, M> | ApiFailure;
