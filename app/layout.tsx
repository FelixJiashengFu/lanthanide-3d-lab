import type { Metadata } from "next";
import "katex/dist/katex.min.css";
import "./globals.css";
import "./override.css";
import "./theory.css";

import "./lab.css";
import "./engines.css";
import "./knowledge.css";

export const metadata: Metadata = {
  title: "ORBITAL｜3D 镧系与配位化学实验室",
  description:
    "交互探索镧系三维配位、结构测定、磁性、发光动力学与溶液平衡，用开源 AI 引擎比较水合离子与晶体能量。附十七个稀土元素的数据档案和知识地图。",
  other: {
    "codex-preview": "development",
  },
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">{children}</body>
    </html>
  );
}
