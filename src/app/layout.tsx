import type { Metadata } from "next";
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
        {children}
      </body>
    </html>
  );
}
