import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "完蛋！我被骗子包围了！",
  description:
    "带着 10 万元活过 7 天：一款荒诞黑色幽默的反诈剧情轻肉鸽。",
  icons: {
    icon: "/cover.png",
    shortcut: "/cover.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
