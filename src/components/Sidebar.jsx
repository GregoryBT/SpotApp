import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Users, Music, Activity, ArrowLeftRight, Database, LogOut } from 'lucide-react';
import clsx from 'clsx';
import { useData } from '../context/DataContext';

const navItems = [
  { name: 'Dashboard', path: '/', icon: LayoutDashboard },
  { name: 'Artistes', path: '/artists', icon: Users },
  { name: 'Titres', path: '/tracks', icon: Music },
  { name: 'Habitudes', path: '/habits', icon: Activity },
  { name: 'Comparaison', path: '/comparison', icon: ArrowLeftRight },
  { name: 'Données brutes', path: '/raw', icon: Database },
];

export default function Sidebar() {
  const { clearData } = useData();

  return (
    <div className="w-64 bg-[#000000] h-screen fixed top-0 left-0 flex flex-col p-6 text-white overflow-y-auto">
      <div className="flex items-center gap-3 mb-10">
        <div className="w-8 h-8 rounded-full bg-[#1DB954] flex items-center justify-center">
          <Music size={18} className="text-black" />
        </div>
        <h1 className="text-xl font-bold tracking-tight">SpotApp</h1>
      </div>
      <nav className="flex-1 space-y-2">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) => clsx(
              'flex items-center gap-4 px-4 py-3 rounded-md transition-colors font-medium text-sm',
              isActive ? 'bg-[#282828] text-white' : 'text-[#B3B3B3] hover:text-white'
            )}
          >
            <item.icon size={20} />
            {item.name}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto pt-6 border-t border-[#282828]">
        <button 
          onClick={clearData}
          className="flex items-center gap-4 px-4 py-3 w-full rounded-md transition-colors font-medium text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10 text-left"
        >
          <LogOut size={20} />
          Changer de données
        </button>
      </div>
    </div>
  );
}
