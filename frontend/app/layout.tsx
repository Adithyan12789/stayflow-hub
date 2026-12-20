import type { Metadata, Viewport } from "next";
import Script from "next/script";
import Providers from "@/components/Providers";
import { SmoothScrollProvider } from "@/components/SmoothScrollProvider";
import "../src/index.css";

export const metadata: Metadata = {
  title: "stayzen — Your stay business, flowing.",
  description: "stayzen is the calm operating system for modern stay businesses.",
};

export const viewport: Viewport = { themeColor: "#234d3d" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const analyticsEndpoint = process.env.NEXT_PUBLIC_ANALYTICS_ENDPOINT;
  const analyticsWebsiteId = process.env.NEXT_PUBLIC_ANALYTICS_WEBSITE_ID;
  return <html lang="en"><body><Providers><SmoothScrollProvider>{children}</SmoothScrollProvider></Providers>{analyticsEndpoint && analyticsWebsiteId ? <Script defer src={`${analyticsEndpoint}/umami`} data-website-id={analyticsWebsiteId} /> : null}</body></html>;
}
