import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { BiSearch } from 'react-icons/bi';
import Input from './Input';
import { resetQueriedList, setQueriedValue } from '../state/features/globalSlice';
import { RootState } from '../state/store';

const SearchInput = () => {
  const dispatch = useDispatch();
  const query = useSelector((state: RootState) => state.global.queriedValue);
  const [value, setValue] = useState(query);

  useEffect(() => {
    const timeout = setTimeout(() => {
      if (value === query) return;
      dispatch(resetQueriedList());
      dispatch(setQueriedValue(value));
    }, 300);
    return () => clearTimeout(timeout);
  }, [value, query, dispatch]);

  return <div className="relative">
    <BiSearch size={20} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-neutral-500" />
    <Input className="rounded-full bg-neutral-800/80 pl-12 text-neutral-300" aria-label="Search music" placeholder="Search songs, artists, albums or playlists"
    value={value} onChange={(event) => setValue(event.target.value)} />
  </div>;
};

export default SearchInput;
