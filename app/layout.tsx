import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import Script from "next/script";

import "./globals.css";
import { getSession } from "@/lib/auth";
import { SessionProvider } from "@/lib/session-context";
import { CookieConsentBanner } from "@/components/cookie-consent-banner";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
});

export const metadata: Metadata = {
  title: "NeoCodes — Tienda de códigos digitales",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getSession();

  return (
    <html lang="es">
      <body className={`${manrope.variable} antialiased`}>
        <SessionProvider user={user}>{children}</SessionProvider>
        <CookieConsentBanner />
        <Analytics />
        <Script id="clarity-script" strategy="afterInteractive">
          {`(function(c,l,a,r,i,t,y){
              c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
              t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
              y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
          })(window, document, "clarity", "script", "xs3wn78cvn");`}
        </Script>
      </body>
    </html>
  );
}