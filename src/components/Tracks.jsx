import { useState, useMemo } from 'react';
import { useData } from '../context/DataContext';
import { msToHoursMinutes } from '../utils/dataUtils';
import { format } from 'date-fns';
import { ArrowUpDown } from 'lucide-react';

export default function Tracks() {
  const { filteredData } = useData();
  
  const [sortConfig, setSortConfig] = useState({ key: 'totalMs', direction: 'desc' });

  const trackStats = useMemo(() => {
    const stats = {};
    
    filteredData.forEach(item => {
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
          firstPlay: item.parsed_date,
          lastPlay: item.parsed_date,
        };
      }
      
      const s = stats[key];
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

    // Sorting
    list.sort((a, b) => {
      if (a[sortConfig.key] < b[sortConfig.key]) {
        return sortConfig.direction === 'asc' ? -1 : 1;
      }
      if (a[sortConfig.key] > b[sortConfig.key]) {
        return sortConfig.direction === 'asc' ? 1 : -1;
      }
      return 0;
    });

    return list;
  }, [filteredData, sortConfig]);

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
      <div className="p-6 border-b border-[#282828]">
        <h2 className="text-2xl font-bold">Classement Titres</h2>
        <p className="text-[#B3B3B3] text-sm mt-1">{trackStats.length} titres trouvés</p>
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
              <Th label="% Skip" sortKey="skipPercent" />
              <Th label="Première / Dernière écoute" sortKey="firstPlay" />
            </tr>
          </thead>
          <tbody>
            {trackStats.slice(0, 100).map((track, idx) => (
              <tr 
                key={track.key} 
                className="border-b border-[#282828]/50 hover:bg-[#282828] transition-colors"
              >
                <td className="py-3 px-4 font-bold text-white flex items-center gap-3">
                  <span className="text-[#B3B3B3] w-6">{idx + 1}</span>
                  {track.name}
                </td>
                <td className="py-3 px-4 text-[#B3B3B3] font-medium">{track.artist}</td>
                <td className="py-3 px-4 text-[#B3B3B3] truncate max-w-[150px]" title={track.album}>{track.album}</td>
                <td className="py-3 px-4 text-[#1DB954] font-medium">{msToHoursMinutes(track.totalMs)}</td>
                <td className="py-3 px-4">{track.plays.toLocaleString()}</td>
                <td className="py-3 px-4">{track.skipPercent.toFixed(1)}%</td>
                <td className="py-3 px-4 text-[#B3B3B3] text-xs">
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
