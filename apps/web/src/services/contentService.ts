// Info pages (Admin → Pages) and the contact form / inbox (Admin → Messages).
import { apiDelete, apiGet, apiPatch, apiPost, apiPut } from "../lib/api";
import type { ContentPage, ContentPageInput } from "@luxe/shared/content";
import type { ContactMessageInput, ContactStatus } from "@luxe/shared/contact";

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  message: string;
  status: ContactStatus;
  note: string | null;
  handledAt: string | null;
  createdAt: string;
}
export interface MessageMeta { total: number; page: number; totalPages: number; counts: Record<ContactStatus, number> }

export const contentService = {
  getPage: (slug: string) => apiGet<ContentPage>(`/pages/${encodeURIComponent(slug)}`),
  adminPages: () => apiGet<ContentPage[]>("/admin/pages"),
  savePage: (slug: string, body: ContentPageInput) => apiPut<ContentPage>(`/admin/pages/${encodeURIComponent(slug)}`, body),
  resetPage: (slug: string) => apiDelete<ContentPage>(`/admin/pages/${encodeURIComponent(slug)}`),

  /** `website` is the hidden field bots fill in */
  sendMessage: (body: ContactMessageInput & { website?: string }) => apiPost<null>("/contact", body),
  messages: (params: { status?: ContactStatus; search?: string; page?: number }) => apiGet<ContactMessage[], MessageMeta>("/admin/messages", { params }),
  updateMessage: (id: string, body: { status?: ContactStatus; note?: string }) => apiPatch<ContactMessage>(`/admin/messages/${encodeURIComponent(id)}`, body),
};
