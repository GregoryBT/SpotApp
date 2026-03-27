import React, { createContext, useContext, useState, useMemo } from 'react';

const DataContext = createContext();

export const useData = () => {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
};

export const DataProvider = ({ children }) => {
  const [rawData, setRawData] = useState([]);
  const [filters, setFilters] = useState({
    dateRange: { start: null, end: null },
    year: 'All',
    platform: 'All',
    country: 'All',
    hideShortPlays: true,
  });
  const [isLoading, setIsLoading] = useState(false);

  const loadFiles = async (files) => {
    setIsLoading(true);
    let allData = [];
    
    try {
      for (let file of files) {
        if (!file.name.endsWith('.json')) continue;
        
        const text = await file.text();
        const parsed = JSON.parse(text);
        
        if (Array.isArray(parsed)) {
          allData = allData.concat(parsed);
        }
      }

      const mergedData = allData.map(item => {
        const trackName = item.master_metadata_track_name || item.episode_name || item.audiobook_chapter_title || item.trackName || 'Inconnu';
        const artistName = item.master_metadata_album_artist_name || item.episode_show_name || item.audiobook_title || item.artistName || 'Inconnu';
        const albumName = item.master_metadata_album_album_name || item.episode_show_name || item.audiobook_title || 'Inconnu';
        const mediaType = item.episode_name ? 'Podcast' : (item.audiobook_chapter_title ? 'Audiobook' : 'Music');

        return {
          mediaType,
          ...item,
          master_metadata_track_name: trackName,
          master_metadata_album_artist_name: artistName,
          master_metadata_album_album_name: albumName,
          parsed_date: new Date(item.ts || item.endTime),
          ms_played: item.ms_played || item.msPlayed || 0,
          platform: item.platform || 'Inconnu',
          conn_country: item.conn_country || 'XX',
        };
      });
      
      mergedData.sort((a, b) => a.parsed_date - b.parsed_date);
      setRawData(mergedData);
    } catch (err) {
      console.error('Erreur lors du parsing :', err);
      alert("Erreur lors de la lecture des fichiers JSON. Vérifiez qu'ils soient au bon format Spotify.");
    } finally {
      setIsLoading(false);
    }
  };

  const clearData = () => {
    setRawData([]);
  };

  const filterOptions = useMemo(() => {
    if (!rawData.length) return { platforms: [], countries: [], years: [], minDate: null, maxDate: null };
    
    const platforms = new Set();
    const countries = new Set();
    const yearsSet = new Set();
    const typesSet = new Set();
    let minDate = rawData[0].parsed_date;
    let maxDate = rawData[0].parsed_date;

    rawData.forEach(item => {
      if (item.platform) platforms.add(item.platform);
      if (item.conn_country) countries.add(item.conn_country);
      if (item.parsed_date) yearsSet.add(item.parsed_date.getFullYear().toString());
      if (item.mediaType) typesSet.add(item.mediaType);
      if (item.parsed_date < minDate) minDate = item.parsed_date;
      if (item.parsed_date > maxDate) maxDate = item.parsed_date;
    });

    return {
      types: Array.from(typesSet),
      platforms: ['All', ...Array.from(platforms).sort()],
      countries: ['All', ...Array.from(countries).sort()],
      years: ['All', ...Array.from(yearsSet).sort().reverse()],
      minDate,
      maxDate
    };
  }, [rawData]);

  const filteredData = useMemo(() => {
    return rawData.filter(item => {
      if (filters.hideShortPlays && item.ms_played < 30000) return false;
      if (filters.year !== 'All' && item.parsed_date.getFullYear().toString() !== filters.year) return false;
      if (filters.dateRange.start && item.parsed_date < filters.dateRange.start) return false;
      if (filters.dateRange.end && item.parsed_date > filters.dateRange.end) return false;
      if (filters.platform !== 'All' && item.platform !== filters.platform) return false;
      if (filters.country !== 'All' && item.conn_country !== filters.country) return false;
      return true;
    });
  }, [rawData, filters]);

  const value = {
    rawData,
    filteredData,
    filters,
    setFilters,
    filterOptions,
    loadFiles,
    isLoading,
    clearData
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
};
