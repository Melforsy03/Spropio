import { CompareBar } from "@/components/property/compare-bar";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { WhatsAppFloat } from "@/components/layout/whatsapp-float";

// Páginas internas: header sólido, contenido claro y footer.
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main className="min-h-screen pt-20">{children}</main>
      <SiteFooter />
      <WhatsAppFloat />
      <CompareBar />
    </>
  );
}
