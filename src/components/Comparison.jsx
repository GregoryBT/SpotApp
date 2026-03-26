import { useState, useMemo } from 'react';
import { useData } from '../context/DataContext';
import { msToHoursMinutes } from '../utils/dataUtils';
import { ArrowUp, ArrowDown, Minus } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';

export default function Comparison() {
  const { rawData } = useData();

  const [periodA, setPeriodA] = useState('2023');
  const [periodB, setPeriodB] = useState('2024');

  const comparisonData = useMemo(() => {
    if (!rawData.length) return null;

    const computeStats = (yearStr) => {
      const data = rawData.filter(d => d.parsed_date.getFullYear().toString() === yearStr);
      let totalMs = 0;
      let skips = 0;
      const artists = {};
      const tracks = {};

      data.forEach(item => {
        totalMs += item.ms_played;
        if (item.skipped) skips += 1;
        
        const artist = item.master_metadata_album_artist_name || 'Inconnu';
        artists[artist] = (artists[artist] || 0) + item.ms_played;

        const track = `${item.master_metadata_track_name || 'Inconnu'} (${artist})`;
        tracks[track] = (tracks[track] || 0) + item.ms_played;
      });

      return {
        totalMs,
        plays: data.length,
        skipPercent: data.length > 0 ? (skips / data.length) * 100 : 0,
        artistMap: artists,
        trackMap: tracks
      };
    };

    const statsA = computeStats(periodA);
    const statsB = computeStats(periodB);

    return { statsA, statsB };
  }, [rawData, periodA, periodB]);

  if (!comparisonData) return <div className="text-[#B3B3B3]">Aucune donnée disponible.</div>;

  const { statsA, statsB } = comparisonData;

  const StatDiff = ({ valA, valB, label, unit = '', invert = false }) => {
    const diff = valB - valA;
    const isPositive = diff > 0;
    const isZero = diff === 0;
    
    // Invert meaning: for skips, lower is better (green), higher is worse (red).
    const goodColor = 'text-[#1DB954]';
    const badColor = 'text-red-500';
    
    let colorClass = 'text-[#B3B3B3]';
    if (!isZero) {
      if (invert) colorClass = isPositive ? badColor : goodColor;
      else colorClass = isPositive ? goodColor : badColor;
    }

    const valAStr = typeof valA === 'number' ? valA.toLocaleString() : valA;
    const valBStr = typeof valB === 'number' ? valB.toLocaleString() : valB;

    return (
      <div className="bg-[#181818] rounded-xl p-6 border border-[#282828] relative">
        <h3 className="text-[#B3B3B3] text-sm font-medium mb-4 text-center">{label}</h3>
        <div className="flex justify-between items-center text-center relative z-10 space-x-4">
          <div className="flex-1">
            <p className="text-xl font-bold">{valAStr}{unit}</p>
          </div>
          <div className={`flex flex-col items-center justify-center flex-1 ${colorClass}`}>
            {isZero ? <Minus size={16} /> : (isPositive ? <ArrowUp size={20} /> : <ArrowDown size={20} />)}
            <span className="text-xs font-bold mt-1">
              {diff > 0 ? '+' : ''}{typeof diff === 'number' ? diff.toLocaleString() : diff}{unit}
            </span>
          </div>
          <div className="flex-1">
            <p className="text-xl font-bold">{valBStr}{unit}</p>
          </div>
        </div>
      </div>
    );
  };

  // Helper arrays for year selection
  const years = Array.from(new Set(rawData.map(d => d.parsed_date.getFullYear().toString()))).sort();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Comparaison de Périodes</h2>
      </div>

      <div className="flex items-center gap-12 justify-center mb-8">
        <div className="flex items-center gap-3">
          <span className="text-[#B3B3B3] font-semibold">Période A :</span>
          <select 
            className="bg-[#282828] text-white rounded p-2 outline-none focus:ring-1 ring-[#1DB954] font-bold text-lg"
            value={periodA}
            onChange={(e) => setPeriodA(e.target.value)}
          >
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <div className="text-[#1DB954] font-black text-2xl">VS</div>
        <div className="flex items-center gap-3">
          <span className="text-[#B3B3B3] font-semibold">Période B :</span>
          <select 
            className="bg-[#282828] text-white rounded p-2 outline-none focus:ring-1 ring-[#1DB954] font-bold text-lg"
            value={periodB}
            onChange={(e) => setPeriodB(e.target.value)}
          >
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatDiff 
          label="Temps Écouté (heures)" 
          valA={Math.round(statsA.totalMs / 3600000)} 
          valB={Math.round(statsB.totalMs / 3600000)} 
        />
        <StatDiff 
          label="Nombre d'écoutes" 
          valA={statsA.plays} 
          valB={statsB.plays} 
        />
        <StatDiff 
          label="Taux de Skip" 
          valA={Math.round(statsA.skipPercent)} 
          valB={Math.round(statsB.skipPercent)} 
          unit="%" 
          invert={true} 
        />
      </div>

      <div className="bg-[#181818] p-6 rounded-xl border border-[#282828] mt-6 text-center text-[#B3B3B3] text-sm">
        <p>Les graphiques comparatifs avancés (Artistes/Titres) seront affichés ici...</p>
      </div>

    </div>
  );
}
