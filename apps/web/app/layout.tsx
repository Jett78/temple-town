import type { Metadata } from "next";
import { Anton } from "next/font/google";
import localFont from "next/font/local";
import { GoogleTagManager } from "@next/third-parties/google";
import Script from "next/script";
import { QueryProvider } from "@/providers/query-provider";
import { ThemeProvider } from "@/providers/theme-provider";
import { ThemeStyles } from "@/components/theme-styles";
import { AuthModals } from "@/components/auth/auth-modals";
import { PageTracker } from "@/components/page-tracker";
import { getPublicSeoSettings } from "@/actions/seo-action";
import { getCompanyProfile } from "@/actions/company-profile-action";
import { Toaster } from "@/components/ui/toast";
import "./globals.css";
import { cn } from "@/lib/utils";

// Primary font per Jeet (2026-12-09): SF Display, self-hosted so it
// renders on every platform — the old system stack silently fell back to
// Inter on Windows/Android. Weights 400/500/600/700, verified SF Pro Display.
const sfDisplay = localFont({
  src: [
    { path: "./fonts/sf-pro-display-regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/sf-pro-display-medium.woff2", weight: "500", style: "normal" },
    { path: "./fonts/sf-pro-display-semibold.woff2", weight: "600", style: "normal" },
    { path: "./fonts/sf-pro-display-bold.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-sf-display",
  display: "swap",
});
// Primary brand font per Jeet's updated typography sheet: "Aura Regular",
// a heavy condensed display sans. The fonts sold as "Aura" online are
// different designs (and personal-use only), so Anton (Google Fonts, OFL)
// is the closest freely-licensable match — swap this loader for
// next/font/local if the actual Aura files are provided.
const aura = Anton({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-display-face",
});

export async function generateMetadata(): Promise<Metadata> {
  const [seo, company] = await Promise.all([
    getPublicSeoSettings(),
    getCompanyProfile(),
  ]);

  const faviconUrl = company?.faviconKey || undefined;

  return {
    title: seo?.metaTitle ?? "",
    description: seo?.metaDescription ?? "",
    openGraph: {
      title: seo?.ogTitle ?? seo?.metaTitle ?? "",
      description: seo?.ogDescription ?? seo?.metaDescription ?? "",
      images: seo?.ogImageKey ? [{ url: seo.ogImageKey }] : [],
      type: "website",
    },
    verification: seo?.googleSearchConsoleVerification
      ? { google: seo.googleSearchConsoleVerification }
      : undefined,
    icons: {
      icon: faviconUrl ? [faviconUrl] : ["/favicon.svg"],
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const seo = await getPublicSeoSettings();

  return (
    <html lang="en" className={cn("scroll-smooth", sfDisplay.variable, aura.variable)}>
      <body className="antialiased">
        {seo?.gtmContainerId && (
          <GoogleTagManager gtmId={seo.gtmContainerId} />
        )}

        {seo?.googleAnalyticsId && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${seo.googleAnalyticsId}`}
              strategy="afterInteractive"
            />
            <Script id="ga4" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${seo.googleAnalyticsId}');`}</Script>
          </>
        )}

        {seo?.microsoftClarityId && (
          <Script id="microsoft-clarity" strategy="afterInteractive">{`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y)})(window,document,"clarity","script","${seo.microsoftClarityId}");`}</Script>
        )}

        <QueryProvider>
          <AuthModals>
            <ThemeStyles>
              <ThemeProvider>
                <PageTracker />
                {children}
              </ThemeProvider>
            </ThemeStyles>
          </AuthModals>
        </QueryProvider>
        <Toaster />
      </body>
    </html>
  );
}
