// WhatsApp click-to-chat helper
import { CONTACT_PHONE_DIGITS } from "@/lib/contact";

// Always the single contact number in lib/contact.ts. (A build-time env override used to win here, and an empty or
// stale value produced a broken or wrong wa.me link.)
const WHATSAPP_NUMBER = CONTACT_PHONE_DIGITS;

export function buildWhatsAppUrl(message: string): string {
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encoded}`;
}

export function getDefaultMessage(opts: {
  contentType?: string;
  contentName?: string;
}): string {
  if (opts.contentType && opts.contentName) {
    return `Hi Hideout Nepal! I'm interested in ${opts.contentName} (${opts.contentType}). Could you share more details?`;
  }
  return "Hi Hideout Nepal! I'd like more info about traveling in Nepal.";
}
