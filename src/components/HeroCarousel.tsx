import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import Autoplay from "embla-carousel-autoplay";
import { Flame, Info, Play, Star } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { getTrending } from "@/lib/tmdb.functions";
import {
  Carousel,
  type CarouselApi,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function HeroCarousel() {
  const fetchTrending = useServerFn(getTrending);
  const autoplay = useRef(Autoplay({ delay: 6500, stopOnInteraction: false }));
  const [api, setApi] = useState<CarouselApi>();
  const [activeIndex, setActiveIndex] = useState(0);

  const { data, isPending } = useQuery({
    queryKey: ["trending-hero"],
    queryFn: () => fetchTrending(),
    staleTime: 10 * 60_000,
  });

  useEffect(() => {
    if (!api) return;
    const onSelect = () => setActiveIndex(api.selectedScrollSnap());
    onSelect();
    api.on("select", onSelect);
    return () => {
      api.off("select", onSelect);
    };
  }, [api]);

  if (isPending || !data?.length) {
    return <Skeleton className="h-[68vh] w-full rounded-none md:h-[82vh]" />;
  }

  return (
    <section className="relative">
      <Carousel
        setApi={setApi}
        opts={{ loop: true }}
        plugins={[autoplay.current]}
        className="relative"
      >
        <CarouselContent className="ml-0">
          {data.map((item) => (
            <CarouselItem key={`${item.mediaType}-${item.id}`} className="pl-0">
              <div className="relative h-[68vh] w-full overflow-hidden md:h-[82vh]">
                {item.backdrop && (
                  <img
                    src={item.backdrop}
                    alt={`${item.title} backdrop`}
                    className="absolute inset-0 h-full w-full scale-[1.02] object-cover object-center"
                  />
                )}
                <div className="hero-fade absolute inset-0" />
                <div className="hero-fade-side absolute inset-0" />

                <div className="absolute inset-x-0 bottom-0 mx-auto max-w-[1600px] px-4 pb-16 md:px-8 md:pb-24">
                  <div className="max-w-2xl">
                    <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-primary backdrop-blur-md">
                      <Flame className="size-3.5 fill-primary" />
                      Trending {item.mediaType === "tv" ? "Series" : "Movie"}
                    </div>

                    <h1 className="mt-4 text-5xl leading-[0.95] drop-shadow-lg sm:text-6xl md:text-8xl">
                      {item.title}
                    </h1>

                    <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-white/10 px-2.5 py-1 font-semibold tabular-nums backdrop-blur-md">
                        <Star className="size-3.5 fill-primary text-primary" />
                        {item.rating.toFixed(1)}
                      </span>
                      {item.year && (
                        <span className="rounded-md border border-white/10 bg-black/30 px-2.5 py-1 text-muted-foreground tabular-nums backdrop-blur-md">
                          {item.year}
                        </span>
                      )}
                      <span className="rounded-md border border-white/10 bg-black/30 px-2.5 py-1 text-xs uppercase tracking-wider text-muted-foreground backdrop-blur-md">
                        {item.mediaType === "tv" ? "TV Series" : "Feature Film"}
                      </span>
                    </div>

                    <p className="mt-4 line-clamp-3 max-w-xl text-sm leading-relaxed text-foreground/85 md:text-base">
                      {item.overview}
                    </p>

                    <div className="mt-7 flex flex-wrap items-center gap-3">
                      <Button
                        asChild
                        size="lg"
                        className="h-12 gap-2.5 rounded-full bg-primary px-7 text-sm font-bold text-primary-foreground shadow-[0_10px_30px_-8px_oklch(0.82_0.16_80/0.55)] transition-transform hover:scale-[1.02] hover:bg-primary/90"
                      >
                        <Link
                          to="/watch/$mediaType/$id"
                          params={{ mediaType: item.mediaType, id: String(item.id) }}
                        >
                          <Play className="size-4 fill-current" />
                          Watch Now
                        </Link>
                      </Button>

                      <Button
                        asChild
                        size="lg"
                        variant="secondary"
                        className="h-12 gap-2 rounded-full border border-white/15 bg-white/10 px-6 text-sm font-semibold text-foreground backdrop-blur-md hover:bg-white/20"
                      >
                        <Link
                          to="/title/$mediaType/$id"
                          params={{ mediaType: item.mediaType, id: String(item.id) }}
                        >
                          <Info className="size-4" />
                          Details
                        </Link>
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>

        <CarouselPrevious className="left-4 hidden size-11 border-white/15 bg-black/45 text-white backdrop-blur-md hover:bg-black/75 md:flex" />
        <CarouselNext className="right-4 hidden size-11 border-white/15 bg-black/45 text-white backdrop-blur-md hover:bg-black/75 md:flex" />
      </Carousel>

      {/* Slide indicators */}
      <div className="absolute bottom-14 right-4 z-20 hidden items-center gap-2 md:right-8 md:bottom-20 md:flex">
        {data.map((item, idx) => {
          const isCurrent = idx === activeIndex;
          return (
            <button
              key={`${item.mediaType}-${item.id}`}
              type="button"
              onClick={() => api?.scrollTo(idx)}
              aria-label={`Show slide ${idx + 1}: ${item.title}`}
              className={cn(
                "h-1.5 rounded-full transition-all cursor-pointer",
                isCurrent ? "w-8 bg-primary" : "w-2 bg-white/30 hover:bg-white/60",
              )}
            />
          );
        })}
      </div>
    </section>
  );
}
