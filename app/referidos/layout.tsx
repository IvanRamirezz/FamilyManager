import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Quiet Place — Referidos",
};

export default function ReferidosLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
