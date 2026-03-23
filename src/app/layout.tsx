import type { Metadata } from "next";
import "./globals.css";
import { Geist } from "next/font/google";
import { cn } from "@/lib/utils";
import { SidebarNav } from "@/components/SidebarNav";
import { TooltipProvider } from "@/components/ui/tooltip";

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
        <TooltipProvider delay={200}>
          <SidebarNav />
          <div className="ml-12">
            {children}
          </div>
        </TooltipProvider>
      </body>
    </html>
  );
}
