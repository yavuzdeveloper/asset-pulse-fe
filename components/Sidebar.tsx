"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

const navigationItems = [
  { href: "#dashboard", label: "Dashboard", icon: "⌂" },
  { href: "#forecast", label: "7-Day AI Forecast", icon: "◈" },
  { href: "#analysis", label: "Market Analysis", icon: "⌁" },
  { href: "#history", label: "Price History", icon: "▤" },
];

export default function Sidebar() {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [activeHash, setActiveHash] = useState("#dashboard");

  useEffect(() => {
    const scrollContainer = document.getElementById(
      "dashboard-scroll-container",
    );

    if (!scrollContainer) return;

    const sections = navigationItems
      .map(item => document.querySelector(item.href))
      .filter(
        (section): section is HTMLElement => section instanceof HTMLElement,
      );

    const observer = new IntersectionObserver(
      entries => {
        const visibleSections = entries
          .filter(entry => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

        if (visibleSections.length === 0) return;

        const activeId = `#${visibleSections[0].target.id}`;

        setActiveHash(activeId);

        // Keep the URL synchronized without triggering another scroll.
        const currentHash = window.location.hash;

        if (currentHash !== activeId) {
          window.history.replaceState(
            null,
            "",
            `${window.location.pathname}${window.location.search}${activeId}`,
          );
        }
      },
      {
        root: scrollContainer,
        rootMargin: "-15% 0px -70% 0px",
        threshold: 0,
      },
    );

    sections.forEach(section => observer.observe(section));

    // Restore the active section from the current URL.
    const initialHash = window.location.hash;

    if (navigationItems.some(item => item.href === initialHash)) {
      setActiveHash(initialHash);
    }

    return () => {
      observer.disconnect();
    };
  }, []);

  const mobileNavigation = (
    <nav className="space-y-1.5">
      {navigationItems.map(item => (
        <a
          key={item.href}
          href={item.href}
          onClick={() => {
            setActiveHash(item.href);
            setIsMobileOpen(false);
          }}
          aria-current={activeHash === item.href ? "location" : undefined}
          className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${
            activeHash === item.href
              ? "border border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
              : "text-zinc-400 hover:bg-zinc-800/70 hover:text-white"
          }`}
        >
          <span className="w-5 shrink-0 text-center text-lg">{item.icon}</span>
          <span>{item.label}</span>
        </a>
      ))}
    </nav>
  );

  const desktopNavigation = (
    <nav className="space-y-1.5">
      {navigationItems.map(item => (
        <a
          key={item.href}
          href={item.href}
          title={item.label}
          onClick={() => setActiveHash(item.href)}
          aria-current={activeHash === item.href ? "location" : undefined}
          className={`flex w-full items-center justify-center gap-3 rounded-xl px-2 py-3 text-sm font-medium transition lg:justify-start lg:px-3 ${
            activeHash === item.href
              ? "border border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
              : "text-zinc-400 hover:bg-zinc-800/70 hover:text-white"
          }`}
        >
          <span className="w-5 shrink-0 text-center text-lg">{item.icon}</span>
          <span className="hidden lg:inline">{item.label}</span>
        </a>
      ))}
    </nav>
  );

  return (
    <>
      {/* Mobile menu button */}
      <button
        type="button"
        onClick={() => setIsMobileOpen(true)}
        aria-label="Open navigation menu"
        aria-expanded={isMobileOpen}
        className="fixed left-4 top-4 z-50 flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-800 bg-[#0c0c0f] text-xl text-white shadow-lg transition hover:bg-zinc-800 md:hidden"
      >
        ☰
      </button>

      {/* Mobile backdrop */}
      {isMobileOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setIsMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm md:hidden"
        />
      )}

      {/* Mobile sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-zinc-800 bg-[#0c0c0f] px-5 py-7 shadow-2xl transition-transform duration-300 md:hidden ${
          isMobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="mb-12 flex items-start justify-between px-2">
          <div>
            <div className="flex items-center gap-3">
              <Image
                src="/APIcon.png"
                alt="AssetPulse logo"
                width={42}
                height={42}
                priority
                className="h-10 w-10 object-contain"
              />
              <h1 className="text-2xl font-bold tracking-tight">
                Asset<span className="text-emerald-400">Pulse</span>
              </h1>
            </div>

            <p className="mt-2 text-xs text-zinc-500">
              Asset Intelligence Platform
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsMobileOpen(false)}
            aria-label="Close navigation menu"
            className="rounded-lg px-2 py-1 text-xl text-zinc-400 hover:bg-zinc-800 hover:text-white"
          >
            ×
          </button>
        </div>

        <p className="mb-4 px-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-600">
          Workspace
        </p>

        {mobileNavigation}

        <div className="mt-10 rounded-xl border border-zinc-800 bg-zinc-900/40 px-3 py-4">
          <p className="text-xs font-medium text-zinc-400">Platform Status</p>
          <div className="mt-3 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span className="text-sm text-zinc-300">API Connected</span>
          </div>
        </div>

        <div className="mt-auto border-t border-zinc-800 px-2 pt-5">
          <p className="text-xs text-zinc-600">AssetPulse v1.0</p>
        </div>
      </aside>

      {/* Tablet and desktop sidebar */}
      <aside className="hidden h-screen w-16 shrink-0 flex-col border-r border-zinc-800/80 bg-[#0c0c0f] px-2 py-7 md:flex lg:w-64 lg:px-5">
        <div className="mb-12 px-0 lg:px-2">
          <div className="flex items-center justify-center gap-2 lg:justify-start">
            <Image
              src="/APIcon.png"
              alt="AssetPulse logo"
              width={48}
              height={48}
              priority
              className="h-18 w-18 shrink-0 object-contain lg:-ml-4"
            />

            <h1 className="hidden text-2xl font-bold tracking-tight lg:block">
              Asset<span className="text-emerald-400">Pulse</span>
            </h1>
          </div>

          <p className="mt-2 hidden text-xs tracking-wide text-zinc-500 lg:block">
            Asset Intelligence Platform
          </p>
        </div>

        <p className="mb-4 hidden px-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-600 lg:block">
          Workspace
        </p>

        {desktopNavigation}

        <div className="mt-auto">
          <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-3 lg:px-3 lg:py-4">
            <div className="flex items-center justify-center gap-2 lg:justify-start">
              <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.5)]" />
              <span className="hidden text-sm text-zinc-300 lg:inline">
                API Connected
              </span>
            </div>

            <p className="mt-2 hidden text-xs text-zinc-500 lg:block">
              Platform Status
            </p>
          </div>

          <div className="mt-5 hidden border-t border-zinc-800 px-2 pt-5 lg:block">
            <p className="text-xs text-zinc-600">AssetPulse v1.0</p>
            <p className="mt-1 text-[11px] text-zinc-700">
              Asset Intelligence Platform
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
