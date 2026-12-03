import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { Suspense } from "react";
import { HtmlLang } from "@/components/cafe/html-lang";
import {
  OccasionAmbient,
  OccasionPattern,
  OccasionProvider,
} from "@/components/occasions/occasion-decor";
import { publicCafes } from "@/lib/data/services/public-cafes";
import { isRtl } from "@/i18n/config";
import { applyCafeLocale } from "@/i18n/cafe-locale";
import { isCafeSlug } from "@/lib/routing/host";

/**
 * Pages of ONE café. Reached only through the proxy rewrite of <slug>.<root>/* (the proxy
 * returns 404 for direct /tenant/* requests). Links inside café pages are host-relative
 * ("/menu"), never "/tenant/<slug>/menu".
 * Language: the visitor's choice → phone language → café's main language (src/i18n).
 * Occasion decorations (pattern behind, ambient animation over the screen) come from here; the
 * pieces inside pages (garland, banner, cards, buttons) read the same provider.
 */
async function CafeGate({
  params,
  children,
}: {
  params: LayoutProps<"/tenant/[slug]">["params"];
  children: React.ReactNode;
}) {
  const { slug } = await params;
  if (!isCafeSlug(slug)) notFound();
  const locale = await applyCafeLocale(slug);
  const dir = isRtl(locale) ? "rtl" : "ltr";
  // Seasonal decorations the owner switched on (Ramadan, Christmas…), during their dates only.
  const occasion = await publicCafes.occasion(slug).catch(() => null);
  return (
    <NextIntlClientProvider messages={await getMessages()}>
      <HtmlLang lang={locale} dir={dir} />
      <OccasionProvider decor={occasion} locale={locale}>
        <div lang={locale} dir={dir} className="flex min-h-screen flex-col">
          <OccasionPattern />
          {children}
        </div>
        <OccasionAmbient />
      </OccasionProvider>
    </NextIntlClientProvider>
  );
}

export default function CafeLayout({ params, children }: LayoutProps<"/tenant/[slug]">) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <CafeGate params={params}>{children}</CafeGate>
    </Suspense>
  );
}
