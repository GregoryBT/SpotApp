import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChevronRight, Headphones, Layers3, Music2, Play } from 'lucide-react';
import clsx from 'clsx';
import { useData } from '../context/DataContext';
import { msToHoursMinutes } from '../utils/dataUtils';

const CATEGORIES = [
  {
    id: 'huge',
    label: 'Énormément écouté',
    shortLabel: 'Énormément',
    description: '100 écoutes ou plus',
    color: '#E056FD',
    softColor: 'bg-[#E056FD]/10',
    borderColor: 'border-[#E056FD]/35',
  },
  {
    id: 'high',
    label: 'Beaucoup écouté',
    shortLabel: 'Beaucoup',
    description: '21 à 99 écoutes',
    color: '#1DB954',
    softColor: 'bg-[#1DB954]/10',
    borderColor: 'border-[#1DB954]/35',
  },
  {
    id: 'medium',
    label: 'Moyennement écouté',
    shortLabel: 'Moyennement',
    description: '4 à 20 écoutes',
    color: '#F5A623',
    softColor: 'bg-[#F5A623]/10',
    borderColor: 'border-[#F5A623]/35',
  },
  {
    id: 'low',
    label: 'Peu écouté',
    shortLabel: 'Peu',
    description: '1 à 3 écoutes',
    color: '#6C8CFF',
    softColor: 'bg-[#6C8CFF]/10',
    borderColor: 'border-[#6C8CFF]/35',
  },
];

const getCategoryId = (plays) => {
  if (plays >= 100) return 'huge';
  if (plays >= 21) return 'high';
  if (plays >= 4) return 'medium';
  return 'low';
};

const formatPercent = (value) =>
  new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(value);

function ComparisonTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;

  const item = payload[0].payload;
  return (
    <div className="rounded-lg border border-[#3E3E3E] bg-[#121212] p-3 text-sm shadow-xl">
      <p className="font-bold text-white">{item.name}</p>
      <p className="mt-1 text-[#B3B3B3]">
        {item.tracks.toLocaleString('fr-FR')} titres · {item.plays.toLocaleString('fr-FR')} écoutes
      </p>
    </div>
  );
}

function EvolutionTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;

  return (
    <div className="min-w-52 rounded-lg border border-[#3E3E3E] bg-[#121212] p-3 text-sm shadow-xl">
      <p className="mb-2 font-bold text-white">{label}</p>
      <div className="space-y-1.5">
        {payload.map((entry) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-5">
            <span className="flex items-center gap-2 text-[#B3B3B3]">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
              {entry.name}
            </span>
            <span className="font-semibold text-white">
              {entry.value.toLocaleString('fr-FR')} écoutes
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ListeningComparison() {
  const { filteredData, filters } = useData();
  const navigate = useNavigate();
  const [activeCategory, setActiveCategory] = useState('high');

  const comparison = useMemo(() => {
    const tracks = new Map();

    filteredData
      .filter((item) => item.mediaType === 'Music')
      .forEach((item) => {
        const name = item.master_metadata_track_name || 'Inconnu';
        const artist = item.master_metadata_album_artist_name || 'Inconnu';
        const key = `${name}\u0000${artist}`;
        const current = tracks.get(key) || {
          key,
          name,
          artist,
          album: item.master_metadata_album_album_name || 'Inconnu',
          plays: 0,
          totalMs: 0,
        };

        current.plays += 1;
        current.totalMs += item.ms_played || 0;
        tracks.set(key, current);
      });

    const groups = Object.fromEntries(
      CATEGORIES.map((category) => [
        category.id,
        { ...category, tracks: [], plays: 0, totalMs: 0 },
      ]),
    );

    tracks.forEach((track) => {
      const group = groups[getCategoryId(track.plays)];
      group.tracks.push(track);
      group.plays += track.plays;
      group.totalMs += track.totalMs;
    });

    Object.values(groups).forEach((group) => {
      group.tracks.sort((a, b) => b.plays - a.plays || b.totalMs - a.totalMs);
    });

    const totalTracks = tracks.size;
    const totalPlays = Object.values(groups).reduce((sum, group) => sum + group.plays, 0);

    return {
      groups,
      totalTracks,
      totalPlays,
      chartData: CATEGORIES.map((category) => {
        const group = groups[category.id];
        return {
          name: category.shortLabel,
          tracks: group.tracks.length,
          plays: group.plays,
          fill: category.color,
        };
      }),
    };
  }, [filteredData]);

  const lifetimeEvolution = useMemo(() => {
    const now = new Date();
    const eligiblePlays = filteredData.filter((item) => {
      if (item.mediaType !== 'Music') return false;
      if (!(item.parsed_date instanceof Date) || Number.isNaN(item.parsed_date.getTime())) return false;
      if (item.parsed_date > now) return false;
      return true;
    });

    if (!eligiblePlays.length) return [];

    const playsByTrack = new Map();
    eligiblePlays.forEach((item) => {
      const name = item.master_metadata_track_name || 'Inconnu';
      const artist = item.master_metadata_album_artist_name || 'Inconnu';
      const key = `${name}\u0000${artist}`;
      playsByTrack.set(key, (playsByTrack.get(key) || 0) + 1);
    });

    const categoryByTrack = new Map();
    playsByTrack.forEach((plays, key) => categoryByTrack.set(key, getCategoryId(plays)));

    const firstDate = eligiblePlays.reduce(
      (earliest, item) => (item.parsed_date < earliest ? item.parsed_date : earliest),
      eligiblePlays[0].parsed_date,
    );
    const selectedYear = filters.year === 'All' ? null : Number(filters.year);
    const startMonth = selectedYear
      ? new Date(selectedYear, 0, 1)
      : new Date(firstDate.getFullYear(), firstDate.getMonth(), 1);
    const selectedPeriodEnd = selectedYear ? new Date(selectedYear, 11, 1) : now;
    const endDate = selectedPeriodEnd > now ? now : selectedPeriodEnd;
    const endMonth = new Date(endDate.getFullYear(), endDate.getMonth(), 1);
    const monthlyData = new Map();

    for (
      let cursor = new Date(startMonth);
      cursor <= endMonth;
      cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1)
    ) {
      const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`;
      monthlyData.set(key, {
        date: new Intl.DateTimeFormat('fr-FR', {
          month: 'short',
          year: 'numeric',
        }).format(cursor),
        huge: 0,
        high: 0,
        medium: 0,
        low: 0,
      });
    }

    eligiblePlays.forEach((item) => {
      const monthKey = `${item.parsed_date.getFullYear()}-${String(
        item.parsed_date.getMonth() + 1,
      ).padStart(2, '0')}`;
      const name = item.master_metadata_track_name || 'Inconnu';
      const artist = item.master_metadata_album_artist_name || 'Inconnu';
      const trackKey = `${name}\u0000${artist}`;
      const categoryId = categoryByTrack.get(trackKey);
      const month = monthlyData.get(monthKey);
      if (month && categoryId) month[categoryId] += 1;
    });

    return Array.from(monthlyData.values());
  }, [filteredData, filters.year]);

  if (!comparison.totalTracks) {
    return (
      <div className="rounded-xl border border-[#282828] bg-[#181818] p-8 text-center">
        <Music2 className="mx-auto mb-3 text-[#535353]" size={36} />
        <h2 className="text-xl font-bold">Aucun titre à comparer</h2>
        <p className="mt-2 text-sm text-[#B3B3B3]">
          Aucune écoute musicale ne correspond aux filtres sélectionnés.
        </p>
      </div>
    );
  }

  const selectedGroup = comparison.groups[activeCategory];

  return (
    <div className="space-y-6">
      <div>
        <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#1DB954]">
          <Headphones size={17} />
          Intensité d’écoute
        </div>
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Comparaison de vos écoutes</h2>
        <p className="mt-2 max-w-3xl text-[#B3B3B3]">
          Découvrez comment vos titres se répartissent selon le nombre de fois où vous les avez
          écoutés sur la période sélectionnée.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {CATEGORIES.map((category) => {
          const group = comparison.groups[category.id];
          const share =
            comparison.totalTracks > 0 ? (group.tracks.length / comparison.totalTracks) * 100 : 0;

          return (
            <button
              key={category.id}
              type="button"
              onClick={() => setActiveCategory(category.id)}
              className={clsx(
                'rounded-xl border p-5 text-left transition-all hover:-translate-y-0.5',
                category.softColor,
                activeCategory === category.id
                  ? `${category.borderColor} ring-1 ring-white/10`
                  : 'border-[#282828] hover:border-[#535353]',
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-bold" style={{ color: category.color }}>
                    {category.label}
                  </p>
                  <p className="mt-1 text-xs text-[#B3B3B3]">{category.description}</p>
                </div>
                <span
                  className="h-3 w-3 shrink-0 rounded-full"
                  style={{ backgroundColor: category.color }}
                />
              </div>
              <div className="mt-5 flex items-end justify-between">
                <div>
                  <p className="text-3xl font-bold">{group.tracks.length.toLocaleString('fr-FR')}</p>
                  <p className="mt-1 text-xs text-[#B3B3B3]">titres</p>
                </div>
                <p className="text-sm font-semibold text-white">{formatPercent(share)} %</p>
              </div>
              <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-black/30">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${share}%`, backgroundColor: category.color }}
                />
              </div>
            </button>
          );
        })}
      </div>

      <section className="rounded-xl border border-[#282828] bg-[#181818] p-4 sm:p-6">
        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h3 className="text-lg font-bold">
              Évolution des écoutes
              {filters.year !== 'All' ? ` en ${filters.year}` : ' depuis le début'}
            </h3>
            <p className="mt-1 max-w-3xl text-sm text-[#B3B3B3]">
              Nombre d’écoutes par mois sur la période sélectionnée. Les titres sont classés selon
              leur nombre total d’écoutes durant cette même période.
            </p>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs">
            {CATEGORIES.map((category) => (
              <div key={category.id} className="flex items-center gap-2 text-[#B3B3B3]">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: category.color }}
                />
                {category.label}
              </div>
            ))}
          </div>
        </div>

        <div className="h-96">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={lifetimeEvolution}
              margin={{ top: 8, right: 12, left: -8, bottom: 5 }}
            >
              <CartesianGrid stroke="#282828" vertical={false} />
              <XAxis
                dataKey="date"
                axisLine={false}
                tickLine={false}
                minTickGap={45}
                tick={{ fill: '#B3B3B3', fontSize: 12 }}
                dy={10}
              />
              <YAxis
                allowDecimals={false}
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#B3B3B3', fontSize: 12 }}
              />
              <Tooltip content={<EvolutionTooltip />} />
              {CATEGORIES.map((category) => (
                <Line
                  key={category.id}
                  type="monotone"
                  dataKey={category.id}
                  name={category.label}
                  stroke={category.color}
                  strokeWidth={3}
                  dot={false}
                  activeDot={{ r: 5, strokeWidth: 0 }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <section className="rounded-xl border border-[#282828] bg-[#181818] p-4 sm:p-6 xl:col-span-3">
          <div className="mb-6">
            <h3 className="text-lg font-bold">Titres et écoutes par catégorie</h3>
            <p className="mt-1 text-sm text-[#B3B3B3]">
              Le volume total d’écoutes est affiché pour chaque catégorie.
            </p>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparison.chartData} margin={{ top: 5, right: 8, left: 12, bottom: 0 }}>
                <CartesianGrid stroke="#282828" vertical={false} />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#B3B3B3', fontSize: 12 }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#B3B3B3', fontSize: 12 }}
                  label={{
                    value: 'Écoutes',
                    angle: -90,
                    position: 'insideLeft',
                    fill: '#B3B3B3',
                    fontSize: 12,
                  }}
                />
                <Tooltip content={<ComparisonTooltip />} cursor={{ fill: '#282828' }} />
                <Bar dataKey="plays" name="Écoutes" radius={[6, 6, 0, 0]} maxBarSize={70}>
                  {comparison.chartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-[#282828] bg-[#181818] p-4 sm:p-6 xl:col-span-2">
          <h3 className="text-lg font-bold">Répartition globale</h3>
          <p className="mt-1 text-sm text-[#B3B3B3]">
            Sur {comparison.totalTracks.toLocaleString('fr-FR')} titres
          </p>
          <div className="relative mx-auto h-52 max-w-sm">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={comparison.chartData}
                  dataKey="tracks"
                  nameKey="name"
                  innerRadius={60}
                  outerRadius={88}
                  paddingAngle={3}
                  stroke="none"
                >
                  {comparison.chartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip content={<ComparisonTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <p className="text-2xl font-bold">
                  {comparison.totalPlays.toLocaleString('fr-FR')}
                </p>
                <p className="text-xs text-[#B3B3B3]">écoutes</p>
              </div>
            </div>
          </div>
          <div className="space-y-3">
            {CATEGORIES.map((category) => {
              const group = comparison.groups[category.id];
              const playShare =
                comparison.totalPlays > 0 ? (group.plays / comparison.totalPlays) * 100 : 0;
              return (
                <div key={category.id} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2 text-[#B3B3B3]">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: category.color }}
                    />
                    {category.shortLabel}
                  </div>
                  <span className="font-semibold">{formatPercent(playShare)} % des écoutes</span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <section className="overflow-hidden rounded-xl border border-[#282828] bg-[#181818]">
        <div className="flex flex-col gap-4 border-b border-[#282828] p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-xl font-bold" style={{ color: selectedGroup.color }}>
              {selectedGroup.label}
            </h3>
            <p className="mt-1 text-sm text-[#B3B3B3]">
              {selectedGroup.tracks.length.toLocaleString('fr-FR')} titres ·{' '}
              {selectedGroup.plays.toLocaleString('fr-FR')} écoutes ·{' '}
              {msToHoursMinutes(selectedGroup.totalMs)}
            </p>
          </div>
          <div className="flex gap-2" role="tablist" aria-label="Catégorie d’écoute">
            {CATEGORIES.map((category) => (
              <button
                key={category.id}
                type="button"
                role="tab"
                aria-selected={activeCategory === category.id}
                aria-label={category.label}
                onClick={() => setActiveCategory(category.id)}
                className={clsx(
                  'h-3 w-8 rounded-full transition-opacity',
                  activeCategory === category.id ? 'opacity-100' : 'opacity-30 hover:opacity-70',
                )}
                style={{ backgroundColor: category.color }}
              />
            ))}
          </div>
        </div>

        {selectedGroup.tracks.length > 0 ? (
          <div className="divide-y divide-[#282828]/80">
            {selectedGroup.tracks.slice(0, 10).map((track, index) => (
              <button
                key={track.key}
                type="button"
                onClick={() =>
                  navigate(
                    `/track/${encodeURIComponent(track.artist)}/${encodeURIComponent(track.name)}`,
                  )
                }
                className="group flex w-full items-center gap-4 px-6 py-4 text-left transition-colors hover:bg-[#282828]"
              >
                <span className="w-6 text-center text-sm font-semibold text-[#6A6A6A]">
                  {index + 1}
                </span>
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md"
                  style={{ backgroundColor: `${selectedGroup.color}20`, color: selectedGroup.color }}
                >
                  <Music2 size={18} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-white">{track.name}</p>
                  <p className="mt-0.5 truncate text-sm text-[#B3B3B3]">{track.artist}</p>
                </div>
                <div className="hidden items-center gap-1.5 text-sm text-[#B3B3B3] sm:flex">
                  <Layers3 size={15} />
                  <span className="max-w-48 truncate">{track.album}</span>
                </div>
                <div className="flex min-w-20 items-center justify-end gap-1.5 font-bold">
                  <Play size={14} fill="currentColor" style={{ color: selectedGroup.color }} />
                  {track.plays.toLocaleString('fr-FR')}
                </div>
                <ChevronRight
                  size={18}
                  className="text-[#535353] transition-transform group-hover:translate-x-1 group-hover:text-white"
                />
              </button>
            ))}
          </div>
        ) : (
          <div className="p-10 text-center text-sm text-[#B3B3B3]">
            Aucun titre dans cette catégorie avec les filtres actuels.
          </div>
        )}

        {selectedGroup.tracks.length > 10 && (
          <div className="border-t border-[#282828] bg-[#121212]/50 px-6 py-3 text-center text-xs text-[#B3B3B3]">
            Affichage des 10 titres les plus écoutés de cette catégorie
          </div>
        )}
      </section>
    </div>
  );
}
