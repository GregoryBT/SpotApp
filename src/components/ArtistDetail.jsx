import { useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { msToHoursMinutes, formatMsToCompact } from '../utils/dataUtils';
import { format, startOfMonth } from 'date-fns';
import { ArrowLeft } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';

export default function ArtistDetail() {
  const { name } = useParams();
  const decodedName = decodeURIComponent(name);
  const navigate = useNavigate();
  const { filteredData } = useData();

  const artistData = useMemo(() => {
    // 1. Compute global rank efficiently
    const allArtistsStats = {};
    filteredData.forEach(item => {
      const art = item.master_metadata_album_artist_name || 'Inconnu';
      allArtistsStats[art] = (allArtistsStats[art] || 0) + item.ms_played;
    });
    
    // Convert to sorted array to determine rank
    const sortedRanks = Object.entries(allArtistsStats).sort((a, b) => b[1] - a[1]);
    const rank = sortedRanks.findIndex(r => r[0] === decodedName) + 1;

    const data = filteredData.filter(i => i.master_metadata_album_artist_name === decodedName);
    
    if (!data.length) return null;

    let totalMs = 0;
    let skips = 0;
    
    const trackStats = {};
    const albumStats = {};
    const monthlyMap = {};

    data.forEach(item => {
      totalMs += item.ms_played;
      if (item.skipped) skips += 1;

      // Track stats
      const track = item.master_metadata_track_name || 'Inconnu';
      if (!trackStats[track]) trackStats[track] = { name: track, totalMs: 0, plays: 0, skips: 0 };
      trackStats[track].totalMs += item.ms_played;
      trackStats[track].plays += 1;
      if (item.skipped) trackStats[track].skips += 1;

      // Album stats
      const album = item.master_metadata_album_album_name || 'Inconnu';
      albumStats[album] = (albumStats[album] || 0) + item.ms_played;

      // Monthly mapping
      const monthKey = startOfMonth(item.parsed_date).toISOString();
      if (!monthlyMap[monthKey]) monthlyMap[monthKey] = 0;
      monthlyMap[monthKey] += item.ms_played;
    });

    const topTracks = Object.values(trackStats)
      .map(t => ({ ...t, skipPercent: (t.skips / t.plays) * 100 }))
      .sort((a, b) => b.totalMs - a.totalMs);

    const topAlbums = Object.entries(albumStats)
      .sort((a, b) => b[1] - a[1])
      .map(([name, ms]) => ({ name, ms }))
      .slice(0, 10);

    const monthlyCurve = Object.entries(monthlyMap)
      .sort((a, b) => new Date(a[0]) - new Date(b[0]))
      .map(([dateIso, ms]) => ({
        date: format(new Date(dateIso), 'MMM yyyy'),
        timeMs: ms
      }));

    return {
      rank,
      totalMs,
      plays: data.length,
      skipPercent: (skips / data.length) * 100,
      topTracks,
      topAlbums,
      monthlyCurve
    };
  }, [filteredData, decodedName]);

  if (!artistData) {
    return <div className="text-[#B3B3B3]">Artiste non trouvé pour ces filtres.</div>;
  }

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
      <button 
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-[#B3B3B3] hover:text-white transition-colors"
      >
        <ArrowLeft size={20} /> Retour
      </button>

      {/* Header */}
      <div className="relative flex items-end gap-6 overflow-hidden rounded-xl border border-[#282828] bg-[#181818] p-4 sm:p-6 lg:p-8">
        <div className="absolute top-0 right-0 w-64 h-64 bg-[#1DB954] rounded-full blur-[120px] opacity-10 -mr-10 -mt-20 pointer-events-none"></div>
        <div className="relative z-10">
          <h1 className="mb-6 flex items-start gap-3 break-words text-2xl font-black tracking-tighter sm:text-4xl lg:text-5xl">
            <span className="text-[#1DB954]">#{artistData.rank}</span>
            {decodedName}
          </h1>
          <div className="grid grid-cols-2 gap-x-5 gap-y-6 sm:flex sm:flex-wrap sm:gap-8">
            <div>
              <p className="text-[#B3B3B3] text-sm font-medium">Temps Total</p>
              <p className="text-2xl font-bold text-[#1DB954]">{msToHoursMinutes(artistData.totalMs)}</p>
            </div>
            <div>
              <p className="text-[#B3B3B3] text-sm font-medium">Écoutes</p>
              <p className="text-2xl font-bold">{artistData.plays.toLocaleString()}</p>
            </div>
            <div>
              <p className="text-[#B3B3B3] text-sm font-medium">Taux de Skip</p>
              <p className="text-2xl font-bold">{artistData.skipPercent.toFixed(1)}%</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Curve */}
        <div className="bg-[#181818] rounded-xl p-6 border border-[#282828]">
          <h3 className="text-lg font-bold mb-4">Évolution ({decodedName})</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={artistData.monthlyCurve}>
                <defs>
                  <linearGradient id="colorMsArtist" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1DB954" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#1DB954" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#B3B3B3', fontSize: 12 }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tickFormatter={formatMsToCompact} tick={{ fill: '#B3B3B3', fontSize: 12 }} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="timeMs" stroke="#1DB954" strokeWidth={3} fillOpacity={1} fill="url(#colorMsArtist)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Albums Chart */}
        <div className="bg-[#181818] rounded-xl p-6 border border-[#282828]">
          <h3 className="text-lg font-bold mb-4">Top Albums</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart layout="vertical" data={artistData.topAlbums} margin={{ top: 0, right: 0, left: 40, bottom: 0 }}>
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fill: '#B3B3B3', fontSize: 12 }} width={140} tickFormatter={(n) => typeof n === 'string' && n.length > 20 ? n.slice(0, 20) + '...' : n} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: '#282828' }} />
                <Bar dataKey="ms" fill="#1DB954" radius={[0, 4, 4, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Top Tracks specific to Artist */}
      <div className="bg-[#181818] rounded-xl border border-[#282828] overflow-hidden">
        <div className="p-6 border-b border-[#282828]">
          <h3 className="text-xl font-bold">Titres de {decodedName}</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#121212]">
                <th className="text-left py-3 px-4 text-[#B3B3B3] font-semibold">Titre</th>
                <th className="text-left py-3 px-4 text-[#B3B3B3] font-semibold">Temps total</th>
                <th className="text-left py-3 px-4 text-[#B3B3B3] font-semibold">Nb lectures</th>
                <th className="text-left py-3 px-4 text-[#B3B3B3] font-semibold">% Skip</th>
              </tr>
            </thead>
            <tbody>
              {artistData.topTracks.slice(0, 50).map((track, idx) => (
                <tr key={track.name} className="border-b border-[#282828]/50 hover:bg-[#282828] transition-colors">
                  <td className="py-3 px-4 font-bold text-white flex items-center gap-3">
                    <span className="text-[#B3B3B3] w-6">{idx + 1}</span>
                    {track.name}
                  </td>
                  <td className="py-3 px-4 text-[#1DB954]">{msToHoursMinutes(track.totalMs)}</td>
                  <td className="py-3 px-4">{track.plays.toLocaleString()}</td>
                  <td className="py-3 px-4">{track.skipPercent.toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
