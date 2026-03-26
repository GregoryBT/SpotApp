import { useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { msToHoursMinutes, formatMsToCompact } from '../utils/dataUtils';
import { format, startOfMonth } from 'date-fns';
import { ArrowLeft } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';

export default function TrackDetail() {
  const { artist, name } = useParams();
  const decodedArtist = decodeURIComponent(artist);
  const decodedName = decodeURIComponent(name);
  const navigate = useNavigate();
  const { filteredData } = useData();

  const trackData = useMemo(() => {
    // 1. Compute global rank
    const allTracksStats = {};
    filteredData.forEach(item => {
      const art = item.master_metadata_album_artist_name || 'Inconnu';
      const trk = item.master_metadata_track_name || 'Inconnu';
      const tId = `${trk} - ${art}`;
      allTracksStats[tId] = (allTracksStats[tId] || 0) + item.ms_played;
    });
    
    const sortedRanks = Object.entries(allTracksStats).sort((a, b) => b[1] - a[1]);
    const targetTid = `${decodedName} - ${decodedArtist}`;
    const rank = sortedRanks.findIndex(r => r[0] === targetTid) + 1;

    const data = filteredData.filter(i => 
      (i.master_metadata_album_artist_name || 'Inconnu') === decodedArtist && 
      (i.master_metadata_track_name || 'Inconnu') === decodedName
    );
    
    if (!data.length) return null;

    let totalMs = 0;
    let skips = 0;
    
    const monthlyMap = {};
    const platformMap = {};
    let firstPlay = data[0].parsed_date;
    let lastPlay = data[0].parsed_date;

    data.forEach(item => {
      totalMs += item.ms_played;
      if (item.skipped) skips += 1;

      if (item.parsed_date < firstPlay) firstPlay = item.parsed_date;
      if (item.parsed_date > lastPlay) lastPlay = item.parsed_date;

      // Platform stats
      const platform = item.platform || 'Inconnu';
      platformMap[platform] = (platformMap[platform] || 0) + 1;

      // Monthly mapping
      const monthKey = startOfMonth(item.parsed_date).toISOString();
      if (!monthlyMap[monthKey]) monthlyMap[monthKey] = 0;
      monthlyMap[monthKey] += item.ms_played;
    });

    const topPlatforms = Object.entries(platformMap)
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({ name, count }));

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
      album: data[data.length - 1].master_metadata_album_album_name || 'Inconnu', // best guess
      firstPlay,
      lastPlay,
      topPlatforms,
      monthlyCurve
    };
  }, [filteredData, decodedArtist, decodedName]);

  if (!trackData) {
    return <div className="text-[#B3B3B3]">Titre non trouvé pour ces filtres.</div>;
  }

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-[#282828] text-white p-3 rounded-md shadow-lg border border-[#3E3E3E] text-sm">
          <p className="font-semibold mb-1">{label}</p>
          <p className="text-[#1DB954]">
            {payload[0].dataKey === 'count' 
              ? `${payload[0].value.toLocaleString()} écoutes` 
              : msToHoursMinutes(payload[0].value)
            }
          </p>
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
      <div className="bg-[#181818] rounded-xl p-8 border border-[#282828] flex items-end gap-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-[#1DB954] rounded-full blur-[120px] opacity-10 -mr-10 -mt-20 pointer-events-none"></div>
        <div className="relative z-10 w-full">
          <h1 className="text-4xl font-black mb-1 tracking-tighter max-w-3xl truncate flex items-center gap-3" title={decodedName}>
            <span className="text-[#1DB954] shrink-0">#{trackData.rank}</span>
            <span className="truncate">{decodedName}</span>
          </h1>
          <h2 className="text-xl text-[#B3B3B3] font-medium mb-6">{decodedArtist} • {trackData.album}</h2>
          
          <div className="flex flex-wrap gap-8">
            <div>
              <p className="text-[#B3B3B3] text-sm font-medium">Temps Total</p>
              <p className="text-2xl font-bold text-[#1DB954]">{msToHoursMinutes(trackData.totalMs)}</p>
            </div>
            <div>
              <p className="text-[#B3B3B3] text-sm font-medium">Écoutes</p>
              <p className="text-2xl font-bold">{trackData.plays.toLocaleString()}</p>
            </div>
            <div>
              <p className="text-[#B3B3B3] text-sm font-medium">Taux de Skip</p>
              <p className="text-2xl font-bold">{trackData.skipPercent.toFixed(1)}%</p>
            </div>
            <div>
              <p className="text-[#B3B3B3] text-sm font-medium">Première écoute</p>
              <p className="text-xl font-bold">{format(trackData.firstPlay, 'dd MMM yyyy')}</p>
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
              <AreaChart data={trackData.monthlyCurve}>
                <defs>
                  <linearGradient id="colorMsTrack" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1DB954" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#1DB954" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#B3B3B3', fontSize: 12 }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tickFormatter={formatMsToCompact} tick={{ fill: '#B3B3B3', fontSize: 12 }} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="timeMs" stroke="#1DB954" strokeWidth={3} fillOpacity={1} fill="url(#colorMsTrack)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Platforms Chart */}
        <div className="bg-[#181818] rounded-xl p-6 border border-[#282828]">
          <h3 className="text-lg font-bold mb-4">Écoutes par Plateforme</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart layout="vertical" data={trackData.topPlatforms} margin={{ top: 0, right: 0, left: 40, bottom: 0 }}>
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fill: '#B3B3B3', fontSize: 12 }} width={140} tickFormatter={(n) => typeof n === 'string' && n.length > 20 ? n.slice(0, 20) + '...' : n} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: '#282828' }} />
                <Bar dataKey="count" fill="#1DB954" radius={[0, 4, 4, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
