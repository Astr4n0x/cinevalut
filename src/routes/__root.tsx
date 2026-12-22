import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { AuthProvider } from "@/lib/auth";
import { SiteHeader } from "@/components/SiteHeader";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: unknown; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "CineVault - Movies & Series Discovery" },
      {
        name: "description",
        content: "Discover trending movies and TV series across every genre.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Inter+Tight:wght@400;500;600;700&display=swap",
      },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

const CHROME68_POLYFILL = `
(function () {
  var g = typeof window !== "undefined" ? window : self;
  if (typeof globalThis === "undefined") {
    g.globalThis = g;
  }
  if (typeof g.queueMicrotask !== "function") {
    g.queueMicrotask = function (cb) {
      Promise.resolve().then(cb);
    };
  }
  if (typeof Object.hasOwn !== "function") {
    Object.hasOwn = function (obj, prop) {
      return Object.prototype.hasOwnProperty.call(obj, prop);
    };
  }
  if (typeof Object.fromEntries !== "function") {
    Object.fromEntries = function (entries) {
      var res = {};
      if (!entries) return res;
      var arr = Array.from(entries);
      for (var i = 0; i < arr.length; i++) {
        res[arr[i][0]] = arr[i][1];
      }
      return res;
    };
  }
  if (!Array.prototype.flat) {
    Array.prototype.flat = function (depth) {
      var d = depth === undefined ? 1 : Number(depth);
      var flatten = function (arr, lvl) {
        var out = [];
        for (var i = 0; i < arr.length; i++) {
          if (i in arr) {
            var val = arr[i];
            if (Array.isArray(val) && lvl > 0) {
              out = out.concat(flatten(val, lvl - 1));
            } else {
              out.push(val);
            }
          }
        }
        return out;
      };
      return flatten(this, d);
    };
  }
  if (!Array.prototype.flatMap) {
    Array.prototype.flatMap = function (fn, thisArg) {
      return this.map(fn, thisArg).flat(1);
    };
  }
  if (!Array.prototype.at) {
    Array.prototype.at = function (n) {
      var len = this.length >>> 0;
      var k = Math.trunc(n) || 0;
      if (k < 0) k += len;
      return k < 0 || k >= len ? undefined : this[k];
    };
  }
  if (!String.prototype.at) {
    String.prototype.at = function (n) {
      var len = this.length;
      var k = Math.trunc(n) || 0;
      if (k < 0) k += len;
      return k < 0 || k >= len ? undefined : this.charAt(k);
    };
  }
  if (!String.prototype.replaceAll) {
    String.prototype.replaceAll = function (search, replacement) {
      if (search instanceof RegExp) {
        if (!search.global) {
          throw new TypeError("String.prototype.replaceAll called with a non-global RegExp");
        }
        return this.replace(search, replacement);
      }
      var s = String(search);
      if (s === "") {
        return this.split("").join(String(replacement));
      }
      return this.split(s).join(String(replacement));
    };
  }
  if (typeof Promise.allSettled !== "function") {
    Promise.allSettled = function (promises) {
      return Promise.all(
        Array.from(promises).map(function (p) {
          return Promise.resolve(p).then(
            function (value) { return { status: "fulfilled", value: value }; },
            function (reason) { return { status: "rejected", reason: reason }; }
          );
        })
      );
    };
  }
  if (typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout !== "function") {
    AbortSignal.timeout = function (ms) {
      var ctrl = new AbortController();
      setTimeout(function () { ctrl.abort(); }, ms);
      return ctrl.signal;
    };
  }
})();
`;

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <script dangerouslySetInnerHTML={{ __html: CHROME68_POLYFILL }} />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isTvRoute = pathname === "/tv" || pathname.startsWith("/tv/");

  if (isTvRoute) {
    return (
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <Outlet />
        </AuthProvider>
      </QueryClientProvider>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <div className="flex min-h-screen flex-col">
          <SiteHeader />
          {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
          <main className="flex-1">
            <Outlet />
          </main>
          <footer className="border-t border-white/[0.06] bg-background/80 px-4 py-10 md:px-8">
            <div className="mx-auto flex max-w-[1600px] flex-col items-center justify-between gap-6 sm:flex-row">
              <div className="flex items-center gap-3">
                <span className="font-display text-2xl tracking-widest text-gold">CINEVAULT</span>
                <span className="h-4 w-px bg-border" />
                <span className="text-xs text-muted-foreground">Curated Cinema &amp; Series</span>
              </div>
              <nav className="flex items-center gap-6 text-xs font-medium text-muted-foreground">
                <Link to="/" className="transition-colors hover:text-foreground">
                  Home
                </Link>
                <Link to="/movies" className="transition-colors hover:text-foreground">
                  Movies
                </Link>
                <Link to="/series" className="transition-colors hover:text-foreground">
                  Series
                </Link>
                <Link to="/anime" className="transition-colors hover:text-foreground">
                  Anime
                </Link>
              </nav>
              <p className="text-center text-xs text-muted-foreground sm:text-right">
                Metadata &amp; imagery provided by TMDB. Not endorsed or certified by TMDB.
              </p>
            </div>
          </footer>
        </div>
      </AuthProvider>
    </QueryClientProvider>
  );
}
