import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import Autoplay from "embla-carousel-autoplay";
import { Play, Star } from "lucide-react";
import { useRef } from "react";
import { getTrending } from "@/lib/tmdb.functions";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export function HeroCarousel() {
  const fetchTrending = useServerFn(getTrending);
  const autoplay = useRef(Autoplay({ delay: 6000, stopOnInteraction: false }));
  const { data, isPending } = useQuery({
    queryKey: ["trending-hero"],
    queryFn: () => fetchTrending(),
    staleTime: 10 * 60_000,
  });

  if (isPending || !data?.length) {
    return <Skeleton className="h-[62vh] w-full rounded-none md:h-[76vh]" />;
  }

  return (
    <Carousel opts={{ loop: true }} plugins={[autoplay.current]} className="relative">
      <CarouselContent className="ml-0">
        {data.map((item) => (
          <CarouselItem key={`${item.mediaType}-${item.id}`} className="pl-0">
            <div className="relative h-[62vh] w-full md:h-[76vh]">
              {item.backdrop && (
                <img
                  src={item.backdrop}
                  alt={`${item.title} backdrop`}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              )}
              <div className="hero-fade absolute inset-0" />
              <div className="absolute inset-x-0 bottom-0 px-4 pb-14 md:px-8 md:pb-20">
                <div className="max-w-2xl">
                  <span className="text-xs font-semibold uppercase tracking-[0.3em] text-primary">
                    Trending {item.mediaType === "tv" ? "Series" : "Movie"}
                  </span>
                  <h1 className="mt-2 text-5xl leading-none md:text-7xl">{item.title}</h1>
                  <div className="mt-3 flex items-center gap-3 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Star className="size-4 fill-primary text-primary" />
                      {item.rating.toFixed(1)}
                    </span>
                    <span>{item.year}</span>
                  </div>
                  <p className="mt-3 line-clamp-3 text-sm text-muted-foreground md:text-base">{item.overview}</p>
                  <Button asChild size="lg" className="mt-6">
                    <Link to="/title/$mediaType/$id" params={{ mediaType: item.mediaType, id: String(item.id) }}>
                      <Play className="size-4" /> View details
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          </CarouselItem>
        ))}
      </CarouselContent>
      <CarouselPrevious className="left-4 hidden md:flex" />
      <CarouselNext className="right-4 hidden md:flex" />
    </Carousel>
  );
}
