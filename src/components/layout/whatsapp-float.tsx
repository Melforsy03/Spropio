import { WhatsAppIcon } from "@/components/brand/social-icons";
import { whatsappLink } from "@/lib/contact";
import { getSettings } from "@/lib/settings";

export async function WhatsAppFloat({ message = "Hola Spropio, quiero información sobre un terreno" }: { message?: string }) {
  const { contact } = await getSettings();
  return (
    <a
      href={whatsappLink(contact.whatsapp, message)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escríbenos por WhatsApp"
      className="fixed right-5 bottom-5 z-40 max-lg:[body:has(#barra-contacto)_&]:bottom-24 grid size-14 place-items-center rounded-full bg-[#25D366] text-white shadow-xl shadow-black/25 transition hover:scale-105"
    >
      <WhatsAppIcon className="size-7" />
    </a>
  );
}
