import CartDrawer from "@/components/CartDrawer";
import CatalogGate from "@/components/CatalogGate";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import { CartProvider } from "@/context/CartContext";
import { CatalogProvider } from "@/context/CatalogContext";

export default function SiteLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <CartProvider>
      <CatalogProvider>
        <CatalogGate>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
          <CartDrawer />
        </CatalogGate>
      </CatalogProvider>
    </CartProvider>
  );
}
