import { useState, useMemo } from 'react';
import { useData } from '../context/DataContext';
import { format } from 'date-fns';
import { ArrowUpDown, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { msToHoursMinutes } from '../utils/dataUtils';

export default function RawData() {
  const { filteredData } = useData();
  
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const rowsPerPage = 50;

  const [sortConfig, setSortConfig] = useState({ key: 'parsed_date', direction: 'desc' });

  const finalData = useMemo(() => {
    let result = [...filteredData];
    
    if (search.trim() !== '') {
      const q = search.toLowerCase();
      result = result.filter(item => 
        (item.master_metadata_track_name && item.master_metadata_track_name.toLowerCase().includes(q)) ||
        (item.master_metadata_album_artist_name && item.master_metadata_album_artist_name.toLowerCase().includes(q)) ||
        item.platform.toLowerCase().includes(q)
      );
    }

    result.sort((a, b) => {
      let valA = a[sortConfig.key];
      let valB = b[sortConfig.key];
      
      // strict comparison
      if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1;
      if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [filteredData, search, sortConfig]);

  const totalPages = Math.ceil(finalData.length / rowsPerPage);
  const currentData = finalData.slice((page - 1) * rowsPerPage, page * rowsPerPage);

  const requestSort = (key) => {
    let direction = 'desc';
    if (sortConfig.key === key && sortConfig.direction === 'desc') {
      direction = 'asc';
    }
    setSortConfig({ key, direction });
    setPage(1);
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
    <div className="bg-[#181818] rounded-xl border border-[#282828] overflow-hidden flex flex-col h-[calc(100vh-140px)]">
      <div className="flex flex-col gap-4 border-b border-[#282828] p-4 sm:p-6 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-2xl font-bold">Tableau Brut</h2>
          <p className="text-[#B3B3B3] text-sm mt-1">{finalData.length.toLocaleString()} lignes filtrées</p>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-2.5 text-[#B3B3B3]" size={18} />
          <input 
            type="text" 
            placeholder="Rechercher titre, artiste..." 
            className="w-full rounded-full border border-[#3E3E3E] bg-[#282828] py-2 pl-10 pr-4 text-sm text-white outline-none transition-all focus:border-[#1DB954] focus:ring-1 focus:ring-[#1DB954] md:w-64"
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-[#121212] z-10 shadow-sm">
            <tr>
              <Th label="Date et Heure" sortKey="parsed_date" />
              <Th label="Titre" sortKey="master_metadata_track_name" />
              <Th label="Artiste" sortKey="master_metadata_album_artist_name" />
              <Th label="Durée" sortKey="ms_played" />
              <Th label="Pays" sortKey="conn_country" />
              <Th label="Plateforme" sortKey="platform" />
              <th className="text-left py-3 px-4 text-[#B3B3B3] border-b border-[#282828]">Status</th>
            </tr>
          </thead>
          <tbody>
            {currentData.map((row, idx) => (
              <tr key={idx} className="border-b border-[#282828]/50 hover:bg-[#282828] transition-colors">
                <td className="py-2 px-4 whitespace-nowrap">{format(row.parsed_date, 'yyyy-MM-dd HH:mm:ss')}</td>
                <td className="py-2 px-4 font-medium text-white max-w-[200px] truncate" title={row.master_metadata_track_name}>
                  {row.master_metadata_track_name}
                </td>
                <td className="py-2 px-4 text-[#B3B3B3] max-w-[200px] truncate" title={row.master_metadata_album_artist_name}>
                  {row.master_metadata_album_artist_name}
                </td>
                <td className="py-2 px-4 text-[#1DB954]">{msToHoursMinutes(row.ms_played)}</td>
                <td className="py-2 px-4 text-[#B3B3B3]">{row.conn_country}</td>
                <td className="py-2 px-4 text-[#B3B3B3] truncate max-w-[150px]">{row.platform}</td>
                <td className="py-2 px-4 text-xs font-semibold">
                  <span className={`px-2 py-1 rounded-full ${row.skipped ? 'bg-red-500/10 text-red-500' : 'bg-green-500/10 text-green-500'}`}>
                    {row.skipped ? 'Skipped' : 'Completed'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="p-4 border-t border-[#282828] flex items-center justify-between text-sm text-[#B3B3B3] bg-[#181818]">
        <div>Page {page} sur {totalPages || 1}</div>
        <div className="flex items-center gap-2">
          <button 
            disabled={page === 1} 
            onClick={() => setPage(page - 1)}
            className="p-2 rounded hover:bg-[#282828] hover:text-white disabled:opacity-50 disabled:hover:bg-transparent"
          >
            <ChevronLeft size={20} />
          </button>
          <button 
            disabled={page >= totalPages} 
            onClick={() => setPage(page + 1)}
            className="p-2 rounded hover:bg-[#282828] hover:text-white disabled:opacity-50 disabled:hover:bg-transparent"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
    </div>
  );
}
