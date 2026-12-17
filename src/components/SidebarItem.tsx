import { NavLink } from 'react-router-dom';
import { IconType } from 'react-icons';

interface SidebarItemProps {
  icon: IconType;
  label: string;
  active?: boolean;
  href: string;
}

const SidebarItem = ({ icon: Icon, label, active, href }: SidebarItemProps) => (
  <NavLink to={href} className={`relative flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-neutral-800/50 hover:text-white active:scale-[0.97] ${active ? 'bg-neutral-800 text-white' : 'text-neutral-400'}`}>
    {active && <span aria-hidden="true" className="absolute left-0 h-5 w-1 rounded-full bg-emerald-500" />}
    <Icon size={20} className={active ? 'shrink-0 text-teal-400' : 'shrink-0'} />
    <span className="truncate">{label}</span>
  </NavLink>
);

export default SidebarItem;
