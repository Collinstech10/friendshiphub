import type { Metadata } from "next";
import "./globals.css";
import "./vybora-refresh.css";
import "@livekit/components-styles";

export const metadata: Metadata = {
  title: "VYBORA — Your people. Your moments. Together.",
  description: "A shared world for friends. Make movie nights, hangouts and memories together.",
  applicationName: "VYBORA",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
