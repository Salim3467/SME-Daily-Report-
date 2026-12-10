import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SME Daily Report | Nabil Bank",
  description: "SME portfolio monitoring and daily reporting workspace."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
