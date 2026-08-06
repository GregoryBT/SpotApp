import { useMemo } from 'react';
import { useData } from '../context/DataContext';
import { msToHoursMinutes, formatMsToCompact } from '../utils/dataUtils';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { startOfMonth, format, getDay, getHours } from 'date-fns';

const StatCard = ({ title, value, subtitle }) => (
  <div className="rounded-xl border border-[#282828] bg-[#181818] p-4 transition-colors hover:border-[#1DB954] sm:p-6">
    <h3 className="text-[#B3B3B3] text-sm font-medium mb-2">{title}</h3>
    <div className="text-3xl font-bold text-white mb-1">{value}</div>
    {subtitle && <div className="text-xs text-[#1DB954]">{subtitle}</div>}
  </div>
);

export default function Dashboard() {
  const { filteredData } = useData();

  const stats = useMemo(() => {
    if (!filteredData.length) return null;

    let totalMs = 0;
    const artists = new Set();
    const tracks = new Set();
    const countries = {};

    const artistPlayTime = {};
    const trackPlayTime = {};
    
    // Monthly stats
    const monthlyMap = {};
    
    // Heatmap stats
    const heatmap = Array.from({ length: 7 }, () => Array(24).fill(0));

    filteredData.forEach(item => {
      totalMs += item.ms_played;
      artists.add(item.master_metadata_album_artist_name);
      tracks.add(item.master_metadata_track_name);
      
      countries[item.conn_country] = (countries[item.conn_country] || 0) + 1;

      // Artist grouping
      const artist = item.master_metadata_album_artist_name;
      artistPlayTime[artist] = (artistPlayTime[artist] || 0) + item.ms_played;

      // Track grouping
      const track = `${item.master_metadata_track_name} - ${artist}`;
      trackPlayTime[track] = (trackPlayTime[track] || 0) + item.ms_played;

      // Monthly grouping
      const monthKey = startOfMonth(item.parsed_date).toISOString();
      if (!monthlyMap[monthKey]) monthlyMap[monthKey] = 0;
      monthlyMap[monthKey] += item.ms_played;

      // Heatmap grouping
      const day = getDay(item.parsed_date); // 0 (Sun) - 6 (Sat)
      // Adjust so Monday is 0, Sunday is 6
      const adjDay = day === 0 ? 6 : day - 1; 
      const hour = getHours(item.parsed_date);
      heatmap[adjDay][hour] += 1;
    });

    const mainCountry = Object.keys(countries).reduce((a, b) => countries[a] > countries[b] ? a : b, '');

    const topArtists = Object.entries(artistPlayTime)
      .sort((a, b) => b[1] - a[1]).slice(0, 5)
      .map(([name, ms]) => ({ name, ms }));

    const topTracks = Object.entries(trackPlayTime)
      .sort((a, b) => b[1] - a[1]).slice(0, 5)
      .map(([name, ms]) => ({ name, ms }));

    const monthlyData = Object.entries(monthlyMap)
      .sort((a, b) => new Date(a[0]) - new Date(b[0]))
      .map(([dateIso, ms]) => ({
        date: format(new Date(dateIso), 'MMM yyyy'),
        timeMs: ms
      }));

    return {
      totalMs,
      totalPlays: filteredData.length,
      uniqueArtists: artists.size,
      uniqueTracks: tracks.size,
      mainCountry,
      topArtists,
      topTracks,
      monthlyData,
      heatmap
    };
  }, [filteredData]);

  if (!stats) {
    return <div className="text-[#B3B3B3]">Aucune donnée disponible pour ces filtres.</div>;
  }

  const days = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

  // Custom Tooltip for charts
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-[#282828] text-white p-3 rounded-md shadow-lg border border-[#3E3E3E] text-sm">
          <p className="font-semibold mb-1">{label}</p>
          <p className="text-[#1DB954]">{msToHoursMinutes(payload[0].value)}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold mb-4">Aperçu Général</h2>
      
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard title="Temps Total" value={msToHoursMinutes(stats.totalMs)} />
        <StatCard title="Écoutes" value={stats.totalPlays.toLocaleString()} />
        <StatCard title="Artistes Différents" value={stats.uniqueArtists.toLocaleString()} />
        <StatCard title="Titres Différents" value={stats.uniqueTracks.toLocaleString()} />
        <StatCard title="Pays Principal" value={stats.mainCountry || 'N/A'} subtitle="Basé sur les IP" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Artists Chart */}
        <div className="rounded-xl border border-[#282828] bg-[#181818] p-4 sm:p-6">
          <h3 className="text-lg font-bold mb-4">Top 5 Artistes</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart layout="vertical" data={stats.topArtists} margin={{ top: 0, right: 0, left: 40, bottom: 0 }}>
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fill: '#B3B3B3', fontSize: 12 }} width={140} tickFormatter={(n) => typeof n === 'string' && n.length > 20 ? n.slice(0, 20) + '...' : n} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: '#282828' }} />
                <Bar dataKey="ms" fill="#1DB954" radius={[0, 4, 4, 0]} barSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Tracks Chart */}
        <div className="rounded-xl border border-[#282828] bg-[#181818] p-4 sm:p-6">
          <h3 className="text-lg font-bold mb-4">Top 5 Titres</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart layout="vertical" data={stats.topTracks} margin={{ top: 0, right: 0, left: 40, bottom: 0 }}>
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fill: '#B3B3B3', fontSize: 12 }} width={160} tickFormatter={(n) => typeof n === 'string' && n.length > 22 ? n.slice(0, 22) + '...' : n} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: '#282828' }} />
                <Bar dataKey="ms" fill="#1DB954" radius={[0, 4, 4, 0]} barSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Monthly Curve */}
      <div className="rounded-xl border border-[#282828] bg-[#181818] p-4 sm:p-6">
        <h3 className="text-lg font-bold mb-4">Évolution Mensuelle</h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={stats.monthlyData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorMs" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#1DB954" stopOpacity={0.4}/>
                  <stop offset="95%" stopColor="#1DB954" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#B3B3B3', fontSize: 12 }} dy={10} />
              <YAxis axisLine={false} tickLine={false} tickFormatter={formatMsToCompact} tick={{ fill: '#B3B3B3', fontSize: 12 }} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="timeMs" stroke="#1DB954" strokeWidth={3} fillOpacity={1} fill="url(#colorMs)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Heatmap */}
      <div className="rounded-xl border border-[#282828] bg-[#181818] p-4 sm:p-6">
        <h3 className="text-lg font-bold mb-4">Activité par Jour et Heure</h3>
        {/* Placeholder for actual heatmap visual */}
        <div className="overflow-x-auto pb-4">
          <div className="min-w-[800px]">
            <div className="flex mb-2">
              <div className="w-12"></div>
              {Array.from({length: 24}).map((_, i) => (
                <div key={i} className="flex-1 text-center text-xs text-[#B3B3B3]">{i}h</div>
              ))}
            </div>
            {stats.heatmap.map((hoursConfig, dayIndex) => {
              const maxPlays = Math.max(...stats.heatmap.flat(), 1);
              return (
                <div key={dayIndex} className="flex items-center mb-1 gap-1">
                  <div className="w-12 text-xs text-[#B3B3B3] text-right pr-3 font-medium">{days[dayIndex]}</div>
                  {hoursConfig.map((count, hrIndex) => {
                    const intensity = count / maxPlays;
                    // Compute color opacity or lightness based on intensity
                    const bgOpacity = count === 0 ? 0.05 : 0.2 + (intensity * 0.8);
                    return (
                      <div 
                        key={hrIndex} 
                        className="flex-1 h-8 rounded-sm shrink-0 transition-opacity hover:opacity-80 cursor-pointer"
                        style={{ backgroundColor: count === 0 ? '#282828' : `rgba(29, 185, 84, ${bgOpacity})` }}
                        title={`${days[dayIndex]} ${hrIndex}h: ${count} écoutes`}
                      />
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
