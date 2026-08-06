import { useData } from '../context/DataContext';

export default function GlobalFilters({ hideYear = false }) {
  const { filters, setFilters, filterOptions } = useData();

  return (
    <div className="mb-6 grid grid-cols-1 gap-4 rounded-xl border border-[#282828] bg-[#181818] p-4 text-sm text-[#B3B3B3] shadow-md sm:grid-cols-2 sm:p-5 xl:flex xl:flex-wrap xl:items-center xl:gap-8">
      {!hideYear && <div className="flex items-center justify-between gap-3 sm:justify-start">
        <label className="font-semibold text-white">Année :</label>
        <select 
          className="min-w-0 flex-1 cursor-pointer rounded-md bg-[#282828] px-3 py-2 text-white outline-none focus:ring-1 focus:ring-[#1DB954] sm:flex-none"
          value={filters.year}
          onChange={(e) => setFilters({ ...filters, year: e.target.value })}
        >
          {filterOptions.years.map(y => <option key={y} value={y}>{y === 'All' ? 'Toutes' : y}</option>)}
        </select>
      </div>}

      <div className="flex items-center justify-between gap-3 sm:justify-start">
        <label className="font-semibold text-white">Platforme :</label>
        <select 
          className="min-w-0 flex-1 cursor-pointer rounded-md bg-[#282828] px-3 py-2 text-white outline-none focus:ring-1 focus:ring-[#1DB954] sm:max-w-56 sm:flex-none"
          value={filters.platform}
          onChange={(e) => setFilters({ ...filters, platform: e.target.value })}
        >
          {filterOptions.platforms.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>
      
      <div className="flex items-center justify-between gap-3 sm:justify-start">
        <label className="font-semibold text-white">Pays :</label>
        <select 
          className="min-w-0 flex-1 cursor-pointer rounded-md bg-[#282828] px-3 py-2 text-white outline-none focus:ring-1 focus:ring-[#1DB954] sm:flex-none"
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
