import { useNavigate } from "@tanstack/react-router";
import { Film, Home, Search, Sparkles, Tv, User } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useTvFocusable } from "@/tv/focus";

interface NavItem {
  id: string;
  label: string;
  to: "/tv" | "/tv/movies" | "/tv/series" | "/tv/anime" | "/tv/search" | "/tv/account";
  icon: typeof Home;
  match: (path: string) => boolean;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: "tv-nav-home",
    label: "Home",
    to: "/tv",
    icon: Home,
    match: (p) => p === "/tv" || p === "/tv/",
  },
  {
    id: "tv-nav-movies",
    label: "Movies",
    to: "/tv/movies",
    icon: Film,
    match: (p) => p.startsWith("/tv/movies"),
  },
  {
    id: "tv-nav-series",
    label: "Series",
    to: "/tv/series",
    icon: Tv,
    match: (p) => p.startsWith("/tv/series"),
  },
  {
    id: "tv-nav-anime",
    label: "Anime",
    to: "/tv/anime",
    icon: Sparkles,
    match: (p) => p.startsWith("/tv/anime"),
  },
  {
    id: "tv-nav-search",
    label: "Search",
    to: "/tv/search",
    icon: Search,
    match: (p) => p.startsWith("/tv/search"),
  },
];

function TvNavButton({ item, active }: { item: NavItem; active: boolean }) {
  const navigate = useNavigate();
  const Icon = item.icon;
  const { ref, focusProps } = useTvFocusable<HTMLButtonElement>({
    id: item.id,
    group: "nav",
    rowGroup: "tv-topnav",
    onSelect: () => {
      void navigate({ to: item.to });
    },
  });

  return (
    <button
      ref={ref}
      type="button"
      className={`tv-nav-btn ${active ? "is-active" : ""}`}
      {...focusProps}
    >
      <Icon className="tv-nav-btn-icon" />
      <span>{item.label}</span>
    </button>
  );
}

export function TvTopNav({ currentPath }: { currentPath: string }) {
  const { user } = useAuth();
  const accountItem: NavItem = {
    id: "tv-nav-account",
    label: user
      ? (user.user_metadata?.["full_name"] as string | undefined) ||
        user.email?.split("@")[0] ||
        "Account"
      : "Sign In",
    to: "/tv/account",
    icon: User,
    match: (p) => p.startsWith("/tv/account"),
  };

  return (
    <header className="tv-topnav">
      <div className="tv-brand">
        <span className="tv-brand-logo">CINEVAULT</span>
        <span className="tv-brand-badge">TV</span>
      </div>

      <nav className="tv-nav-links" aria-label="TV Primary Navigation">
        {NAV_ITEMS.map((item) => (
          <TvNavButton key={item.id} item={item} active={item.match(currentPath)} />
        ))}
        <TvNavButton item={accountItem} active={accountItem.match(currentPath)} />
      </nav>
    </header>
  );
}
