import { useState, useMemo } from 'react';
import { useData } from '../context/DataContext';
import { msToHoursMinutes } from '../utils/dataUtils';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { ArrowUpDown, Search } from 'lucide-react';

export default function Podcasts() {
  const { filteredData } = useData();
  const navigate = useNavigate();
  
  const [sortConfig, setSortConfig] = useState({ key: 'totalMs', direction: 'desc' });
  const [search, setSearch] = useState('');

  const podcastStats = useMemo(() => {
    const stats = {};
    
    // On ne garde que les podcasts et les livres audio
    filteredData.filter(i => i.mediaType === 'Podcast' || i.mediaType === 'Audiobook').forEach(item => {
      const show = item.master_metadata_album_artist_name || 'Inconnu';
      if (!stats[show]) {
        stats[show] = {
          name: show,
          type: item.mediaType === 'Podcast' ? 'Podcast' : 'Livre Audio',
          totalMs: 0,
          plays: 0,
          firstPlay: item.parsed_date,
          lastPlay: item.parsed_date,
        };
      }
      
      const s = stats[show];
      s.totalMs += item.ms_played;
      s.plays += 1;
      
      if (item.parsed_date < s.firstPlay) s.firstPlay = item.parsed_date;
      if (item.parsed_date > s.lastPlay) s.lastPlay = item.parsed_date;
    });

    const list = Object.values(stats);

    list.sort((a, b) => {
      if (a[sortConfig.key] < b[sortConfig.key]) {
        return sortConfig.direction === 'asc' ? -1 : 1;
      }
      if (a[sortConfig.key] > b[sortConfig.key]) {
        return sortConfig.direction === 'asc' ? 1 : -1;
      }
      return 0;
    });

    list.forEach((p, index) => {
      p.globalRank = index + 1;
    });

    if (search.trim()) {
      const q = search.toLowerCase();
      return list.filter(p => p.name.toLowerCase().includes(q));
    }

    return list;
  }, [filteredData, sortConfig, search]);

  const requestSort = (key) => {
    let direction = 'desc';
    if (sortConfig.key === key && sortConfig.direction === 'desc') {
      direction = 'asc';
    }
    setSortConfig({ key, direction });
  };

  const Th = ({ label, sortKey }) => (
    <th 
      className="text-left py-3 px-4 font-semibold text-[#B3B3B3] border-b border-[#282828] cursor-pointer hover:text-white transition-colors"
      onClick={() => requestSort(sortKey)}
    >
      <div className="flex items-center gap-1">
        {label}
        <ArrowUpDown size={14} className={sortConfig.key === sortKey ? "text-[#1DB954]" : "opacity-50"} />
      </div>
    </th>
  );

  return (
    <div className="bg-[#181818] rounded-xl border border-[#282828] overflow-hidden">
      <div className="flex flex-col gap-4 border-b border-[#282828] p-4 sm:p-6 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-2xl font-bold">Classement Podcasts & Livres</h2>
          <p className="text-[#B3B3B3] text-sm mt-1">{podcastStats.length} émissions trouvées</p>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-2.5 text-[#B3B3B3]" size={18} />
          <input 
            type="text" 
            placeholder="Rechercher une émission..." 
            className="w-full rounded-full border border-[#3E3E3E] bg-[#282828] py-2 pl-10 pr-4 text-sm text-white outline-none transition-all focus:border-[#1DB954] focus:ring-1 focus:ring-[#1DB954] md:w-64"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      </div>
      
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-[#121212]">
              <Th label="Émission" sortKey="name" />
              <Th label="Type" sortKey="type" />
              <Th label="Temps d'écoute" sortKey="totalMs" />
              <Th label="Épisodes lus" sortKey="plays" />
              <Th label="Première / Dernière écoute" sortKey="firstPlay" />
            </tr>
          </thead>
          <tbody>
            {podcastStats.slice(0, 100).map((pod) => (
              <tr 
                key={pod.name} 
                className="border-b border-[#282828]/50 hover:bg-[#282828] cursor-pointer transition-colors"
                onClick={() => navigate(`/artist/${encodeURIComponent(pod.name)}`)}
              >
                <td className="py-3 px-4 font-bold text-white flex items-center gap-3">
                  <span className="text-[#B3B3B3] w-6">{pod.globalRank}</span>
                  {pod.name}
                </td>
                <td className="py-3 px-4 text-[#B3B3B3]">{pod.type}</td>
                <td className="py-3 px-4 text-[#1DB954] font-medium">{msToHoursMinutes(pod.totalMs)}</td>
                <td className="py-3 px-4">{pod.plays.toLocaleString()}</td>
                <td className="py-3 px-4 text-[#B3B3B3] text-xs">
                  {format(pod.firstPlay, 'dd/MM/yyyy')} <br/>
                  {format(pod.lastPlay, 'dd/MM/yyyy')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
