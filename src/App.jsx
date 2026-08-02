import { HashRouter, Routes, Route } from 'react-router-dom';
import { DataProvider, useData } from './context/DataContext';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import Artists from './components/Artists';
import ArtistDetail from './components/ArtistDetail';
import Tracks from './components/Tracks';
import Podcasts from './components/Podcasts';
import Habits from './components/Habits';
import RawData from './components/RawData';
import UploadPage from './components/UploadPage';
import TrackDetail from './components/TrackDetail';
import ListeningComparison from './components/ListeningComparison';
import DateEvolution from './components/DateEvolution';

const AppContent = () => {
  const { rawData, isDBLoading, isLoading } = useData();

  if (isDBLoading) {
    return (
      <div className="min-h-screen bg-[#121212] flex flex-col items-center justify-center text-white">
        <div className="w-12 h-12 border-4 border-[#1DB954]/30 border-t-[#1DB954] rounded-full animate-spin mb-4"></div>
        <p className="text-xl font-bold">Chargement de la base de données...</p>
      </div>
    );
  }

  if (!rawData || rawData.length === 0) {
    return <UploadPage />;
  }

  return (
    <>
      {isLoading && (
        <div className="z-[99999] fixed inset-0 bg-[#000000]/80 backdrop-blur-sm flex flex-col items-center justify-center text-white">
          <div className="w-16 h-16 border-4 border-[#1DB954]/30 border-t-[#1DB954] rounded-full animate-spin mb-6"></div>
          <p className="text-2xl font-bold tracking-tight">Analyse et fusion des historiques...</p>
          <p className="text-[#B3B3B3] mt-2">Dédoublonnage des données encours...</p>
        </div>
      )}
      <HashRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="artists" element={<Artists />} />
          <Route path="artist/:name" element={<ArtistDetail />} />
          <Route path="track/:artist/:name" element={<TrackDetail />} />
          <Route path="tracks" element={<Tracks />} />
          <Route path="comparison" element={<ListeningComparison />} />
          <Route path="evolution" element={<DateEvolution />} />
          <Route path="podcasts" element={<Podcasts />} />
          <Route path="habits" element={<Habits />} />
          <Route path="raw" element={<RawData />} />
        </Route>
      </Routes>
      </HashRouter>
    </>
  );
};

function App() {
  return (
    <DataProvider>
      <AppContent />
    </DataProvider>
  );
}

export default App;
