import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/lib/AppContext";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin", "cyrillic"],
});

export const metadata: Metadata = {
  title: "Накопилка — копи с удовольствием",
  description: "Геймифицированное приложение для накоплений к твоей цели",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full bg-slate-50 text-gray-900">
        <AppProvider>
          <div className="mx-auto min-h-screen max-w-md bg-slate-50">
            {children}
          </div>
        </AppProvider>
      </body>
    </html>
  );
}
