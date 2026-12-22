import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { LogOut, Mail, User } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useWatchlist } from "@/lib/watchlist";
import { TvStaticRow, type TvCardData } from "@/tv/components/TvMediaRow";
import { useTvFocusable } from "@/tv/focus";

export const Route = createFileRoute("/tv/account")({
  component: TvAccountPage,
});

function TvAccountBtn({
  id,
  className,
  autoFocus,
  disabled,
  onSelect,
  children,
}: {
  id: string;
  className: string;
  autoFocus?: boolean | undefined;
  disabled?: boolean | undefined;
  onSelect: () => void;
  children: React.ReactNode;
}) {
  const { ref, focusProps } = useTvFocusable<HTMLButtonElement>({
    id,
    group: "account",
    autoFocus,
    disabled,
    onSelect,
  });

  return (
    <button ref={ref} type="button" className={className} disabled={disabled} {...focusProps}>
      {children}
    </button>
  );
}

function TvAccountInput({
  id,
  type,
  value,
  placeholder,
  onChange,
}: {
  id: string;
  type: "email" | "password" | "text";
  value: string;
  placeholder: string;
  onChange: (val: string) => void;
}) {
  const { ref, focusProps } = useTvFocusable<HTMLInputElement>({
    id,
    group: "account",
    onSelect: () => {
      ref.current?.focus();
    },
  });

  return (
    <input
      ref={ref}
      type={type}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      className="tv-account-input"
      {...focusProps}
    />
  );
}

