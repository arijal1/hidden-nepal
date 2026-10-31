// WhatsApp click-to-chat helper
import { CONTACT_PHONE_DIGITS } from "@/lib/contact";

const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? CONTACT_PHONE_DIGITS;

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
