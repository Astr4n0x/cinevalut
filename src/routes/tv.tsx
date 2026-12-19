import { useEffect } from "react";
import { createFileRoute, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { TvFocusProvider } from "@/tv/focus";
import { TvTopNav } from "@/tv/components/TvTopNav";
import "@/tv/tv.css";

export const Route = createFileRoute("/tv")({
  head: () => ({
    meta: [
      { title: "CineVault TV — webOS Smart TV" },
      { name: "description", content: "CineVault Smart TV experience for LG webOS." },
    ],
  }),
  component: TvLayout,
});

function TvLayout() {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    const prev = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = "auto";
    return () => {
      document.documentElement.style.scrollBehavior = prev;
    };
  }, []);

  const isPlayerRoute =
    pathname.startsWith("/tv/watch/") || pathname.startsWith("/tv/anime-watch/");

  const handleBack = () => {
    if (pathname === "/tv" || pathname === "/tv/") {
      return;
    }
    if (window.history.length > 1) {
      window.history.back();
    } else {
      void navigate({ to: "/tv" });
    }
  };

  return (
    <TvFocusProvider onBack={handleBack}>
      <div className="tv-root">
        {!isPlayerRoute && <TvTopNav currentPath={pathname} />}
        <main className={isPlayerRoute ? "" : "tv-main"}>
          <Outlet />
        </main>
      </div>
    </TvFocusProvider>
  );
}
