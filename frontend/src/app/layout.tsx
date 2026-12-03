
import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {

  title: "BLINOVA | Control Center",

  description:
    "Real-time IoT blind spot monitoring and control system",

  applicationName: "BLINOVA",

  icons: {

    icon: "/branding/symbol.png",

    shortcut: "/branding/symbol.png",

    apple: "/branding/symbol.png",

  },

};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {

  return (

    <html lang="en" translate="no">

      <body>

        {children}

      </body>

    </html>

  );

}
