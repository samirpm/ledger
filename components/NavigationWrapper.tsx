"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

interface NavItem {
  label: string;
  href: string;
  icon: string;
}

export default function NavigationWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const desktopNavItems: NavItem[] = [
    { label: "Home", href: "/", icon: "dashboard" },
    { label: "Daily Closing", href: "/closing", icon: "verified" },
    { label: "Reports", href: "/reports", icon: "analytics" },
    { label: "Settings", href: "/settings", icon: "settings" },
  ];

  const mobileNavItems: NavItem[] = [
    { label: "Home", href: "/", icon: "home" },
    { label: "Closing", href: "/closing", icon: "verified" },
    { label: "Reports", href: "/reports", icon: "query_stats" },
    { label: "Settings", href: "/settings", icon: "person" },
  ];

  const getPageTitle = () => {
    switch (pathname) {
      case "/":
        return "Dashboard";
      case "/reports":
        return "Reports";
      case "/closing":
        return "Daily Closing";
      case "/settings":
        return "Settings";
      default:
        return "Luxe Ledger";
    }
  };

  const isRouteActive = (href: string) => {
    if (href === "/") {
      return pathname === "/";
    }
    return pathname.startsWith(href);
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {/* Desktop Side Navigation */}
      <aside className="fixed left-0 top-0 h-screen z-40 w-64 hidden md:flex flex-col bg-surface-container-low shadow-md border-r border-outline-variant/10">
        <div className="px-6 py-8">
          <Link href="/">
            <h1 className="font-display text-2xl font-extrabold text-primary tracking-tight">Luxe Ledger</h1>
          </Link>
          <p className="text-xs text-outline mt-1 uppercase tracking-wider font-semibold">
            Premium Business Control
          </p>
        </div>
        <nav className="flex-1 px-4 space-y-2">
          {desktopNavItems.map((item) => {
            const active = isRouteActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl font-semibold transition-all duration-250 ${
                  active
                    ? "bg-primary-container text-on-primary-container shadow-md shadow-primary/10"
                    : "text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
                }`}
              >
                <span className={`material-symbols-outlined ${active ? "fill-1" : ""}`}>
                  {item.icon}
                </span>
                <span className="text-sm font-sans">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 md:ml-64 flex flex-col min-h-screen">
        {/* Top App Bar */}
        <header className="sticky top-0 z-30 bg-surface/80 backdrop-blur-xl border-b border-outline-variant/10 shadow-sm w-full">
          <div className="flex justify-between items-center px-6 md:px-8 py-4 max-w-7xl mx-auto">
            <div className="flex flex-col">
              <h2 className="font-display text-lg md:text-2xl font-bold text-on-surface">
                {getPageTitle()}
              </h2>
            </div>
          </div>
        </header>

        {/* Main Content Viewport */}
        <main className="flex-1 pb-24 md:pb-8">
          <div className="max-w-7xl mx-auto px-6 md:px-8 pt-6">
            {children}
          </div>
        </main>

        {/* Bottom Navigation (Mobile Only) */}
        <nav className="fixed bottom-0 left-0 w-full z-50 flex justify-around items-center px-4 py-2 pb-8 md:hidden bg-surface/75 backdrop-blur-2xl border-t border-outline-variant/10 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] rounded-t-3xl">
          {mobileNavItems.map((item) => {
            const active = isRouteActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center p-2 rounded-xl transition-all duration-200 ${
                  active
                    ? "bg-primary-container/20 text-primary px-4 shadow-inner"
                    : "text-outline hover:bg-white/10"
                }`}
              >
                <span className={`material-symbols-outlined ${active ? "fill-1" : ""}`}>
                  {item.icon}
                </span>
                <span className="text-[10px] font-sans font-medium mt-0.5">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Contextual FAB (Mobile) */}
        <Link href="/closing" className="fixed bottom-24 right-6 w-14 h-14 bg-primary text-white rounded-full shadow-2xl flex items-center justify-center z-50 md:hidden hover:bg-primary-container active:scale-90 transition-transform">
          <span className="material-symbols-outlined text-3xl">payments</span>
        </Link>
      </div>
    </div>
  );
}
