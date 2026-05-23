import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "버릴까 — 물건 처분 판단기",
  description: "사진 찍으면 AI가 버릴지 보관할지 판단해줘요",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
