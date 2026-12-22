import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Bookmark, LogOut, Mail, Play, Star, Trash2, Tv, User } from "lucide-react";
import { useAuth } from "@/lib/auth";
import {
  formatSeriesEpisodeTag,
  useWatchHistory,
  type WatchHistoryItem,
} from "@/lib/watch-history";
import { useWatchlist, type WatchlistItem } from "@/lib/watchlist";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/account")({
  head: () => ({
    meta: [{ title: "Account — CineVault" }],
  }),
  component: AccountPage,
});

function getWatchLink(item: WatchHistoryItem) {
  if (item.media_type === "anime") {
    return {
      to: "/anime/watch/$id" as const,
      params: { id: String(item.media_id) },
      search: { ep: item.episode ?? 1, audio: item.audio ?? ("sub" as const), ani: undefined },
    };
  }
  return {
    to: "/watch/$mediaType/$id" as const,
    params: { mediaType: item.media_type, id: String(item.media_id) },
    search: {
      server: undefined,
      season: item.media_type === "tv" ? (item.season ?? 1) : undefined,
      episode: item.media_type === "tv" ? (item.episode ?? 1) : undefined,
    },
  };
}

function getWatchlistDetailLink(item: WatchlistItem) {
  if (item.media_type === "anime") {
    return {
      to: "/anime/$id" as const,
      params: { id: String(item.media_id) },
    };
  }
  return {
    to: "/title/$mediaType/$id" as const,
    params: { mediaType: item.media_type, id: String(item.media_id) },
  };
}

