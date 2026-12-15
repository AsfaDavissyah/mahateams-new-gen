"use client";

import React, { useEffect, useState } from "react";
import { cn } from "@/lib/infra/utils";

export function DashboardHeader({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header
      className={cn(
        "flex h-16 shrink-0 items-center justify-between border-b border-zinc-300 dark:border-zinc-700/80 bg-white/60 dark:bg-zinc-950/60 backdrop-blur-md px-4 sticky top-0 z-10 transition-all duration-300",
        isScrolled
          ? "rounded-none shadow-xs border-zinc-300/90 dark:border-zinc-700/90"
          : "rounded-t-xl",
        className
      )}
    >
      {children}
    </header>
  );
}