function TvAccountPage() {
  const {
    user,
    loading,
    isConfigured,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    signOut,
  } = useAuth();
  const { items: watchlist } = useWatchlist();

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSubmit = async () => {
    setError(null);
    setNotice(null);
    if (!email.trim() || !password) {
      setError("Please enter both email and password.");
      return;
    }
    setSubmitting(true);
    try {
      if (mode === "signin") {
        const res = await signInWithEmail(email.trim(), password);
        if (res.error) setError(res.error);
      } else {
        const res = await signUpWithEmail(email.trim(), password, fullName.trim() || undefined);
        if (res.error) setError(res.error);
        else if (res.needsEmailVerification) {
          setNotice("Account created! Confirm your email, then sign in.");
        } else {
          setNotice("Account created and signed in!");
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: "120px 56px", fontSize: 20, color: "#94a3b8" }}>
        Loading account...
      </div>
    );
  }

  if (user) {
    const displayName =
      (user.user_metadata?.["full_name"] as string | undefined) ||
      user.email?.split("@")[0] ||
      "Member";

    const watchlistCards: TvCardData[] = watchlist.map((item) => ({
      key: `wl-${item.media_key}`,
      id: item.media_id,
      kind: item.media_type,
      title: item.title,
      poster: item.poster,
      rating: item.rating,
      subtitle: [
        item.year,
        item.media_type === "tv" ? "Series" : item.media_type === "anime" ? "Anime" : "Movie",
      ]
        .filter(Boolean)
        .join(" · "),
    }));

    return (
      <div style={{ padding: "110px 0 64px 0" }}>
        <div style={{ padding: "0 56px", maxWidth: 820 }}>
          <div className="tv-account-card">
            <div style={{ display: "flex", alignItems: "center", marginBottom: 24 }}>
              <div
                style={{
                  width: 68,
                  height: 68,
                  borderRadius: "50%",
                  backgroundColor: "rgba(234, 179, 8, 0.2)",
                  color: "#fde047",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 28,
                  fontWeight: 800,
                  marginRight: 20,
                }}
              >
                {displayName.slice(0, 1).toUpperCase()}
              </div>
              <div>
                <h1 style={{ margin: 0, fontSize: 34, fontWeight: 800 }}>{displayName}</h1>
                <p style={{ margin: "4px 0 0 0", fontSize: 18, color: "#94a3b8" }}>{user.email}</p>
              </div>
            </div>

            <p style={{ margin: "0 0 28px 0", fontSize: 17, color: "#cbd5e1" }}>
              Your Recently Watched movies, series (with Season &amp; Episode tags), and anime are
              automatically saved to your account.
            </p>

            <TvAccountBtn
              id="tv-account-signout"
              className="tv-btn tv-btn-secondary"
              autoFocus
              onSelect={() => {
                void signOut();
              }}
            >
              <LogOut className="tv-btn-icon" />
              <span>Sign Out</span>
            </TvAccountBtn>
          </div>
        </div>

        {watchlistCards.length > 0 && (
          <div style={{ marginTop: 24 }}>
            <TvStaticRow
              rowId="tv-account-watchlist"
              title={`Want to Watch (${watchlistCards.length})`}
              items={watchlistCards}
            />
          </div>
        )}
      </div>
    );
  }

  return (
    <div style={{ padding: "110px 56px 64px 56px", maxWidth: 680 }}>
      <div className="tv-account-card">
        <div style={{ display: "flex", alignItems: "center", marginBottom: 12 }}>
          <User style={{ width: 28, height: 28, color: "#eab308", marginRight: 12 }} />
          <h1 style={{ margin: 0, fontSize: 32, fontWeight: 800 }}>
            {mode === "signin" ? "Sign In to CineVault" : "Create Account"}
          </h1>
        </div>
        <p style={{ margin: "0 0 22px 0", fontSize: 16, color: "#94a3b8" }}>
          Sign in to sync your Recently Watched across TV and web.
        </p>

        {!isConfigured && (
          <div
            style={{
              marginBottom: 18,
              padding: "12px 16px",
              borderRadius: 8,
              backgroundColor: "rgba(234, 179, 8, 0.14)",
              border: "1px solid rgba(234, 179, 8, 0.45)",
              color: "#fde047",
              fontSize: 15,
            }}
          >
            Supabase credentials missing. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.
          </div>
        )}

        <div style={{ marginBottom: 20 }}>
          <TvAccountBtn
            id="tv-account-google"
            className="tv-btn tv-btn-secondary"
            autoFocus
            onSelect={() => {
              void signInWithGoogle("/tv/account");
            }}
          >
            <span>Continue with Google</span>
          </TvAccountBtn>
        </div>

        {mode === "signup" && (
          <div style={{ marginBottom: 14 }}>
            <TvAccountInput
              id="tv-account-name"
              type="text"
              value={fullName}
              placeholder="Display Name (optional)"
              onChange={setFullName}
            />
          </div>
        )}

        <div style={{ marginBottom: 14 }}>
          <TvAccountInput
            id="tv-account-email"
            type="email"
            value={email}
            placeholder="Email address"
            onChange={setEmail}
          />
        </div>

        <div style={{ marginBottom: 18 }}>
          <TvAccountInput
            id="tv-account-password"
            type="password"
            value={password}
            placeholder="Password (min 6 characters)"
            onChange={setPassword}
          />
        </div>

        {error && <p style={{ margin: "0 0 14px 0", color: "#fca5a5", fontSize: 15 }}>{error}</p>}
        {notice && <p style={{ margin: "0 0 14px 0", color: "#86efac", fontSize: 15 }}>{notice}</p>}

        <div style={{ display: "flex", alignItems: "center" }}>
          <TvAccountBtn
            id="tv-account-submit"
            className="tv-btn tv-btn-primary"
            disabled={submitting}
            onSelect={() => {
              void handleSubmit();
            }}
          >
            <Mail className="tv-btn-icon" style={{ color: "#090b10" }} />
            <span>
              {submitting
                ? "Please wait..."
                : mode === "signin"
                  ? "Sign In with Email"
                  : "Create Account"}
            </span>
          </TvAccountBtn>

          <TvAccountBtn
            id="tv-account-toggle-mode"
            className="tv-btn tv-btn-secondary"
            onSelect={() => {
              setError(null);
              setNotice(null);
              setMode(mode === "signin" ? "signup" : "signin");
            }}
          >
            <span>{mode === "signin" ? "Create Account" : "Have an Account? Sign In"}</span>
          </TvAccountBtn>
        </div>
      </div>
    </div>
  );
}
