import { useNavigate } from 'react-router-dom';
import PlayButton from './PlayButton';

interface ListItemProps {
  image: string;
  name: string;
  href: string;
}

const ListItem = ({ image, name }: ListItemProps) => {
  const navigate = useNavigate();
  return (
    <button type="button" onClick={() => navigate('/liked')}
      className="group relative flex items-center gap-4 overflow-hidden rounded-xl bg-neutral-800/60 pr-4 text-left transition-all duration-200 hover:scale-[1.02] hover:shadow-xl active:scale-[0.97]">
      <span className="relative h-16 w-16 shrink-0 overflow-hidden">
        <img src={image} alt="" className="h-full w-full object-cover" />
        <span className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
      </span>
      <span className="min-w-0 flex-1 truncate text-sm font-medium text-white">{name}</span>
      <PlayButton />
    </button>
  );
};

export default ListItem;
