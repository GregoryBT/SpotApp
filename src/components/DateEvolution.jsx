import { useMemo, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, CalendarRange, Minus, Search } from 'lucide-react';
import {
  Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from 'recharts';
import { useData } from '../context/DataContext';
import { msToHoursMinutes } from '../utils/dataUtils';

const toInputMonth = (date) => {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
};

const getMonthBounds = (value) => {
  const [year, month] = value.split('-').map(Number);
  return {
    start: new Date(year, month - 1, 1),
    end: new Date(year, month, 0, 23, 59, 59, 999),
  };
};

const formatMonth = (date) => new Intl.DateTimeFormat('fr-FR', {
  month: 'long', year: 'numeric',
}).format(date);

const percentChange = (before, after) => {
  if (before === 0) return after === 0 ? 0 : null;
  return ((after - before) / before) * 100;
};

function EvolutionBadge({ before, after }) {
  const change = percentChange(before, after);
  if (change === null) {
    return <span className="inline-flex items-center gap-1 text-sm font-bold text-[#1DB954]"><ArrowUpRight size={16} /> Nouveau</span>;
  }
  if (Math.abs(change) < 0.05) {
    return <span className="inline-flex items-center gap-1 text-sm font-bold text-[#B3B3B3]"><Minus size={15} /> 0 %</span>;
  }
  const positive = change > 0;
  return (
    <span className={`inline-flex items-center gap-1 text-sm font-bold ${positive ? 'text-[#1DB954]' : 'text-red-400'}`}>
      {positive ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
      {positive ? '+' : ''}{change.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %
    </span>
  );
}

function StatCard({ label, before, after, beforeLabel, afterLabel, formatter = (value) => value.toLocaleString('fr-FR') }) {
  return (
    <div className="rounded-xl border border-[#282828] bg-[#181818] p-5">
      <p className="text-sm font-medium text-[#B3B3B3]">{label}</p>
      <div className="mt-3 flex items-end justify-between gap-3">
        <div>
          <p className="text-xs capitalize text-[#727272]">{beforeLabel}</p>
          <p className="text-lg font-semibold text-[#B3B3B3]">{formatter(before)}</p>
        </div>
        <div className="text-right">
          <p className="text-xs capitalize text-[#727272]">{afterLabel}</p>
          <p className="text-2xl font-bold text-white">{formatter(after)}</p>
        </div>
      </div>
      <div className="mt-3 border-t border-[#282828] pt-3"><EvolutionBadge before={before} after={after} /></div>
    </div>
  );
}

const summarize = (items) => {
  const artists = new Set();
  const tracks = new Map();
  const artistMap = new Map();
  const activeDays = new Set();
  const dailyMs = new Map();
  let totalMs = 0;
  let skips = 0;
  let shuffles = 0;

  items.forEach((item) => {
    totalMs += item.ms_played || 0;
    const artist = item.master_metadata_album_artist_name || 'Inconnu';
    const name = item.master_metadata_track_name || 'Inconnu';
    artists.add(artist);
    const day = item.parsed_date.getDate();
    activeDays.add(day);
    dailyMs.set(day, (dailyMs.get(day) || 0) + (item.ms_played || 0));
    artistMap.set(artist, (artistMap.get(artist) || 0) + 1);
    if (item.skipped) skips += 1;
    if (item.shuffle) shuffles += 1;
    const key = `${name}\u0000${artist}`;
    const track = tracks.get(key) || { key, name, artist, plays: 0, totalMs: 0 };
    track.plays += 1;
    track.totalMs += item.ms_played || 0;
    tracks.set(key, track);
  });

  return {
    totalMs,
    plays: items.length,
    artists: artists.size,
    tracks: tracks.size,
    trackMap: tracks,
    artistMap,
    dailyMs,
    activeDays: activeDays.size,
    averageActiveDayMs: activeDays.size ? totalMs / activeDays.size : 0,
    skipRate: items.length ? (skips / items.length) * 100 : 0,
    shuffleRate: items.length ? (shuffles / items.length) * 100 : 0,
  };
};

const formatPercent = (value) => `${value.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %`;

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-[#3E3E3E] bg-[#121212] p-3 text-sm shadow-xl">
      <p className="mb-2 font-bold text-white">{typeof label === 'number' ? `Jour ${label}` : label}</p>
      {payload.map((entry) => (
        <p key={entry.dataKey} style={{ color: entry.color }}>
          {entry.name} : {entry.dataKey.includes('Ms') ? msToHoursMinutes(entry.value) : `${entry.value} écoutes`}
        </p>
      ))}
    </div>
  );
}

export default function DateEvolution() {
  const { rawData, filters, filterOptions } = useData();
  const maxDate = filterOptions.maxDate;
  const availableMonths = useMemo(() => {
    const months = new Set();
    rawData.forEach((item) => {
      if (item.parsed_date instanceof Date && !Number.isNaN(item.parsed_date.getTime())) {
        months.add(toInputMonth(item.parsed_date));
      }
    });
    return Array.from(months).sort().map((value) => ({
      value,
      label: formatMonth(getMonthBounds(value).start),
    }));
  }, [rawData]);
  const defaultAfter = availableMonths.at(-1)?.value || toInputMonth(maxDate);
  const defaultBefore = availableMonths.at(-2)?.value || defaultAfter;
  const [beforeDate, setBeforeDate] = useState(defaultBefore);
  const [afterDate, setAfterDate] = useState(defaultAfter);
  const [searchQuery, setSearchQuery] = useState('');

  const comparison = useMemo(() => {
    if (!beforeDate || !afterDate) return null;
    const beforeBounds = getMonthBounds(beforeDate);
    const afterBounds = getMonthBounds(afterDate);

    const eligible = rawData.filter((item) => {
      if (!(item.parsed_date instanceof Date) || Number.isNaN(item.parsed_date.getTime())) return false;
      if (filters.hideShortPlays && item.ms_played < 30000) return false;
      if (filters.platform !== 'All' && item.platform !== filters.platform) return false;
      if (filters.country !== 'All' && item.conn_country !== filters.country) return false;
      return item.mediaType === 'Music';
    });

    const before = summarize(eligible.filter((item) => item.parsed_date >= beforeBounds.start && item.parsed_date <= beforeBounds.end));
    const after = summarize(eligible.filter((item) => item.parsed_date >= afterBounds.start && item.parsed_date <= afterBounds.end));
    const keys = new Set([...before.trackMap.keys(), ...after.trackMap.keys()]);
    const tracks = Array.from(keys, (key) => {
      const oldTrack = before.trackMap.get(key);
      const newTrack = after.trackMap.get(key);
      return {
        key,
        name: newTrack?.name || oldTrack?.name,
        artist: newTrack?.artist || oldTrack?.artist,
        before: oldTrack?.plays || 0,
        after: newTrack?.plays || 0,
        delta: (newTrack?.plays || 0) - (oldTrack?.plays || 0),
      };
    }).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta) || b.after - a.after);

    const dailyData = Array.from({ length: 31 }, (_, index) => ({
      day: index + 1,
      beforeMs: before.dailyMs.get(index + 1) || 0,
      afterMs: after.dailyMs.get(index + 1) || 0,
    }));
    const artistNames = new Set([...before.artistMap.keys(), ...after.artistMap.keys()]);
    const artistData = Array.from(artistNames, (name) => ({
      name,
      before: before.artistMap.get(name) || 0,
      after: after.artistMap.get(name) || 0,
    }))
      .sort((a, b) => (b.before + b.after) - (a.before + a.after))
      .slice(0, 10);
    const sharedTracks = Array.from(before.trackMap.keys()).filter((key) => after.trackMap.has(key)).length;
    const newTracks = Array.from(after.trackMap.keys()).filter((key) => !before.trackMap.has(key)).length;
    const leftTracks = Array.from(before.trackMap.keys()).filter((key) => !after.trackMap.has(key)).length;
    const renewalRate = after.tracks ? (newTracks / after.tracks) * 100 : 0;
    const searchableItems = [
      ...Array.from(artistNames, (name) => ({
        key: `artist-${name}`,
        type: 'Artiste',
        name,
        subtitle: '',
        before: before.artistMap.get(name) || 0,
        after: after.artistMap.get(name) || 0,
      })),
      ...tracks.map((track) => ({
        key: `track-${track.key}`,
        type: 'Titre',
        name: track.name,
        subtitle: track.artist,
        before: track.before,
        after: track.after,
      })),
    ];

    return {
      before, after, tracks, beforeBounds, afterBounds, dailyData, artistData,
      sharedTracks, newTracks, leftTracks, renewalRate, searchableItems,
    };
  }, [rawData, filters.hideShortPlays, filters.platform, filters.country, beforeDate, afterDate]);

  const searchResults = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase('fr-FR');
    if (!comparison || !query) return [];
    return comparison.searchableItems
      .filter((item) => `${item.name} ${item.subtitle}`.toLocaleLowerCase('fr-FR').includes(query))
      .sort((a, b) => (b.before + b.after) - (a.before + a.after))
      .slice(0, 30);
  }, [comparison, searchQuery]);

  const selectClassName = 'mt-2 w-full cursor-pointer rounded-lg border border-[#3E3E3E] bg-[#121212] px-4 py-3 text-white outline-none focus:border-[#1DB954]';
  const beforeLabel = comparison ? formatMonth(comparison.beforeBounds.start) : '';
  const afterLabel = comparison ? formatMonth(comparison.afterBounds.start) : '';

  return (
    <div className="space-y-6">
      <div>
        <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#1DB954]"><CalendarRange size={18} /> Évolution mensuelle</div>
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Comparer deux mois</h2>
        <p className="mt-2 max-w-3xl text-[#B3B3B3]">Compare tes écoutes sur deux mois calendaires complets et découvre les morceaux qui progressent ou reculent.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#282828] bg-[#181818] p-4 sm:p-5 md:grid-cols-2">
        <label className="text-sm font-semibold">Premier mois
          <select className={selectClassName} value={beforeDate} onChange={(event) => setBeforeDate(event.target.value)}>
            {availableMonths.map((month) => <option key={month.value} value={month.value}>{month.label}</option>)}
          </select>
        </label>
        <label className="text-sm font-semibold">Second mois
          <select className={selectClassName} value={afterDate} onChange={(event) => setAfterDate(event.target.value)}>
            {availableMonths.map((month) => <option key={month.value} value={month.value}>{month.label}</option>)}
          </select>
        </label>
      </div>

      {comparison && (
        <>
          <div className="rounded-lg bg-[#1DB954]/10 px-4 py-3 text-sm text-[#8DE5AC]">
            {formatMonth(comparison.beforeBounds.start)} comparé à {formatMonth(comparison.afterBounds.start)}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Temps d’écoute" before={comparison.before.totalMs} after={comparison.after.totalMs} beforeLabel={beforeLabel} afterLabel={afterLabel} formatter={msToHoursMinutes} />
            <StatCard label="Écoutes" before={comparison.before.plays} after={comparison.after.plays} beforeLabel={beforeLabel} afterLabel={afterLabel} />
            <StatCard label="Artistes différents" before={comparison.before.artists} after={comparison.after.artists} beforeLabel={beforeLabel} afterLabel={afterLabel} />
            <StatCard label="Titres différents" before={comparison.before.tracks} after={comparison.after.tracks} beforeLabel={beforeLabel} afterLabel={afterLabel} />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Jours avec écoute" before={comparison.before.activeDays} after={comparison.after.activeDays} beforeLabel={beforeLabel} afterLabel={afterLabel} />
            <StatCard label="Moyenne par jour actif" before={comparison.before.averageActiveDayMs} after={comparison.after.averageActiveDayMs} beforeLabel={beforeLabel} afterLabel={afterLabel} formatter={msToHoursMinutes} />
            <StatCard label="Taux de skip" before={comparison.before.skipRate} after={comparison.after.skipRate} beforeLabel={beforeLabel} afterLabel={afterLabel} formatter={formatPercent} />
            <StatCard label="Écoutes en aléatoire" before={comparison.before.shuffleRate} after={comparison.after.shuffleRate} beforeLabel={beforeLabel} afterLabel={afterLabel} formatter={formatPercent} />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-[#282828] bg-[#181818] p-5">
              <p className="text-sm text-[#B3B3B3]">Nouveaux morceaux</p>
              <p className="mt-2 text-3xl font-bold text-[#1DB954]">{comparison.newTracks.toLocaleString('fr-FR')}</p>
              <p className="mt-1 text-xs text-[#727272]">Absents du premier mois</p>
            </div>
            <div className="rounded-xl border border-[#282828] bg-[#181818] p-5">
              <p className="text-sm text-[#B3B3B3]">Morceaux conservés</p>
              <p className="mt-2 text-3xl font-bold text-white">{comparison.sharedTracks.toLocaleString('fr-FR')}</p>
              <p className="mt-1 text-xs text-[#727272]">Écoutés pendant les deux mois</p>
            </div>
            <div className="rounded-xl border border-[#282828] bg-[#181818] p-5">
              <p className="text-sm text-[#B3B3B3]">Taux de renouvellement</p>
              <p className="mt-2 text-3xl font-bold text-[#E056FD]">{formatPercent(comparison.renewalRate)}</p>
              <p className="mt-1 text-xs text-[#727272]">{comparison.leftTracks} morceaux non réécoutés</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <div className="rounded-xl border border-[#282828] bg-[#181818] p-5">
              <h3 className="mb-5 text-lg font-bold">Rythme d’écoute quotidien</h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={comparison.dailyData}>
                    <CartesianGrid stroke="#282828" vertical={false} />
                    <XAxis dataKey="day" stroke="#727272" tickLine={false} />
                    <YAxis stroke="#727272" tickLine={false} tickFormatter={(value) => `${Math.round(value / 60000)}m`} />
                    <Tooltip content={<ChartTooltip />} />
                    <Legend />
                    <Line type="monotone" dataKey="beforeMs" name={formatMonth(comparison.beforeBounds.start)} stroke="#727272" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="afterMs" name={formatMonth(comparison.afterBounds.start)} stroke="#1DB954" strokeWidth={3} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-[#282828] bg-[#181818] p-5">
              <h3 className="mb-5 text-lg font-bold">Artistes les plus présents</h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={comparison.artistData} margin={{ left: 8, right: 8 }}>
                    <CartesianGrid stroke="#282828" vertical={false} />
                    <XAxis dataKey="name" stroke="#727272" tickLine={false} tickFormatter={(name) => name.length > 10 ? `${name.slice(0, 10)}…` : name} />
                    <YAxis stroke="#727272" tickLine={false} />
                    <Tooltip content={<ChartTooltip />} />
                    <Legend />
                    <Bar dataKey="before" name={formatMonth(comparison.beforeBounds.start)} fill="#727272" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="after" name={formatMonth(comparison.afterBounds.start)} fill="#1DB954" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-[#282828] bg-[#181818]">
            <div className="border-b border-[#282828] p-5">
              <h3 className="text-lg font-bold">Rechercher un artiste ou un titre</h3>
              <div className="relative mt-4 max-w-2xl">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#727272]" size={19} />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Ex. Daft Punk ou Get Lucky"
                  className="w-full rounded-lg border border-[#3E3E3E] bg-[#121212] py-3 pl-11 pr-4 text-white outline-none placeholder:text-[#727272] focus:border-[#1DB954]"
                />
              </div>
            </div>
            {searchQuery.trim() && (
              searchResults.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[700px] text-left text-sm">
                    <thead className="bg-[#121212] text-[#B3B3B3]"><tr><th className="px-5 py-3">Résultat</th><th className="px-5 py-3 text-right">{formatMonth(comparison.beforeBounds.start)}</th><th className="px-5 py-3 text-right">{formatMonth(comparison.afterBounds.start)}</th><th className="px-5 py-3 text-right">Évolution</th></tr></thead>
                    <tbody className="divide-y divide-[#282828]">
                      {searchResults.map((item) => (
                        <tr key={item.key} className="hover:bg-white/[0.03]">
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-3">
                              <span className="rounded-full bg-[#282828] px-2 py-1 text-[10px] font-bold uppercase text-[#B3B3B3]">{item.type}</span>
                              <div><p className="font-semibold text-white">{item.name}</p>{item.subtitle && <p className="text-xs text-[#B3B3B3]">{item.subtitle}</p>}</div>
                            </div>
                          </td>
                          <td className="px-5 py-3 text-right text-[#B3B3B3]">{item.before}</td>
                          <td className="px-5 py-3 text-right font-bold">{item.after}</td>
                          <td className="px-5 py-3 text-right"><EvolutionBadge before={item.before} after={item.after} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : <p className="p-8 text-center text-[#B3B3B3]">Aucun artiste ou titre ne correspond à cette recherche.</p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
