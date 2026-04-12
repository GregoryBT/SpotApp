import React, { createContext, useContext, useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { get, set, del } from 'idb-keyval';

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
  const [isDBLoading, setIsDBLoading] = useState(true);
  const [datasets, setDatasets] = useState([]);
  const [activeDatasetId, setActiveDatasetId] = useState(null);
  const [modalState, setModalState] = useState({ isOpen: false, type: '', message: '', defaultValue: '', onConfirm: null, onCancel: null });
  const [filters, setFilters] = useState({
    dateRange: { start: null, end: null },
    year: 'All',
    platform: 'All',
    country: 'All',
    hideShortPlays: true,
  });
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const initDB = async () => {
      try {
        let storedDatasets = await get('spotify_datasets');
        
        if (!storedDatasets) {
          const legacyData = await get('spotify_raw_data');
          if (legacyData && Array.isArray(legacyData)) {
            storedDatasets = [{ id: 'legacy', name: 'Mon Historique' }];
            await set('spotify_datasets', storedDatasets);
            await set('spotify_data_legacy', legacyData);
            await del('spotify_raw_data');
          }
        }
        
        if (storedDatasets && storedDatasets.length > 0) {
          setDatasets(storedDatasets);
          
          const lastActive = localStorage.getItem('spotapp_active_id') || storedDatasets[0].id;
          const exists = storedDatasets.find(d => d.id === lastActive);
          const targetId = exists ? exists.id : storedDatasets[0].id;
          
          setActiveDatasetId(targetId);
          const data = await get(`spotify_data_${targetId}`);
          setRawData(data || []);
        }
      } catch (err) {
        console.error('Erreur lecture DB:', err);
      } finally {
        setIsDBLoading(false);
      }
    };
    initDB();
  }, []);

  const requestPrompt = (message, defaultValue) => {
    return new Promise((resolve) => {
      setModalState({
        isOpen: true,
        type: 'prompt',
        message,
        defaultValue,
        onConfirm: (val) => { setModalState({ isOpen: false }); resolve(val); },
        onCancel: () => { setModalState({ isOpen: false }); resolve(null); }
      });
    });
  };

  const requestAlert = (message) => {
    return new Promise((resolve) => {
      setModalState({ isOpen: true, type: 'alert', message, onConfirm: () => { setModalState({ isOpen: false }); resolve(); } });
    });
  };

  const requestConfirm = (message) => {
    return new Promise((resolve) => {
      setModalState({
        isOpen: true,
        type: 'confirm',
        message,
        onConfirm: () => { setModalState({ isOpen: false }); resolve(true); },
        onCancel: () => { setModalState({ isOpen: false }); resolve(false); }
      });
    });
  };

  const loadFiles = async (files, append = false) => {
    let datasetName = null;
    if (!append) {
      datasetName = await requestPrompt("Entrez un nom pour ce jeu de données (ex: Mon Profil) :", `Historique ${new Date().toLocaleDateString()}`);
      if (!datasetName) return; 
    }

    setIsLoading(true);
    let allData = [];
    
    try {
      for (let file of files) {
        if (!file.name.endsWith('.json')) continue;
        // On ignore les vidéos, les paramètres de compte et les playlists
        if (!file.name.toLowerCase().includes('audio') && !file.name.toLowerCase().includes('streaminghistory')) continue;
        
        try {
          const text = await file.text();
          const parsed = JSON.parse(text);
          
          if (Array.isArray(parsed) && parsed.length > 0) {
            if (parsed[0].ts || parsed[0].endTime || parsed[0].ms_played || parsed[0].msPlayed !== undefined) {
              allData = allData.concat(parsed);
            }
          }
        } catch(e) {
          console.warn('Ignore fichier ignoré/malformé:', file.name);
        }
      }
      
      if (allData.length === 0) {
        setIsLoading(false);
        await requestAlert("Aucun fichier d'historique Spotify valide n'a été trouvé. Sélectionnez les fichiers 'StreamingHistory' ou 'Streaming_History_Audio'.");
        return;
      }

      const newMergedData = allData.map(item => {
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
      
      let finalData = append ? [...rawData, ...newMergedData] : newMergedData;
      
      const uniqueMap = new Map();
      finalData.forEach(item => {
        const key = `${item.parsed_date.getTime()}-${item.ms_played}-${item.master_metadata_track_name}`;
        if (!uniqueMap.has(key)) {
          uniqueMap.set(key, item);
        }
      });
      
      finalData = Array.from(uniqueMap.values());
      finalData.sort((a, b) => a.parsed_date - b.parsed_date);
      
      if (append && activeDatasetId) {
        setRawData(finalData);
        await set(`spotify_data_${activeDatasetId}`, finalData);
      } else {
        const id = Date.now().toString();
        const newDatasets = [...datasets, { id, name: datasetName }];
        setDatasets(newDatasets);
        setActiveDatasetId(id);
        setRawData(finalData);
        
        await set('spotify_datasets', newDatasets);
        await set(`spotify_data_${id}`, finalData);
        localStorage.setItem('spotapp_active_id', id);
      }
    } catch (err) {
      console.error('Erreur lors du parsing :', err);
      await requestAlert("Erreur lors de la lecture des fichiers JSON. Vérifiez qu'ils soient au bon format Spotify.");
    } finally {
      setIsLoading(false);
    }
  };

  // Parse les fichiers CSV d'Apple Music et les normalise au format interne
  const loadAppleMusicFiles = async (files) => {
    const datasetName = await requestPrompt(
      "Entrez un nom pour ce jeu de données Apple Music :",
      `Apple Music ${new Date().toLocaleDateString()}`
    );
    if (!datasetName) return;

    setIsLoading(true);
    let allData = [];

    // Helper : parse un CSV en tableau d'objets (RFC 4180 – gère les guillemets doublés)
    const parseCSV = (text) => {
      // Split en tokens en respectant les guillemets RFC 4180
      const tokenize = (line) => {
        const cols = [];
        let cur = '';
        let inQ = false;
        for (let i = 0; i < line.length; i++) {
          if (line[i] === '"') {
            if (inQ && line[i + 1] === '"') { cur += '"'; i++; } // guillemet échappé
            else { inQ = !inQ; }
          } else if (line[i] === ',' && !inQ) {
            cols.push(cur);
            cur = '';
          } else {
            cur += line[i];
          }
        }
        cols.push(cur);
        return cols;
      };

      const lines = text.split('\n').filter(l => l.trim());
      if (lines.length < 2) return [];
      const headers = tokenize(lines[0]).map(h => h.replace(/^"|"$/g, '').trim());
      return lines.slice(1).map(line => {
        const cols = tokenize(line);
        const obj = {};
        headers.forEach((h, i) => { obj[h] = (cols[i] || '').replace(/^"|"$/g, '').trim(); });
        return obj;
      });
    };

    try {
      // 1. Lire les fichiers additionnels (ex: Apple Music Library Tracks.json) 
      // pour construire un dictionnaire Titre -> Artiste (car le CSV n'a pas l'artiste)
      // Ou pour l'utiliser comme source de données exclusive si le CSV n'est pas là.
      const artistMapping = new Map();
      const albumMapping = new Map();
      const libraryTracks = [];
      
      for (const file of files) {
        if (file.name.toLowerCase().endsWith('.json')) {
          try {
            const text = await file.text();
            const parsed = JSON.parse(text);
            if (Array.isArray(parsed)) {
              parsed.forEach(track => {
                if (track['Title'] && track['Artist']) {
                  const key = track['Title'].toLowerCase().trim();
                  artistMapping.set(key, track['Artist']);
                  if (track['Album']) {
                    albumMapping.set(key, track['Album']);
                  }
                  libraryTracks.push(track);
                }
              });
            }
          } catch (e) {
            console.warn('Erreur lecture json (optionnel) :', e);
          }
        }
      }

      // 2. Parser le fichier historique principal (le CSV)
      for (const file of files) {
        if (!file.name.toLowerCase().endsWith('.csv')) continue;
        const text = await file.text();
        const rows = parseCSV(text);
        if (!rows.length) continue;

        for (const row of rows) {
          // -------------------------------------------------------
          // FILTRAGE : on ne garde que les événements PLAY_END
          // (chaque écoute génère PLAY_START + LYRIC_DISPLAY + PLAY_END)
          // -------------------------------------------------------
          const eventType = row['Event Type'] || '';
          if (eventType && eventType !== 'PLAY_END') continue;

          const trackName =
            row['Song Name'] || row['Track Name'] || row['Title'] || 'Inconnu';

          // ⚠️ Le CSV Apple Music Play Activity ne contient PAS de colonne artiste.
          // C'est une limitation du format d'export d'Apple. 
          // Mais si l'utilisateur a aussi mis son "Library Tracks.json", on le retrouve !
          let artistName = 'Inconnu (Apple Music)';
          let albumName = row['Album Name'] || row['Container Album Name'] || row['Album'] || '';
          
          const trackKey = trackName.toLowerCase().trim();
          if (artistMapping.has(trackKey)) {
            artistName = artistMapping.get(trackKey);
            // S'il nous manquait aussi l'album...
            if (!albumName && albumMapping.has(trackKey)) {
              albumName = albumMapping.get(trackKey);
            }
          }

          // Type de contenu
          const itemType = row['Item Type'] || '';
          const containerType = row['Container Type'] || '';
          // STREAM = radio / contenu streamé non-acheté
          const mediaType = itemType === 'STREAM' ? 'Radio' : 'Music';

          // Date de fin de lecture (Event End Timestamp est la plus fiable)
          const rawDate =
            row['Event End Timestamp'] || row['Event Timestamp'] ||
            row['Event Start Timestamp'] || row['Event Received Timestamp'] || null;
          if (!rawDate) continue;
          const parsedDate = new Date(rawDate);
          if (isNaN(parsedDate.getTime())) continue;

          // Durée réellement jouée en ms
          const playDurationMs = parseInt(row['Play Duration Milliseconds'] || '0', 10);
          // On ignore si la durée est nulle ou négative
          if (playDurationMs <= 0) continue;

          allData.push({
            mediaType,
            source: 'apple_music',
            master_metadata_track_name: trackName,
            master_metadata_album_artist_name: artistName,
            master_metadata_album_album_name: albumName || 'Inconnu',
            parsed_date: parsedDate,
            ms_played: playDurationMs,
            platform: 'Apple Music',
            conn_country: row['ISO Country'] || row['Store Front Name'] || 'XX',
            ts: parsedDate.toISOString(),
            spotify_track_uri: null,
            reason_start: null,
            reason_end: row['End Reason Type'] || null,
            skipped: row['End Reason Type'] === 'TRACK_SKIPPED_FORWARDS',
          });
        }
      }

      if (allData.length === 0) {
        // Fallback: si l'utilisateur n'a mis que son fichier "Library Tracks.json"
        if (libraryTracks.length > 0) {
          libraryTracks.forEach(track => {
            const plays = parseInt(track['Track Play Count'] || '0', 10);
            if (plays <= 0) return;
            
            const rawDate = track['Last Played Date'] || track['Date Added To Library'];
            if (!rawDate) return;
            const parsedDate = new Date(rawDate);
            if (isNaN(parsedDate.getTime())) return;

            const durationMs = parseInt(track['Track Duration'] || '0', 10);

            allData.push({
              mediaType: 'Music',
              source: 'apple_music',
              master_metadata_track_name: track['Title'] || 'Inconnu',
              master_metadata_album_artist_name: track['Artist'] || 'Inconnu',
              master_metadata_album_album_name: track['Album'] || 'Inconnu',
              parsed_date: parsedDate,
              ms_played: durationMs * plays,
              platform: 'Apple Music (Library)',
              conn_country: 'XX',
              ts: parsedDate.toISOString(),
              spotify_track_uri: track['Apple Music Track Identifier'] ? `applemusic:track:${track['Apple Music Track Identifier']}` : null,
              reason_start: null,
              reason_end: null,
              skipped: false,
            });
          });
        }
        
        if (allData.length === 0) {
          setIsLoading(false);
          await requestAlert(
            "Aucun fichier Apple Music valide trouvé. Importez votre fichier Play Activity.csv ou Library Tracks.json."
          );
          return;
        }
      }

      // Dédoublonnage
      const uniqueMap = new Map();
      allData.forEach(item => {
        const key = `${item.parsed_date.getTime()}-${item.ms_played}-${item.master_metadata_track_name}`;
        if (!uniqueMap.has(key)) uniqueMap.set(key, item);
      });
      const finalData = Array.from(uniqueMap.values()).sort((a, b) => a.parsed_date - b.parsed_date);

      const id = Date.now().toString();
      const newDatasets = [...datasets, { id, name: datasetName, source: 'apple_music' }];
      setDatasets(newDatasets);
      setActiveDatasetId(id);
      setRawData(finalData);
      await set('spotify_datasets', newDatasets);
      await set(`spotify_data_${id}`, finalData);
      localStorage.setItem('spotapp_active_id', id);
    } catch (err) {
      console.error('Erreur Apple Music :', err);
      await requestAlert('Erreur lors de la lecture des fichiers Apple Music.');
    } finally {
      setIsLoading(false);
    }
  };

  const switchDataset = async (id) => {
    setIsLoading(true);
    try {
      const data = await get(`spotify_data_${id}`);
      setRawData(data || []);
      setActiveDatasetId(id);
      localStorage.setItem('spotapp_active_id', id);
    } catch(e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const deleteDataset = async (id) => {
    const newDatasets = datasets.filter(d => d.id !== id);
    setDatasets(newDatasets);
    await set('spotify_datasets', newDatasets);
    await del(`spotify_data_${id}`);
    
    if (activeDatasetId === id) {
      if (newDatasets.length > 0) {
        switchDataset(newDatasets[0].id);
      } else {
        setRawData([]);
        setActiveDatasetId(null);
        localStorage.removeItem('spotapp_active_id');
      }
    }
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
    loadAppleMusicFiles,
    isLoading,
    isDBLoading,
    datasets,
    activeDatasetId,
    switchDataset,
    deleteDataset,
    requestConfirm
  };

  return (
    <DataContext.Provider value={value}>
      {children}
      {modalState.isOpen && createPortal(
        <div className="fixed inset-0 z-[9999999] flex items-center justify-center bg-[#000000]/80 backdrop-blur-[2px]">
          <div className="bg-[#181818] border border-[#282828] rounded-xl w-[400px] max-w-[90vw] p-6 shadow-2xl relative">
            <h3 className="text-xl font-bold text-white mb-4">
              {modalState.type === 'prompt' ? "Nouveau jeu de données" : modalState.type === 'alert' ? "Attention" : "Confirmation"}
            </h3>
            <p className="text-[#B3B3B3] mb-6 leading-relaxed">{modalState.message}</p>
            
            {modalState.type === 'prompt' && (
              <input 
                autoFocus
                type="text" 
                defaultValue={modalState.defaultValue}
                className="w-full bg-[#121212] border border-[#3E3E3E] rounded-md px-4 py-3 text-white outline-none focus:border-[#1DB954] mb-6"
                id="modal-prompt-input"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') modalState.onConfirm(e.target.value);
                }}
              />
            )}
            
            <div className="flex justify-end gap-3 mt-2">
              {modalState.type !== 'alert' && (
                <button 
                  onClick={modalState.onCancel}
                  className="px-6 py-2.5 rounded-full font-bold text-white hover:bg-[#282828] transition-colors"
                >
                  Annuler
                </button>
              )}
              <button 
                onClick={() => {
                  if (modalState.type === 'prompt') {
                    modalState.onConfirm(document.getElementById('modal-prompt-input').value);
                  } else {
                    modalState.onConfirm();
                  }
                }}
                className={modalState.type === 'confirm' ? "px-6 py-2.5 rounded-full font-bold text-white bg-red-500 hover:bg-red-400 transition-colors" : "px-6 py-2.5 rounded-full font-bold text-black bg-[#1DB954] hover:bg-[#1ed760] transition-colors"}
              >
                {modalState.type === 'alert' ? "Compris" : modalState.type === 'prompt' ? "Sauvegarder" : "Supprimer"}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </DataContext.Provider>
  );
};
