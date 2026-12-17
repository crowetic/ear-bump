import { Link } from 'react-router-dom';
import PlayButton from './PlayButton';
import radioImg from '../assets/img/radio-cassette.webp';

interface BrowseCardProps {
  title: string;
  subtitle: string;
  href: string;
  image?: string | null;
  index: number;
}

const BrowseCard = ({ title, subtitle, href, image, index }: BrowseCardProps) => (
  <Link to={href} style={{ animationDelay: `${Math.min(index * 50, 500)}ms` }}
    className="group min-w-0 overflow-hidden rounded-xl bg-neutral-800/60 p-3 transition-all duration-200 hover:scale-[1.02] hover:shadow-xl active:scale-[0.97] motion-safe:animate-fade-in">
    <div className="relative aspect-square overflow-hidden rounded-lg">
      <img src={image || radioImg} alt="" loading="lazy" className="h-full w-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
      <div className="absolute bottom-3 right-3"><PlayButton /></div>
    </div>
    <p className="mt-3 truncate text-sm font-medium text-white">{title}</p>
    <p className="mt-1 truncate text-xs text-neutral-400">{subtitle}</p>
  </Link>
);

export default BrowseCard;
