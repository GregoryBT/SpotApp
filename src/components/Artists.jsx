import { useState, useMemo } from 'react';
import { useData } from '../context/DataContext';
import { msToHoursMinutes } from '../utils/dataUtils';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { ArrowUpDown, Search } from 'lucide-react';

export default function Artists() {
  const { filteredData } = useData();
  const navigate = useNavigate();
  
  const [sortConfig, setSortConfig] = useState({ key: 'totalMs', direction: 'desc' });
  const [search, setSearch] = useState('');

  const artistStats = useMemo(() => {
    const stats = {};
    
    filteredData.filter(i => i.mediaType === 'Music').forEach(item => {
      const artist = item.master_metadata_album_artist_name || 'Inconnu';
      if (!stats[artist]) {
        stats[artist] = {
          name: artist,
          totalMs: 0,
          plays: 0,
          skips: 0,
          shuffles: 0,
          firstPlay: item.parsed_date,
          lastPlay: item.parsed_date,
        };
      }
      
      const s = stats[artist];
      s.totalMs += item.ms_played;
      s.plays += 1;
      if (item.skipped) s.skips += 1;
      if (item.shuffle) s.shuffles += 1;
      
      if (item.parsed_date < s.firstPlay) s.firstPlay = item.parsed_date;
      if (item.parsed_date > s.lastPlay) s.lastPlay = item.parsed_date;
    });

    const list = Object.values(stats).map(s => ({
      ...s,
      skipPercent: s.plays > 0 ? (s.skips / s.plays) * 100 : 0,
      shufflePercent: s.plays > 0 ? (s.shuffles / s.plays) * 100 : 0,
    }));

    list.sort((a, b) => {
      if (a[sortConfig.key] < b[sortConfig.key]) {
        return sortConfig.direction === 'asc' ? -1 : 1;
      }
      if (a[sortConfig.key] > b[sortConfig.key]) {
        return sortConfig.direction === 'asc' ? 1 : -1;
      }
      return 0;
    });

    list.forEach((a, index) => {
      a.globalRank = index + 1;
    });

    if (search.trim()) {
      const q = search.toLowerCase();
      return list.filter(a => a.name.toLowerCase().includes(q));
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
          <h2 className="text-2xl font-bold">Classement Artistes</h2>
          <p className="text-[#B3B3B3] text-sm mt-1">{artistStats.length} artistes trouvés</p>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-2.5 text-[#B3B3B3]" size={18} />
          <input 
            type="text" 
            placeholder="Rechercher un artiste..." 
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
              <Th label="Artiste" sortKey="name" />
              <Th label="Temps total" sortKey="totalMs" />
              <Th label="Nb lectures" sortKey="plays" />
              <Th label="% Skip" sortKey="skipPercent" />
              <Th label="% Shuffle" sortKey="shufflePercent" />
              <Th label="Première écoute" sortKey="firstPlay" />
              <Th label="Dernière écoute" sortKey="lastPlay" />
            </tr>
          </thead>
          <tbody>
            {artistStats.slice(0, 100).map((artist) => (
              <tr 
                key={artist.name} 
                className="border-b border-[#282828]/50 hover:bg-[#282828] cursor-pointer transition-colors"
                onClick={() => navigate(`/artist/${encodeURIComponent(artist.name)}`)}
              >
                <td className="py-3 px-4 font-bold text-white flex items-center gap-3">
                  <span className="text-[#B3B3B3] w-6">{artist.globalRank}</span>
                  {artist.name}
                </td>
                <td className="py-3 px-4 text-[#1DB954] font-medium">{msToHoursMinutes(artist.totalMs)}</td>
                <td className="py-3 px-4">{artist.plays.toLocaleString()}</td>
                <td className="py-3 px-4">{artist.skipPercent.toFixed(1)}%</td>
                <td className="py-3 px-4">{artist.shufflePercent.toFixed(1)}%</td>
                <td className="py-3 px-4 text-[#B3B3B3]">{format(artist.firstPlay, 'dd/MM/yyyy')}</td>
                <td className="py-3 px-4 text-[#B3B3B3]">{format(artist.lastPlay, 'dd/MM/yyyy')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
