"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "~/components/ui/button";

// The label and icons never depend on React state, so the server HTML is right before hydration;
// the class next-themes sets on <html> is the one source of truth for which theme is showing.
export function ThemeToggle() {
  const { setTheme } = useTheme();
  return (
    <Button
      variant="outline"
      size="icon"
      aria-label="Switch between paper and night soil"
      onClick={() => setTheme(document.documentElement.classList.contains("dark") ? "light" : "dark")}
    >
      <Sun className="hidden dark:block" />
      <Moon className="dark:hidden" />
    </Button>
  );
}
