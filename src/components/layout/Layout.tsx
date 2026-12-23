import { PlaylistDownloads } from '../PlaylistDownloads';
import React from 'react'
import { NavLink } from 'react-router-dom'
import { HiHome, HiSearch, HiHeart, HiCollection, HiMusicNote } from 'react-icons/hi'
import Sidebar  from '../Sidebar'
import Player from '../Player'
import AppVersion from '../AppVersion'

const destinations = [
  { href: '/', label: 'Home', icon: HiHome },
  { href: '/search', label: 'Search', icon: HiSearch },
  { href: '/liked', label: 'Liked', icon: HiHeart },
  { href: '/playlists', label: 'Playlists', icon: HiMusicNote },
  { href: '/library', label: 'Library', icon: HiCollection },
];

interface SidebarProps {
    children: React.ReactNode
}

export const Layout: React.FC<SidebarProps> = ({children}) => {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <AppVersion />
      <PlaylistDownloads>
        <div className="min-h-0 flex-1"><Sidebar songs={[]}>{children}</Sidebar></div>
        <Player />
        <nav aria-label="Mobile navigation" className="grid shrink-0 grid-cols-5 border-t border-neutral-800 bg-black pb-[env(safe-area-inset-bottom)] md:hidden">
          {destinations.map(({ href, label, icon: Icon }) => <NavLink key={href} to={href}
            className={({ isActive }) => `flex min-h-[56px] flex-col items-center justify-center gap-1 text-[11px] font-medium ${isActive ? 'text-emerald-400' : 'text-neutral-400'}`}>
            <Icon size={21} aria-hidden="true" />{label}
          </NavLink>)}
        </nav>
      </PlaylistDownloads>
    </div>
  
  )
}
