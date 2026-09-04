import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getList, type MediaType } from "@/lib/tmdb.functions";
import { MediaCard } from "./MediaCard";
import { Skeleton } from "@/components/ui/skeleton";

export function MediaRow({
  title,
  mediaType,
  path,
  genreId,
}: {
  title: string;
  mediaType: MediaType;
  path: string;
  genreId?: number;
}) {
  const fetchList = useServerFn(getList);
  const { data, isPending, isError } = useQuery({
    queryKey: ["list", mediaType, path, genreId ?? null],
    queryFn: () => fetchList({ data: { mediaType, path, genreId } }),
    staleTime: 5 * 60_000,
  });

  if (isError) return null;

  return (
    <section className="py-5">
      <h2 className="mb-3 px-4 text-2xl md:px-8">{title}</h2>
      <div className="no-scrollbar flex gap-4 overflow-x-auto px-4 pb-2 md:px-8">
        {isPending
          ? Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[2/3] w-[150px] shrink-0 rounded-lg sm:w-[180px]" />
            ))
          : data?.items.slice(0, 18).map((item) => <MediaCard key={`${item.mediaType}-${item.id}`} item={item} />)}
      </div>
    </section>
  );
}
