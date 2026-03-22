import type { Metadata } from "next";
import "./globals.css";
import { Geist } from "next/font/google";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { ExternalDataIndicators } from "@/components/ExternalDataIndicators";

const geist = Geist({subsets:['latin'],variable:'--font-sans'});

export const metadata: Metadata = {
  title: "IMMERMEX",
  description: "Financial reporting dashboard",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={cn("font-sans", geist.variable)}>
      <body>
        <nav className="border-b">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <Link href="/" className="text-xl font-bold">
                IMMERMEX
              </Link>
              <div className="flex items-center gap-6">
                <ExternalDataIndicators />
                <div className="flex gap-6">
                  <Link
                    href="/dashboard"
                    className="text-sm hover:text-primary transition-colors"
                  >
                    Dashboard
                  </Link>
                  <Link
                    href="/sales"
                    className="text-sm hover:text-primary transition-colors"
                  >
                    Ventas
                  </Link>
                  <Link
                    href="/cashflow"
                    className="text-sm hover:text-primary transition-colors"
                  >
                    Flujo
                  </Link>
                  <Link
                    href="/capital"
                    className="text-sm hover:text-primary transition-colors"
                  >
                    Capital
                  </Link>
                  <Link
                    href="/inventory"
                    className="text-sm hover:text-primary transition-colors"
                  >
                    Inventario
                  </Link>
                  <Link
                    href="/catalog"
                    className="text-sm hover:text-primary transition-colors"
                  >
                    Catálogo
                  </Link>
                  <Link
                    href="/upload"
                    className="text-sm hover:text-primary transition-colors"
                  >
                    Subir
                  </Link>
                  <Link
                    href="/upload/history"
                    className="text-sm hover:text-primary transition-colors"
                  >
                    Historial
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </nav>
        {children}
      </body>
    </html>
  );
}
