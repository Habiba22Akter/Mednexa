import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "sonner";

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
    <html lang="en">
      <body>
        {children}
        <Toaster position="top-right" richColors closeButton />
      </body>
    </html>
  );
}