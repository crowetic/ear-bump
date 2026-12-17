import MediaSkeleton from '../MediaSkeleton';

const PageLoader = () => (
  <div className="fixed inset-0 z-50 overflow-y-auto bg-neutral-900/90 p-6 backdrop-blur-md">
    <div aria-hidden="true" className="mb-8 h-32 animate-pulse rounded-xl bg-neutral-700" />
    <MediaSkeleton />
  </div>
);

export default PageLoader;
