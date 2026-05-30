import { Moon, Sun, Trophy, Palette, UserCircle2, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { useState, useEffect } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type ColorTheme = "default" | "cyberpunk" | "neon" | "midnight";

const THEMES: { value: ColorTheme; label: string; description: string; preview: string }[] = [
  { value: "default",   label: "Teal Wave",   description: "Default teal & purple",  preview: "bg-chart-1" },
  { value: "cyberpunk", label: "Cyberpunk",   description: "Neon yellow & hot pink", preview: "bg-yellow-400" },
  { value: "neon",      label: "Matrix",      description: "Matrix green vibes",     preview: "bg-green-400" },
  { value: "midnight",  label: "Midnight",    description: "Deep indigo & violet",   preview: "bg-indigo-400" },
];

const THEME_KEY  = "level-up-irl-color-theme";
const DARK_KEY   = "level-up-irl-dark-mode";

export default function Header() {
  const [dark, setDark]           = useState<boolean>(true);
  const [colorTheme, setColorTheme] = useState<ColorTheme>("default");

  useEffect(() => {
    const savedDark  = localStorage.getItem(DARK_KEY);
    const savedTheme = localStorage.getItem(THEME_KEY) as ColorTheme | null;
    const isDark = savedDark !== null ? savedDark === "true" : true;
    const theme  = savedTheme || "default";
    setDark(isDark);
    setColorTheme(theme);
    applyTheme(isDark, theme);
  }, []);

  const applyTheme = (isDark: boolean, theme: ColorTheme) => {
    const root = document.documentElement;
    root.classList.toggle("dark", isDark);
    root.setAttribute("data-theme", theme);
  };

  const toggleDark = () => {
    const next = !dark;
    setDark(next);
    localStorage.setItem(DARK_KEY, String(next));
    applyTheme(next, colorTheme);
  };

  const changeTheme = (theme: ColorTheme) => {
    setColorTheme(theme);
    localStorage.setItem(THEME_KEY, theme);
    applyTheme(dark, theme);
  };

  const currentTheme = THEMES.find(t => t.value === colorTheme)!;

  return (
    <header className="sticky top-0 z-50 w-full border-b backdrop-blur-lg bg-background/80">
      <div className="container mx-auto px-4 md:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-chart-2 flex items-center justify-center">
              <Trophy className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold font-display">Level Up IRL</h1>
              <p className="text-xs text-muted-foreground hidden sm:block">Gamify Your Life</p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {/* Avatar link */}
            <Link href="/avatar">
              <Button size="icon" variant="ghost" data-testid="button-avatar-link" title="Your Avatar">
                <UserCircle2 className="w-5 h-5" />
              </Button>
            </Link>

            {/* Settings link */}
            <Link href="/settings">
              <Button size="icon" variant="ghost" data-testid="button-settings-link" title="Settings">
                <Settings className="w-5 h-5" />
              </Button>
            </Link>

            {/* Theme picker */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="icon" variant="ghost" data-testid="button-theme-picker">
                  <Palette className="w-5 h-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuLabel className="text-xs">Color Theme</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {THEMES.map(t => (
                  <DropdownMenuItem
                    key={t.value}
                    onClick={() => changeTheme(t.value)}
                    className="gap-2"
                    data-testid={`menu-theme-${t.value}`}
                  >
                    <div className={`w-3 h-3 rounded-full flex-shrink-0 ${t.preview}`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-sm">{t.label}</span>
                        {colorTheme === t.value && (
                          <span className="text-xs text-primary font-semibold">Active</span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">{t.description}</p>
                    </div>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Dark / light toggle */}
            <Button
              size="icon"
              variant="ghost"
              onClick={toggleDark}
              data-testid="button-theme-toggle"
            >
              {dark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}
