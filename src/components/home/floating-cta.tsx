"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { OccasionButtonIcon, useOccasionButton } from "@/components/occasions/occasion-decor";

/**
 * "Voir le menu" button that slides up once the hero has scrolled away (handy on phones), and
 * hides again near the top.
 */
export function FloatingCta({
  label,
  colors,
}: {
  label: string;
  colors: { primary: string; onPrimary: string };
}) {
  const [show, setShow] = useState(false);
  const festive = useOccasionButton();
  useEffect(() => {
    const hero = document.getElementById("hero");
    if (!hero) return;
    const io = new IntersectionObserver(([e]) => setShow(!e.isIntersecting), { threshold: 0 });
    io.observe(hero);
    return () => io.disconnect();
  }, []);
  return (
    <div
      className={`fixed inset-x-0 bottom-md z-30 flex justify-center px-gutter transition duration-500 ease-out ${
        show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-24 opacity-0"
      }`}
    >
      <Link
        href="/menu"
        tabIndex={show ? undefined : -1}
        className={`inline-flex items-center gap-sm rounded-full px-xl py-md text-body-lg font-bold shadow-card-warm ${festive}`}
        style={{ backgroundColor: colors.primary, color: colors.onPrimary }}
      >
        <Icon name="menu_book" className="text-icon-xl" />
        {label}
        <OccasionButtonIcon className="h-6 w-6" />
      </Link>
    </div>
  );
}
