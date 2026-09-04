import { Link, useNavigate } from "@tanstack/react-router";
import { Film, Search } from "lucide-react";
import { useState } from "react";
import { Input } from "@/components/ui/input";

const links = [
  { to: "/", label: "Home" },
  { to: "/movies", label: "Movies" },
  { to: "/series", label: "Series" },
] as const;

export function SiteHeader() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");

  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-xl">
      <div className="flex items-center gap-6 px-4 py-3 md:px-8">
        <Link to="/" className="flex items-center gap-2">
          <Film className="size-6 text-primary" />
          <span className="font-display text-2xl tracking-widest">CINEVAULT</span>
        </Link>
        <nav className="hidden items-center gap-5 text-sm sm:flex">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              activeOptions={{ exact: l.to === "/" }}
              activeProps={{ className: "text-primary" }}
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <form
          className="relative ml-auto w-full max-w-xs"
          onSubmit={(e) => {
            e.preventDefault();
            if (q.trim()) navigate({ to: "/search", search: { q: q.trim() } });
          }}
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search movies, series..."
            aria-label="Search movies and series"
            className="pl-9"
          />
        </form>
      </div>
    </header>
  );
}
