import type { Metadata } from "next";
import CartDrawer from "@/components/CartDrawer";
import CatalogGate from "@/components/CatalogGate";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import { CartProvider } from "@/context/CartContext";
import { CatalogProvider } from "@/context/CatalogContext";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "FastBite | Fresh Food, Fast Delivery",
    template: "%s | FastBite",
  },
  description:
    "Order fresh burgers, pizzas, sides, and deals from FastBite for delivery or pickup.",
  applicationName: "FastBite",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="h-full">
      <body className="flex min-h-full flex-col bg-background font-sans text-text antialiased">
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
      </body>
    </html>
  );
}
