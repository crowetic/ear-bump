import { IconType } from 'react-icons';
import { HiMusicNote } from 'react-icons/hi';
import { Link } from 'react-router-dom';

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: IconType;
  href?: string;
  action?: string;
}

const EmptyState = ({ title, description, icon: Icon = HiMusicNote, href, action }: EmptyStateProps) => (
  <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
    <Icon size={48} className="text-neutral-600" aria-hidden="true" />
    <h3 className="text-lg font-medium text-neutral-400">{title}</h3>
    <p className="max-w-md text-sm leading-relaxed text-neutral-500">{description}</p>
    {href && action && <Link to={href} className="mt-2 rounded-full bg-emerald-500 px-6 py-3 text-sm font-semibold text-white transition-all hover:bg-emerald-400 active:scale-[0.97] active:bg-emerald-600">{action}</Link>}
  </div>
);

export default EmptyState;
