import { Link } from 'react-router-dom';
import Header from '../../components/Header';
import SearchInput from '../../components/SearchInput';
import UnifiedSearchContent from '../../components/UnifiedSearchContent';
import { useSelector } from 'react-redux';
import { RootState } from '../../state/store';
import useCategorySongs from '../../hooks/useCategorySongs';
import { useState } from 'react';

export const Search = () => {
  const query = useSelector((state: RootState) => state.global.queriedValue);
  const categories = useCategorySongs();
  const [category, setCategory] = useState<string | null>(null);
  return (
    <div className="bg-neutral-900 rounded-lg h-full w-full overflow-hidden overflow-y-auto">
      <Header className="from-bg-neutral-900">
        <div className="mb-2 flex flex-col gap-y-6">
          <h1 className="text-white text-3xl font-semibold">Search</h1>
          <SearchInput />
          <Link className="text-sm text-emerald-300 hover:underline" to="/playlists/smart">Smart playlists · Filter by mood, year and tempo</Link>
        </div>
      </Header>
      <UnifiedSearchContent query={query} categories={categories} category={category} onCategoryChange={setCategory} />
    </div>
  );
};
