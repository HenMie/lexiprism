import type { Metadata } from "next";
import { SmoothScrollProvider } from "@/components/SmoothScrollProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "言棱 · LexiPrism — 从字句读懂你的 MBTI 性格",
  description:
    "不必机械勾选选项。通过哲学简答或日常文字，结合文风直觉与荣格八维深度解读，免登录发现你的性格底色。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased selection:bg-[#0a0b0a] selection:text-[#f7f7f7]">
        <SmoothScrollProvider>{children}</SmoothScrollProvider>
      </body>
    </html>
  );
}
