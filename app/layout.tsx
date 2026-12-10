import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SME Daily Report | Nabil Bank",
  description: "SME MIS processing and daily management reporting",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
