import { useRef, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { LayoutDashboard, Users, Music, Activity, Mic, Database, Plus, FolderOpen, X, Trash2, ChartNoAxesColumnIncreasing, CalendarRange } from 'lucide-react';
import clsx from 'clsx';
import { useData } from '../context/DataContext';

const navItems = [
  { name: 'Dashboard', path: '/', icon: LayoutDashboard },
  { name: 'Artistes', path: '/artists', icon: Users },
  { name: 'Titres', path: '/tracks', icon: Music },
  { name: 'Comparaison', path: '/comparison', icon: ChartNoAxesColumnIncreasing },
  { name: 'Comparer les mois', path: '/evolution', icon: CalendarRange },
  { name: 'Podcasts', path: '/podcasts', icon: Mic },
  { name: 'Habitudes', path: '/habits', icon: Activity },
  { name: 'Données brutes', path: '/raw', icon: Database },
];

export default function Sidebar() {
  const { loadFiles, datasets, activeDatasetId, switchDataset, deleteDataset, requestConfirm } = useData();
  const newDatasetRef = useRef(null);
  const newDatasetFolderRef = useRef(null);
  const [showManager, setShowManager] = useState(false);

  return (
    <div className="w-64 bg-[#000000] h-screen fixed top-0 left-0 flex flex-col p-6 text-white overflow-y-auto">
      <div className="flex items-center gap-3 mb-10">
        <img src="/favicon.svg" alt="SpotApp Logo" className="w-9 h-9" />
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

      <div className="mt-auto pt-6 border-t border-[#282828] space-y-2">
        <button 
          onClick={() => setShowManager(true)}
          className="flex items-center gap-4 px-4 py-3 w-full rounded-md transition-colors font-medium text-sm text-[#B3B3B3] hover:text-white hover:bg-[#282828] text-left mt-2 border border-[#282828]"
        >
          <Database size={20} />
          Gérer les données
        </button>

        <input type="file" ref={newDatasetRef} multiple accept=".json" className="hidden" onChange={(e) => { if(e.target.files.length) loadFiles(Array.from(e.target.files), false); }} />
        <input type="file" ref={newDatasetFolderRef} webkitdirectory="true" directory="true" className="hidden" onChange={(e) => { if(e.target.files.length) loadFiles(Array.from(e.target.files), false); }} />
      </div>

      {showManager && createPortal(
        <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-[#000000]/80 backdrop-blur-sm">
          <div className="bg-[#181818] border border-[#282828] rounded-xl w-[500px] max-w-[90vw] overflow-hidden shadow-2xl">
            <div className="p-6 border-b border-[#282828] flex items-center justify-between">
              <h3 className="text-xl font-bold text-white">Jeux de données</h3>
              <button onClick={() => setShowManager(false)} className="text-[#B3B3B3] hover:text-white"><X size={24} /></button>
            </div>
            <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
              {datasets.map(d => (
                <div key={d.id} className={clsx("flex items-center justify-between p-4 rounded-lg border", activeDatasetId === d.id ? "border-[#1DB954] bg-[#1DB954]/10" : "border-[#282828] bg-[#121212]")}>
                  <div className="flex items-center gap-3 cursor-pointer flex-1" onClick={() => { switchDataset(d.id); setShowManager(false); }}>
                    <div className={clsx("w-4 h-4 rounded-full border-2", activeDatasetId === d.id ? "border-[#1DB954] bg-[#1DB954]" : "border-[#B3B3B3]")}></div>
                    <span className="font-bold text-white max-w-[300px] truncate" title={d.name}>{d.name}</span>
                  </div>
                  <button onClick={async () => {
                    const confirmed = await requestConfirm("Voulez-vous vraiment supprimer ce jeu de données de manière permanente ?");
                    if (confirmed) deleteDataset(d.id);
                  }} className="text-red-500 hover:text-red-400 p-2 rounded-full hover:bg-red-500/10 ml-4">
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}
              
              {datasets.length === 0 && <p className="text-center text-[#B3B3B3] py-4">Aucun jeu de données.</p>}
            </div>
            <div className="p-6 border-t border-[#282828] bg-[#121212] flex gap-3">
              <button 
                onClick={() => { newDatasetRef.current?.click(); setShowManager(false); }} 
                className="flex-1 flex items-center justify-center gap-2 bg-[#282828] hover:bg-[#3E3E3E] text-white font-bold py-3 rounded-full transition-colors text-sm"
              >
                <Plus size={18} /> Fichiers
              </button>
              <button 
                onClick={() => { newDatasetFolderRef.current?.click(); setShowManager(false); }} 
                className="flex-1 flex items-center justify-center gap-2 bg-[#1DB954] hover:bg-[#1ed760] text-black font-bold py-3 rounded-full transition-colors text-sm"
              >
                <FolderOpen size={18} /> Dossier
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
