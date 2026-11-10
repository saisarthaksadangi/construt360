import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CONSTRUCT360 | Construction Operations Platform",
  description: "Project delivery, workforce and site operations for construction teams.",
  icons: [{ rel: "icon", url: "/icon.svg" }],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-canvas text-ink antialiased">
        {children}
      </body>
    </html>
  );
}
