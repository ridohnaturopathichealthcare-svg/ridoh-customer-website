import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://ridohhealthcare.com.ng"),
  title: "RIDOH Naturopathic Healthcare | Empowering Your Health Journey Through Nature's Wisdom",
  description: "Experience evidence-informed natural healing, holistic health consultations, custom herbal remedies, and specialized wellness plans in Lagos, Nigeria.",
  keywords: [
    "RIDOH",
    "Naturopathic Healthcare",
    "Natural Medicine Lagos",
    "Holistic Health Nigeria",
    "Herbal Remedies",
    "Neuro Recovery Package",
    "Nutrition Consultation Ipaja"
  ],
  authors: [{ name: "RIDOH Naturopathic Healthcare Ltd." }],
  openGraph: {
    title: "RIDOH Naturopathic Healthcare | Natural Healing & Holistic Wellness",
    description: "Empowering Your Health Journey Through Nature's Wisdom. Schedule your holistic health consultation today.",
    url: "https://ridohhealthcare.com.ng/",
    siteName: "RIDOH Naturopathic Healthcare",
    images: [
      {
        url: "/ridoh-logo.png",
        width: 800,
        height: 800,
        alt: "RIDOH Naturopathic Healthcare Logo",
      },
    ],
    locale: "en_NG",
    type: "website",
  },
  icons: {
    icon: "/ridoh-logo.png",
    apple: "/ridoh-logo.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="scroll-smooth">
      <body className="antialiased text-slate-800 bg-[#fbfcf9] min-h-screen flex flex-col">
        {children}
      </body>
    </html>
  );
}
