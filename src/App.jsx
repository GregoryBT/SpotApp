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

const AppContent = () => {
  const { rawData } = useData();

  if (!rawData || rawData.length === 0) {
    return <UploadPage />;
  }

  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="artists" element={<Artists />} />
          <Route path="artist/:name" element={<ArtistDetail />} />
          <Route path="track/:artist/:name" element={<TrackDetail />} />
          <Route path="tracks" element={<Tracks />} />
          <Route path="podcasts" element={<Podcasts />} />
          <Route path="habits" element={<Habits />} />
          <Route path="raw" element={<RawData />} />
        </Route>
      </Routes>
    </HashRouter>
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
