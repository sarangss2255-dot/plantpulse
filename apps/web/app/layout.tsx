import type { Metadata } from "next";
import "./globals.css";
import AppProvider from "@/components/mantine-provider";

export const metadata: Metadata = {
  title: "PlantPulse",
  description: "Know your plants before they wilt.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
