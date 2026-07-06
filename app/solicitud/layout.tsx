import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Solicitud — Nintendo Switch Online",
};

export default function SolicitudLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
