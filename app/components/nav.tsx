"use client";

import Link from "next/link";
import { useTheme } from "./theme-provider";

export function Nav() {
  const { theme, setTheme } = useTheme();

  function cycleTheme() {
    const next = theme === "light" ? "dark" : theme === "dark" ? "system" : "light";
    setTheme(next);
  }

  const themeLabel = theme === "light" ? "Light" : theme === "dark" ? "Dark" : "System";

  return (
    <nav className="w-full max-w-2xl mx-auto px-6 py-6 flex items-center justify-between">
      <Link
        href="/"
        className="text-sm font-medium text-foreground hover:text-secondary transition-colors"
      >
        Portfolio
      </Link>
      <button
        onClick={cycleTheme}
        className="text-sm text-secondary hover:text-foreground transition-colors"
        aria-label={`Current theme: ${themeLabel}. Click to change.`}
      >
        {themeLabel}
      </button>
    </nav>
  );
}
