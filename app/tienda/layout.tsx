import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "NeoCodes — Tienda de códigos digitales",
};

export default function TiendaLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
