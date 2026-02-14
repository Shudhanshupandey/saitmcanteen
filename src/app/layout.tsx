import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "SAITM Canteen - Order Food Online",
  description: "AI-powered college canteen ordering system. Order food online, skip the queue, and get real-time updates.",
  keywords: ["canteen", "food ordering", "college", "SAITM", "online order"],
  authors: [{ name: "Shudhanshu Pandey" }],
  openGraph: {
    title: "SAITM Canteen",
    description: "Order food online from SAITM College Canteen",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-screen flex flex-col text-slate-200 selection:bg-orange-500/30 selection:text-orange-100`}
      >
        <AuthProvider>
          <CartProvider>
            <Header />
            <main className="flex-1 flex flex-col pt-16 sm:pt-20">
              {children}
            </main>
            <Footer />
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
