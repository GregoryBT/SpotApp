import { useMemo } from 'react';
import { useData } from '../context/DataContext';
import { msToHoursMinutes, formatMsToCompact } from '../utils/dataUtils';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { startOfMonth, format, getDay, getHours } from 'date-fns';

export default function Habits() {
  const { filteredData } = useData();

  const habits = useMemo(() => {
    if (!filteredData.length) return null;

    const heatmap = Array.from({ length: 7 }, () => Array(24).fill(0));
    const hourly = Array(24).fill(0);
    const daily = Array(7).fill(0);
    const platformMap = {};
    const monthlyMap = {};

    filteredData.forEach(item => {
      const day = getDay(item.parsed_date); 
      const adjDay = day === 0 ? 6 : day - 1; 
      const hr = getHours(item.parsed_date);
      
      heatmap[adjDay][hr] += 1;
      hourly[hr] += 1;
      daily[adjDay] += 1;

      platformMap[item.platform] = (platformMap[item.platform] || 0) + 1;

      const monthKey = startOfMonth(item.parsed_date).toISOString();
      if (!monthlyMap[monthKey]) monthlyMap[monthKey] = 0;
      monthlyMap[monthKey] += item.ms_played;
    });

    const hourlyData = hourly.map((c, i) => ({ hour: `${i}h`, count: c }));
    const days = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
    const dailyData = daily.map((c, i) => ({ day: days[i], count: c }));
    const platformData = Object.entries(platformMap).map(([name, count]) => ({ name: name || 'Inconnu', count })).sort((a,b) => b.count - a.count);
    
    const monthlyData = Object.entries(monthlyMap)
      .sort((a, b) => new Date(a[0]) - new Date(b[0]))
      .map(([dateIso, ms]) => ({
        date: format(new Date(dateIso), 'MMM yyyy'),
        timeMs: ms
      }));

    const peakHour = hourly.indexOf(Math.max(...hourly));
    const peakDay = days[daily.indexOf(Math.max(...daily))];
    const topPlatform = platformData[0]?.name || 'N/A';

    return { heatmap, hourlyData, dailyData, platformData, monthlyData, peakHour, peakDay, topPlatform };
  }, [filteredData]);

  if (!habits) return <div className="text-[#B3B3B3]">Aucune donnée pour ces filtres.</div>;

  const CustomTooltipHits = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-[#282828] text-white p-3 rounded-md shadow-lg border border-[#3E3E3E] text-sm">
          <p className="font-semibold mb-1">{label}</p>
          <p className="text-[#1DB954]">{payload[0].value.toLocaleString()} écoutes</p>
        </div>
      );
    }
    return null;
  };

  const days = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold mb-4">Analyse des Habitudes</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-xl border border-[#282828] bg-[#181818] p-4 text-center sm:p-6">
          <h3 className="text-[#B3B3B3] text-sm font-medium mb-2">Heure de Pointe</h3>
          <div className="text-3xl font-bold text-white">{habits.peakHour}h00</div>
        </div>
        <div className="rounded-xl border border-[#282828] bg-[#181818] p-4 text-center sm:p-6">
          <h3 className="text-[#B3B3B3] text-sm font-medium mb-2">Jour le Plus Actif</h3>
          <div className="text-3xl font-bold text-white">{habits.peakDay}</div>
        </div>
        <div className="rounded-xl border border-[#282828] bg-[#181818] p-4 text-center sm:p-6">
          <h3 className="text-[#B3B3B3] text-sm font-medium mb-2">Plateforme Dominante</h3>
          <div className="text-3xl font-bold text-white truncate px-2">{habits.topPlatform}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#181818] rounded-xl p-6 border border-[#282828]">
          <h3 className="text-lg font-bold mb-4">Répartition par Heure</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={habits.hourlyData}>
                <XAxis dataKey="hour" axisLine={false} tickLine={false} tick={{ fill: '#B3B3B3', fontSize: 12 }} />
                <Tooltip content={<CustomTooltipHits />} cursor={{ fill: '#282828' }} />
                <Bar dataKey="count" fill="#1DB954" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#181818] rounded-xl p-6 border border-[#282828]">
          <h3 className="text-lg font-bold mb-4">Répartition par Jour</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={habits.dailyData}>
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#B3B3B3', fontSize: 12 }} />
                <Tooltip content={<CustomTooltipHits />} cursor={{ fill: '#282828' }} />
                <Bar dataKey="count" fill="#1DB954" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#181818] rounded-xl p-6 border border-[#282828]">
          <h3 className="text-lg font-bold mb-4">Répartition par Plateforme</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart layout="vertical" data={habits.platformData} margin={{ left: 20 }}>
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fill: '#B3B3B3', fontSize: 12 }} width={140} tickFormatter={(n) => typeof n === 'string' && n.length > 20 ? n.slice(0, 20) + '...' : n} />
                <Tooltip content={<CustomTooltipHits />} cursor={{ fill: '#282828' }} />
                <Bar dataKey="count" fill="#1DB954" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      
      <div className="bg-[#181818] rounded-xl p-6 border border-[#282828]">
        <h3 className="text-lg font-bold mb-4">Heatmap (Habitudes)</h3>
        <div className="overflow-x-auto pb-4">
          <div className="min-w-[800px]">
            <div className="flex mb-2">
              <div className="w-12"></div>
              {Array.from({length: 24}).map((_, i) => (
                <div key={i} className="flex-1 text-center text-xs text-[#B3B3B3]">{i}h</div>
              ))}
            </div>
            {habits.heatmap.map((hoursConfig, dayIndex) => {
              const maxPlays = Math.max(...habits.heatmap.flat(), 1);
              return (
                <div key={dayIndex} className="flex items-center mb-1 gap-1">
                  <div className="w-12 text-xs text-[#B3B3B3] text-right pr-3 font-medium">{days[dayIndex]}</div>
                  {hoursConfig.map((count, hrIndex) => {
                    const intensity = count / maxPlays;
                    const bgOpacity = count === 0 ? 0.05 : 0.2 + (intensity * 0.8);
                    return (
                      <div 
                        key={hrIndex} 
                        className="flex-1 h-8 rounded-sm shrink-0 transition-opacity hover:opacity-80 pb-6"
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
