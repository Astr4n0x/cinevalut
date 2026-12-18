import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef } from "react";
import type { AnimeItem } from "@/lib/anime.functions";
import { AnimeCard } from "./AnimeCard";
import { Skeleton } from "@/components/ui/skeleton";

export function AnimeRow({
  title,
  items,
  isPending,
  genre,
}: {
  title: string;
  items: AnimeItem[];
  isPending: boolean;
  genre?: string;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  if (!isPending && items.length === 0) return null;

  const scrollByAmount = (direction: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * Math.max(320, el.clientWidth * 0.75), behavior: "smooth" });
  };

  return (
    <section className="group/row relative py-6">
      <div className="mx-auto mb-3.5 flex max-w-[1600px] items-baseline justify-between px-4 md:px-8">
        <div className="flex items-center gap-3">
          <span className="h-5 w-1 rounded-full bg-primary" />
          <h2 className="text-2xl tracking-wide md:text-3xl">{title}</h2>
        </div>

        <Link
          to="/anime/browse"
          search={{ genre, q: undefined }}
          className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground transition-colors hover:text-primary"
        >
          Explore all
          <ChevronRight className="size-3.5" />
        </Link>
      </div>

      <div className="relative mx-auto max-w-[1600px]">
        <button
          type="button"
          onClick={() => scrollByAmount(-1)}
          aria-label={`Scroll ${title} left`}
          className="absolute left-2 top-[38%] z-10 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/75 text-white opacity-0 shadow-xl backdrop-blur-md transition-all hover:border-primary/60 hover:bg-black group-hover/row:opacity-100 md:flex"
        >
          <ChevronLeft className="size-5" />
        </button>

        <div
          ref={scrollerRef}
          className="no-scrollbar flex gap-4 overflow-x-auto px-4 pb-2 md:gap-5 md:px-8"
        >
          {isPending
            ? Array.from({ length: 8 }).map((_, i) => (
                <Skeleton
                  key={i}
                  className="aspect-[2/3] w-[152px] shrink-0 rounded-xl sm:w-[184px]"
                />
              ))
            : items.slice(0, 18).map((item) => <AnimeCard key={item.id} item={item} />)}
        </div>

        <button
          type="button"
          onClick={() => scrollByAmount(1)}
          aria-label={`Scroll ${title} right`}
          className="absolute right-2 top-[38%] z-10 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/75 text-white opacity-0 shadow-xl backdrop-blur-md transition-all hover:border-primary/60 hover:bg-black group-hover/row:opacity-100 md:flex"
        >
          <ChevronRight className="size-5" />
        </button>
      </div>
    </section>
  );
}
