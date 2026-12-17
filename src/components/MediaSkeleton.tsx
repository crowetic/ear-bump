const MediaSkeleton = ({ layout = 'grid', count = 8 }: { layout?: 'grid' | 'row' | 'list'; count?: number }) => (
  <div role="status" aria-label="Loading music" className={layout === 'row' ? 'flex gap-4 overflow-x-auto pb-3' : layout === 'list' ? 'flex flex-col gap-3' : 'grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-8'}>
    {Array.from({ length: count }, (_, index) => (
      <div key={index} aria-hidden="true" className={`animate-pulse rounded-xl bg-neutral-800/60 p-3 ${layout === 'row' ? 'w-40 shrink-0' : ''} ${layout === 'list' ? 'flex items-center gap-3' : ''}`}>
        <div className={`rounded-lg bg-neutral-700 ${layout === 'list' ? 'h-12 w-12 shrink-0' : 'mb-3 aspect-square w-full'}`} />
        <div className={layout === 'list' ? 'flex-1' : ''}>
          <div className="mb-2 h-4 w-3/4 rounded bg-neutral-700" />
          <div className="h-3 w-1/2 rounded bg-neutral-700" />
        </div>
      </div>
    ))}
    <span className="sr-only">Loading music…</span>
  </div>
);

export default MediaSkeleton;
