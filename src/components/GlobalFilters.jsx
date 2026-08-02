import { useData } from '../context/DataContext';

export default function GlobalFilters({ hideYear = false }) {
  const { filters, setFilters, filterOptions } = useData();

  return (
    <div className="bg-[#181818] rounded-xl p-5 mb-6 flex flex-wrap items-center gap-8 text-sm text-[#B3B3B3] shadow-md border border-[#282828]">
      {!hideYear && <div className="flex items-center gap-3">
        <label className="font-semibold text-white">Année :</label>
        <select 
          className="bg-[#282828] text-white rounded-md px-3 py-1.5 outline-none focus:ring-1 focus:ring-[#1DB954] cursor-pointer"
          value={filters.year}
          onChange={(e) => setFilters({ ...filters, year: e.target.value })}
        >
          {filterOptions.years.map(y => <option key={y} value={y}>{y === 'All' ? 'Toutes' : y}</option>)}
        </select>
      </div>}

      <div className="flex items-center gap-3">
        <label className="font-semibold text-white">Platforme :</label>
        <select 
          className="bg-[#282828] text-white rounded-md px-3 py-1.5 outline-none focus:ring-1 focus:ring-[#1DB954] cursor-pointer"
          value={filters.platform}
          onChange={(e) => setFilters({ ...filters, platform: e.target.value })}
        >
          {filterOptions.platforms.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>
      
      <div className="flex items-center gap-3">
        <label className="font-semibold text-white">Pays :</label>
        <select 
          className="bg-[#282828] text-white rounded-md px-3 py-1.5 outline-none focus:ring-1 focus:ring-[#1DB954] cursor-pointer"
          value={filters.country}
          onChange={(e) => setFilters({ ...filters, country: e.target.value })}
        >
          {filterOptions.countries.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>

      <div className="flex items-center gap-3">
        <label className="flex items-center gap-3 cursor-pointer text-white font-semibold group">
          <input 
            type="checkbox" 
            className="accent-[#1DB954] w-4 h-4 cursor-pointer"
            checked={filters.hideShortPlays}
            onChange={(e) => setFilters({ ...filters, hideShortPlays: e.target.checked })}
          />
          <span className="group-hover:text-[#1DB954] transition-colors">Masquer &lt; 30s</span>
        </label>
      </div>
    </div>
  );
}