function AccountPage() {
  const {
    user,
    loading,
    isConfigured,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    signOut,
  } = useAuth();
  const { items: history, removeWatch } = useWatchHistory();
  const { items: watchlist, removeFromWatchlist } = useWatchlist();

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      if (mode === "signin") {
        const res = await signInWithEmail(email.trim(), password);
        if (res.error) setError(res.error);
      } else {
        const res = await signUpWithEmail(email.trim(), password, fullName.trim() || undefined);
        if (res.error) {
          setError(res.error);
        } else if (res.needsEmailVerification) {
          setNotice("Account created! Check your email to confirm your address before signing in.");
        } else {
          setNotice("Account created and signed in!");
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    const res = await signInWithGoogle("/account");
    if (res.error) setError(res.error);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-muted-foreground">
        Loading account...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-14">
        <div className="rounded-2xl border border-white/10 bg-card/80 p-7 shadow-2xl">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-primary/15 text-primary">
              <User className="size-6" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight">
              {mode === "signin" ? "Sign in to CineVault" : "Create your CineVault Account"}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Save your recently watched movies, series episodes, and anime across web and TV.
            </p>
          </div>

          {!isConfigured && (
            <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
              Supabase credentials are not configured yet. Add <code>VITE_SUPABASE_URL</code> and{" "}
              <code>VITE_SUPABASE_ANON_KEY</code> to <code>.env</code>.
            </div>
          )}

          <Button
            type="button"
            variant="secondary"
            className="w-full gap-2 font-semibold"
            onClick={() => void handleGoogle()}
          >
            <svg className="size-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
              />
            </svg>
            Continue with Google
          </Button>

          <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
            <div className="h-px flex-1 bg-white/10" />
            <span>OR</span>
            <div className="h-px flex-1 bg-white/10" />
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            {mode === "signup" && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                  Display Name
                </label>
                <Input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your name"
                />
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                Email
              </label>
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                Password
              </label>
              <Input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
              />
            </div>

            {error && (
              <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-2.5 text-xs text-red-300">
                {error}
              </p>
            )}
            {notice && (
              <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-xs text-emerald-300">
                {notice}
              </p>
            )}

            <Button type="submit" className="w-full gap-2 font-semibold" disabled={submitting}>
              <Mail className="size-4" />
              {submitting
                ? "Please wait..."
                : mode === "signin"
                  ? "Sign In with Email"
                  : "Create Account"}
            </Button>
          </form>

          <p className="mt-5 text-center text-xs text-muted-foreground">
            {mode === "signin" ? "Don't have an account?" : "Already have an account?"}{" "}
            <button
              type="button"
              className="font-semibold text-primary hover:underline"
              onClick={() => {
                setError(null);
                setNotice(null);
                setMode(mode === "signin" ? "signup" : "signin");
              }}
            >
              {mode === "signin" ? "Create one" : "Sign in"}
            </button>
          </p>
        </div>
      </div>
    );
  }

  const displayName =
    (user.user_metadata?.["full_name"] as string | undefined) ||
    user.email?.split("@")[0] ||
    "Member";

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-10 md:px-8">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-card/70 p-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <div className="flex size-14 items-center justify-center rounded-full bg-primary/20 text-xl font-bold text-primary">
            {displayName.slice(0, 1).toUpperCase()}
          </div>
          <div>
            <h1 className="text-2xl font-bold">{displayName}</h1>
            <p className="text-sm text-muted-foreground">{user.email}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link to="/tv">
            <Button variant="secondary" className="gap-2">
              <Tv className="size-4" />
              Open Smart TV View
            </Button>
          </Link>
          <Button variant="outline" className="gap-2" onClick={() => void signOut()}>
            <LogOut className="size-4" />
            Sign Out
          </Button>
        </div>
      </div>

      <section className="mt-10">
        <h2 className="mb-4 text-xl font-bold">Recently Watched ({history.length})</h2>
        {history.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-card/40 p-10 text-center text-sm text-muted-foreground">
            You haven&apos;t watched anything yet. Start watching a movie, series, or anime and it
            will be saved here automatically.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {history.map((item) => {
              const tag = formatSeriesEpisodeTag(item);
              const link = getWatchLink(item);
              return (
                <div
                  key={item.media_key}
                  className="flex gap-4 rounded-xl border border-white/10 bg-card/60 p-3 transition-colors hover:border-primary/40"
                >
                  {item.poster && (
                    <img
                      src={item.poster}
                      alt={item.title}
                      className="h-28 w-20 shrink-0 rounded-lg object-cover"
                    />
                  )}
                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                          {item.media_type}
                        </span>
                        {tag && (
                          <span className="rounded bg-primary/20 px-2 py-0.5 text-[11px] font-bold text-primary">
                            {tag}
                          </span>
                        )}
                        {item.rating > 0 && (
                          <span className="inline-flex items-center gap-1 text-xs text-amber-400">
                            <Star className="size-3 fill-amber-400" />
                            {item.rating.toFixed(1)}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1 truncate text-base font-semibold">{item.title}</h3>
                      <p className="text-xs text-muted-foreground">
                        {item.year ? `${item.year} · ` : ""}
                        Watched {new Date(item.watched_at).toLocaleDateString()}
                      </p>
                    </div>

                    <div className="mt-2 flex items-center gap-2">
                      <Link to={link.to} params={link.params} search={link.search}>
                        <Button size="sm" className="h-7 gap-1.5 text-xs">
                          <Play className="size-3 fill-current" />
                          Resume
                        </Button>
                      </Link>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 px-2 text-xs text-muted-foreground hover:text-destructive"
                        onClick={() => void removeWatch(item.media_key)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="mt-12">
        <div className="mb-4 flex items-center gap-2">
          <Bookmark className="size-5 text-primary" />
          <h2 className="text-xl font-bold">Want to Watch ({watchlist.length})</h2>
        </div>
        {watchlist.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-card/40 p-10 text-center text-sm text-muted-foreground">
            Your Want to Watch list is empty. Open any movie, series, or anime page and click
            &ldquo;Want to Watch&rdquo; to save it here.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {watchlist.map((item) => {
              const detailLink = getWatchlistDetailLink(item);
              return (
                <div
                  key={item.media_key}
                  className="flex gap-4 rounded-xl border border-white/10 bg-card/60 p-3 transition-colors hover:border-primary/40"
                >
                  {item.poster && (
                    <img
                      src={item.poster}
                      alt={item.title}
                      className="h-28 w-20 shrink-0 rounded-lg object-cover"
                    />
                  )}
                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                          {item.media_type}
                        </span>
                        {item.rating > 0 && (
                          <span className="inline-flex items-center gap-1 text-xs text-amber-400">
                            <Star className="size-3 fill-amber-400" />
                            {item.rating.toFixed(1)}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1 truncate text-base font-semibold">{item.title}</h3>
                      <p className="text-xs text-muted-foreground">
                        {item.year ? `${item.year} · ` : ""}
                        Added {new Date(item.added_at).toLocaleDateString()}
                      </p>
                    </div>

                    <div className="mt-2 flex items-center gap-2">
                      <Link to={detailLink.to} params={detailLink.params}>
                        <Button size="sm" className="h-7 gap-1.5 text-xs">
                          <Play className="size-3 fill-current" />
                          View Title
                        </Button>
                      </Link>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 px-2 text-xs text-muted-foreground hover:text-destructive"
                        onClick={() => void removeFromWatchlist(item.media_key)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
