import React, { createContext, useContext, useState, useMemo, useEffect } from 'react';
import { sampleStreamingHistory } from '../data/sampleData';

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
    platform: 'All',
    country: 'All',
    hideShortPlays: true, // Default to true as per requirements: "Masquer les écoutes < 30s"
  });

  useEffect(() => {
    // In a real app, you would load all JSON chunks here and merge them.
    // For now, we load our mock data.
    const mergedData = [...sampleStreamingHistory].map(item => ({
      ...item,
      // Ensure nulls are handled gracefully
      master_metadata_track_name: item.master_metadata_track_name || 'Unknown Track',
      master_metadata_album_artist_name: item.master_metadata_album_artist_name || 'Unknown Artist',
      parsed_date: new Date(item.ts),
    }));
    
    // Sort by timestamp
    mergedData.sort((a, b) => a.parsed_date - b.parsed_date);
    
    setRawData(mergedData);
  }, []);

  // Compute available filter options dynamically
  const filterOptions = useMemo(() => {
    if (!rawData.length) return { platforms: [], countries: [], minDate: null, maxDate: null };
    
    const platforms = new Set();
    const countries = new Set();
    let minDate = rawData[0].parsed_date;
    let maxDate = rawData[0].parsed_date;

    rawData.forEach(item => {
      if (item.platform) platforms.add(item.platform);
      if (item.conn_country) countries.add(item.conn_country);
      if (item.parsed_date < minDate) minDate = item.parsed_date;
      if (item.parsed_date > maxDate) maxDate = item.parsed_date;
    });

    return {
      platforms: ['All', ...Array.from(platforms)],
      countries: ['All', ...Array.from(countries)],
      minDate,
      maxDate
    };
  }, [rawData]);

  // Apply filters linearly
  const filteredData = useMemo(() => {
    return rawData.filter(item => {
      // 1. Hide short plays (< 30s = < 30000ms)
      if (filters.hideShortPlays && item.ms_played < 30000) {
        return false;
      }
      
      // 2. Date Range
      if (filters.dateRange.start && item.parsed_date < filters.dateRange.start) return false;
      if (filters.dateRange.end && item.parsed_date > filters.dateRange.end) return false;
      
      // 3. Platform
      if (filters.platform !== 'All' && item.platform !== filters.platform) return false;
      
      // 4. Country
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
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
};
