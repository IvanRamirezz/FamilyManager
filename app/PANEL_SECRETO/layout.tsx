import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Nintendo Family Manager",
  description: "Dashboard administrativo",
  robots: {
    index: false,
    follow: false,
  },
};

export default function PanelSecretoLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
