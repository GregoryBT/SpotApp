import { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useData } from '../context/DataContext';
import { msToHoursMinutes } from '../utils/dataUtils';
import { format } from 'date-fns';
import { ArrowUpDown, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function Tracks() {
  const { filteredData } = useData();
  const navigate = useNavigate();
  
  const [sortConfig, setSortConfig] = useState({ key: 'totalMs', direction: 'desc' });
  const [search, setSearch] = useState('');
  const [activeStreakMsg, setActiveStreakMsg] = useState(null);
  const [popoverPos, setPopoverPos] = useState({ top: 0, left: 0 });

  const trackStats = useMemo(() => {
    const stats = {};
    let lastTrackKey = null;
    let currentStreak = 0;
    let currentStreakStart = null;
    
    filteredData.filter(i => i.mediaType === 'Music').forEach(item => {
      const track = item.master_metadata_track_name || 'Inconnu';
      const artist = item.master_metadata_album_artist_name || 'Inconnu';
      const album = item.master_metadata_album_album_name || 'Inconnu';
      const key = `${track} - ${artist}`;

      if (!stats[key]) {
        stats[key] = {
          key,
          name: track,
          artist,
          album,
          totalMs: 0,
          plays: 0,
          skips: 0,
          maxStreak: 0,
          streakStart: null,
          streakEnd: null,
          firstPlay: item.parsed_date,
          lastPlay: item.parsed_date,
        };
      }

      if (lastTrackKey === key) {
        currentStreak++;
      } else {
        currentStreak = 1;
        currentStreakStart = item.parsed_date;
      }
      lastTrackKey = key;

      const s = stats[key];
      if (currentStreak > s.maxStreak) {
        s.maxStreak = currentStreak;
        s.streakStart = currentStreakStart;
        s.streakEnd = item.parsed_date;
      }
      
      s.totalMs += item.ms_played;
      s.plays += 1;
      if (item.skipped) s.skips += 1;
      
      if (item.parsed_date < s.firstPlay) s.firstPlay = item.parsed_date;
      if (item.parsed_date > s.lastPlay) s.lastPlay = item.parsed_date;
    });

    const list = Object.values(stats).map(s => ({
      ...s,
      skipPercent: s.plays > 0 ? (s.skips / s.plays) * 100 : 0,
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

    list.forEach((t, index) => {
      t.globalRank = index + 1;
    });

    if (search.trim()) {
      const q = search.toLowerCase();
      return list.filter(t => t.name.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q));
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
          <h2 className="text-2xl font-bold">Classement Titres</h2>
          <p className="text-[#B3B3B3] text-sm mt-1">{trackStats.length} titres trouvés</p>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-2.5 text-[#B3B3B3]" size={18} />
          <input 
            type="text" 
            placeholder="Rechercher titre ou artiste..." 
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
              <Th label="Titre" sortKey="name" />
              <Th label="Artiste" sortKey="artist" />
              <Th label="Album" sortKey="album" />
              <Th label="Temps total" sortKey="totalMs" />
              <Th label="Nb lectures" sortKey="plays" />
              <Th label="Max d'affilée" sortKey="maxStreak" />
              <Th label="% Skip" sortKey="skipPercent" />
              <Th label="Première / Dernière écoute" sortKey="firstPlay" />
            </tr>
          </thead>
          <tbody>
            {trackStats.slice(0, 100).map((track) => (
              <tr 
                key={track.key} 
                className="border-b border-[#282828]/50 hover:bg-[#282828] cursor-pointer transition-colors"
                onClick={() => navigate(`/track/${encodeURIComponent(track.artist)}/${encodeURIComponent(track.name)}`)}
              >
                <td className="py-3 px-4 font-bold text-white flex items-center gap-3">
                  <span className="text-[#B3B3B3] w-6">{track.globalRank}</span>
                  <div className="max-w-[200px] truncate" title={track.name}>{track.name}</div>
                </td>
                <td className="py-3 px-4 text-[#B3B3B3] font-medium min-w-[150px]">{track.artist}</td>
                <td className="py-3 px-4 text-[#B3B3B3] truncate max-w-[150px]" title={track.album}>{track.album}</td>
                <td className="py-3 px-4 text-[#1DB954] font-medium">{msToHoursMinutes(track.totalMs)}</td>
                <td className="py-3 px-4">{track.plays.toLocaleString()}</td>
                <td className="py-3 px-4">
                  {track.maxStreak > 1 ? (
                    <>
                      <span 
                        className="bg-[#282828] cursor-pointer px-2 py-1 rounded text-xs hover:bg-[#3E3E3E] hover:text-[#1DB954] transition-all border border-transparent hover:border-[#1DB954]/50"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (activeStreakMsg === track.key) {
                            setActiveStreakMsg(null);
                          } else {
                            const rect = e.currentTarget.getBoundingClientRect();
                            const tooltipHalfWidth = 96;
                            setPopoverPos({
                              top: rect.bottom + 8,
                              left: Math.min(
                                window.innerWidth - tooltipHalfWidth - 8,
                                Math.max(tooltipHalfWidth + 8, rect.left + rect.width / 2),
                              ),
                            });
                            setActiveStreakMsg(track.key);
                            setTimeout(() => setActiveStreakMsg(null), 4000);
                          }
                        }}
                      >
                        {track.maxStreak}x
                      </span>
                      {activeStreakMsg === track.key && createPortal(
                        <div 
                          className="fixed bg-[#121212] border border-[#282828] text-white p-3 rounded-lg shadow-xl z-[9999] text-xs w-48 pointer-events-none transition-all outline outline-1 outline-[#3E3E3E]"
                          style={{
                            top: popoverPos.top,
                            left: popoverPos.left,
                            transform: 'translateX(-50%)'
                          }}
                        >
                          <p className="font-bold text-[#1DB954] mb-1">Détails du record</p>
                          <p className="text-[#B3B3B3]">Du {format(track.streakStart, 'dd/MM/yyyy HH:mm')}<br/>au {format(track.streakEnd, 'dd/MM/yyyy HH:mm')}</p>
                          <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-[#121212] border-t border-l border-[#282828] rotate-45 outline outline-1 outline-[#3E3E3E]" style={{clipPath: 'polygon(0 0, 100% 0, 0 100%)'}}></div>
                        </div>,
                        document.body,
                      )}
                    </>
                  ) : (
                    <span className="text-[#B3B3B3]">-</span>
                  )}
                </td>
                <td className="py-3 px-4">{track.skipPercent.toFixed(1)}%</td>
                <td className="py-3 px-4 text-[#B3B3B3] text-xs min-w-[120px]">
                  {format(track.firstPlay, 'dd/MM/yyyy')} <br/> 
                  {format(track.lastPlay, 'dd/MM/yyyy')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
