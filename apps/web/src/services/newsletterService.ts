// Footer newsletter sign-up and the unsubscribe link from newsletter mails.
import { apiPost } from "../lib/api";

export const newsletterService = {
  subscribe: (email: string, source = "footer") => apiPost<null>("/newsletter", { email, source }),
  unsubscribe: (id: string, t: string) => apiPost<{ email: string }>("/newsletter/unsubscribe", { id, t }),
};
