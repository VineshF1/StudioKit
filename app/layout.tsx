import type { Metadata, Viewport } from "next";
import { Epilogue } from "next/font/google";
import "./globals.css";

const epilogue = Epilogue({
  variable: "--font-epilogue",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "StudioKit | YouTube titles, descriptions, and hashtags for songs and films",
    template: "%s | StudioKit",
  },
  description:
    "Turn a song or film brief into three distinct YouTube titles, one publish-ready description, and relevant hashtags. Built for musicians, filmmakers, and the studios behind them.",
  applicationName: "StudioKit",
};

export const viewport: Viewport = {
  themeColor: "#091518",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${epilogue.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-ground text-ink">{children}</body>
    </html>
  );
}
