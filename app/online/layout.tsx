import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "NeoCodes — Nintendo Switch Online",
};

export default function TiendaOnlineLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
