import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { Clapperboard, Film, Home, Search, Sparkles, Tv, User, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/lib/auth";

const links = [
  { to: "/", label: "Home", icon: Home, exact: true },
  { to: "/movies", label: "Movies", icon: Film, exact: false },
  { to: "/series", label: "Series", icon: Tv, exact: false },
  { to: "/anime", label: "Anime", icon: Sparkles, exact: false },
] as const;

export function SiteHeader() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user } = useAuth();
  const isAnimeSection = pathname.startsWith("/anime");
  const [q, setQ] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isFormField =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable;
      if (isFormField) return;
      if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.07] bg-background/75 backdrop-blur-2xl">
      <div className="mx-auto flex max-w-[1600px] items-center gap-2.5 px-3 py-3 sm:gap-4 sm:px-4 md:gap-8 md:px-8">
        <Link to="/" className="group flex shrink-0 items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-xl bg-primary/15 ring-1 ring-primary/30 transition-all group-hover:bg-primary/25 group-hover:ring-primary/50">
            <Clapperboard className="size-4.5 text-primary" />
          </div>
          <span className="font-display text-2xl tracking-[0.14em] text-gold">CINEVAULT</span>
        </Link>

        <nav className="hidden items-center gap-1 rounded-full border border-white/[0.06] bg-white/[0.03] p-1 text-sm sm:flex">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              activeOptions={{ exact: l.exact }}
              activeProps={{
                className: "bg-primary text-primary-foreground shadow-sm",
              }}
              inactiveProps={{
                className: "text-muted-foreground hover:text-foreground hover:bg-white/[0.05]",
              }}
              className="rounded-full px-4 py-1.5 text-xs font-semibold tracking-wide transition-all"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <form
          className="relative ml-auto min-w-0 flex-1 sm:max-w-xs"
          onSubmit={(e) => {
            e.preventDefault();
            const trimmed = q.trim();
            if (!trimmed) return;
            if (isAnimeSection) {
              void navigate({ to: "/anime/browse", search: { q: trimmed, genre: undefined } });
            } else {
              void navigate({ to: "/search", search: { q: trimmed } });
            }
          }}
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={isAnimeSection ? "Search anime..." : "Search movies, series..."}
            aria-label={isAnimeSection ? "Search anime" : "Search movies and series"}
            className="h-9 w-full rounded-full border-white/10 bg-white/[0.04] pl-9 pr-8 text-sm placeholder:text-muted-foreground/70 focus-visible:border-primary/60 focus-visible:bg-white/[0.07] sm:pr-14"
          />
          {q ? (
            <button
              type="button"
              onClick={() => setQ("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          ) : (
            <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:inline-block">
              /
            </kbd>
          )}
        </form>

        <Link
          to="/account"
          className="flex shrink-0 items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-primary/50 hover:bg-white/[0.1]"
        >
          <User className="size-3.5 text-primary" />
          <span className="hidden sm:inline">
            {user
              ? (user.user_metadata?.["full_name"] as string | undefined) ||
                user.email?.split("@")[0] ||
                "Account"
              : "Sign In"}
          </span>
        </Link>
      </div>

      {/* Mobile navigation strip */}
      <nav className="flex items-center justify-around border-t border-white/[0.05] px-2 py-1.5 sm:hidden">
        {links.map((l) => {
          const Icon = l.icon;
          return (
            <Link
              key={l.to}
              to={l.to}
              activeOptions={{ exact: l.exact }}
              activeProps={{ className: "text-primary bg-primary/10" }}
              inactiveProps={{ className: "text-muted-foreground" }}
              className="flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-medium transition-colors"
            >
              <Icon className="size-3.5" />
              {l.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
