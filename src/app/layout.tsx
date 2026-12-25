import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI English Speaking Practice Assistant",
  description:
    "AI English Speaking Practice Assistant — AI-powered English speaking practice, grammar correction, speech generation, vocabulary builder, and personalized learning analytics.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F8FAFC] text-[#172554] antialiased">
        {children}
      </body>
    </html>
  );
}
