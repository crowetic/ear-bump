import React, { useState, useEffect, useRef } from 'react'
import { useInView } from 'react-intersection-observer'
import MediaSkeleton from '../MediaSkeleton'

interface Props {
  onLoadMore: () => Promise<void>
}

const LazyLoad: React.FC<Props> = ({ onLoadMore }) => {
  const [isFetching, setIsFetching] = useState<boolean>(false)

  const firstLoad = useRef(false)
  const [ref, inView] = useInView({
    threshold: 0.7
  })

  useEffect(() => {
    if (inView) {
      setIsFetching(true)
      onLoadMore().finally(() => {
        setIsFetching(false)
        firstLoad.current = true
      })
    }
  }, [inView])

  return (
    <div ref={ref} className="min-h-[25px] w-full overflow-hidden px-6 py-2">
      {isFetching && <MediaSkeleton layout="list" count={2} />}
    </div>
  );
};

export default LazyLoad;
