import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "sonner";
import Script from "next/script";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";

export const metadata: Metadata = {
  title: {
    default: "Mednexa | Smarter Healthcare",
    template: "%s | Mednexa",
  },
  description:
    "Mednexa is a next-generation telehealth and specialist care booking platform. Find specialists, book appointments, and access smarter healthcare.",
  applicationName: "Mednexa",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body>
        <Script id="mednexa-theme-init" strategy="beforeInteractive">
          {`try{var t=localStorage.getItem("mednexa-theme");if(t==="dark"||t==="light"){document.documentElement.dataset.theme=t}}catch{}`}
        </Script>
        <div className="flex min-h-screen flex-col">
          <SiteHeader />
          <div className="flex-1">{children}</div>
          <SiteFooter />
        </div>
        <Toaster position="top-right" richColors closeButton />
      </body>
    </html>
  );
}
