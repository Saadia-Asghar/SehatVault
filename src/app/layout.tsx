import type { Metadata, Viewport } from "next";
import { Noto_Nastaliq_Urdu, Sulphur_Point } from "next/font/google";
import "./globals.css";

const sulphur = Sulphur_Point({ subsets: ["latin"], weight: ["300", "400", "700"], variable: "--font-sulphur" });
const nastaliq = Noto_Nastaliq_Urdu({ subsets: ["arabic"], weight: ["400", "700"], variable: "--font-nastaliq" });

export const metadata: Metadata = {
  title: "SehatVault",
  description: "AI-powered personal health records with patient-controlled sharing on Avalanche.",
};

export const viewport: Viewport = { themeColor: "#F1F1EC", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${sulphur.variable} ${nastaliq.variable} font-sans antialiased`}>
        {children}
      </body>
    </html>
  );
}
