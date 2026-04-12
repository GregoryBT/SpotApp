import { useRef, useLayoutEffect } from 'react';
import { useData } from '../context/DataContext';
import { UploadCloud, Music, FileJson, FileText } from 'lucide-react';
import gsap from 'gsap';

export default function UploadPage() {
  const { loadFiles, loadAppleMusicFiles, isLoading } = useData();
  const fileInputRef = useRef(null);
  const appleMusicInputRef = useRef(null);
  const containerRef = useRef(null);

  useLayoutEffect(() => {
    if (containerRef.current) {
      gsap.fromTo(containerRef.current,
        { opacity: 0, y: 30 },
        { opacity: 1, y: 0, duration: 0.6, ease: "power2.out" }
      );
    }
  }, []);

  const onSpotifyFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      loadFiles(Array.from(e.target.files));
    }
  };

  const onAppleMusicFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      loadAppleMusicFiles(Array.from(e.target.files));
    }
  };

  return (
    <div className="min-h-screen bg-[#121212] flex flex-col items-center justify-center p-6 text-white text-center font-sans overflow-hidden relative">
      {/* Ambient glow Spotify */}
      <div className="absolute top-1/2 left-1/3 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-[#1DB954] blur-[160px] opacity-8 pointer-events-none rounded-full" />
      {/* Ambient glow Apple Music */}
      <div className="absolute top-1/2 right-1/3 translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-[#fc3c44] blur-[160px] opacity-8 pointer-events-none rounded-full" />

      <div ref={containerRef} className="max-w-3xl z-10 w-full">
        {/* Header */}
        <div className="w-20 h-20 bg-gradient-to-br from-[#1DB954] to-[#17a844] rounded-full flex items-center justify-center mx-auto mb-8 shadow-2xl shadow-[#1DB954]/30">
          <Music size={40} className="text-black ml-1" />
        </div>

        <h1 className="text-5xl font-black tracking-tight mb-4">SpotApp</h1>
        <p className="text-[#B3B3B3] text-base mb-12 max-w-lg mx-auto leading-relaxed">
          Analysez vos habitudes d'écoute musicale. Importez votre historique <span className="text-white font-mono bg-[#282828] px-2 py-1 rounded text-sm">Spotify</span> ou <span className="text-white font-mono bg-[#282828] px-2 py-1 rounded text-sm">Apple Music</span>. Tout est traité localement.
        </p>

        {/* Cards grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

          {/* --- Spotify Card --- */}
          <div
            onClick={() => !isLoading && fileInputRef.current?.click()}
            className="bg-[#181818] border-2 border-dashed border-[#3E3E3E] hover:border-[#1DB954] rounded-2xl p-10 cursor-pointer transition-all group hover:bg-[#1DB954]/5"
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={onSpotifyFileChange}
              multiple
              accept=".json"
              className="hidden"
            />

            {isLoading ? (
              <div className="flex flex-col items-center">
                <div className="w-12 h-12 border-4 border-[#1DB954]/30 border-t-[#1DB954] rounded-full animate-spin mb-4" />
                <p className="text-lg font-bold text-white">Analyse en cours…</p>
              </div>
            ) : (
              <div className="flex flex-col items-center">
                {/* Spotify logo badge */}
                <div className="w-14 h-14 bg-[#1DB954] rounded-2xl flex items-center justify-center mb-5 shadow-lg shadow-[#1DB954]/20 group-hover:scale-110 transition-transform">
                  <svg viewBox="0 0 24 24" width="28" height="28" fill="white">
                    <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/>
                  </svg>
                </div>
                <h3 className="text-xl font-bold mb-1">Spotify</h3>
                <p className="text-[#B3B3B3] text-sm mb-5">Historique étendu JSON</p>
                <div className="w-full bg-[#282828] group-hover:bg-[#1DB954]/10 rounded-xl px-4 py-3 flex items-center justify-center gap-2 transition-colors">
                  <UploadCloud size={18} className="text-[#B3B3B3] group-hover:text-[#1DB954] transition-colors" />
                  <span className="text-sm text-[#B3B3B3] group-hover:text-[#1DB954] transition-colors font-medium">Importer les fichiers JSON</span>
                </div>
                <div className="flex items-center gap-1.5 mt-4 text-xs text-[#535353]">
                  <FileJson size={13} />
                  <span>Streaming_History_Audio*.json</span>
                </div>
              </div>
            )}
          </div>

          {/* --- Apple Music Card --- */}
          <div
            onClick={() => !isLoading && appleMusicInputRef.current?.click()}
            className="bg-[#181818] border-2 border-dashed border-[#3E3E3E] hover:border-[#fc3c44] rounded-2xl p-10 cursor-pointer transition-all group hover:bg-[#fc3c44]/5"
          >
            <input
              type="file"
              ref={appleMusicInputRef}
              onChange={onAppleMusicFileChange}
              multiple
              accept=".csv,.json"
              className="hidden"
            />

            {isLoading ? (
              <div className="flex flex-col items-center">
                <div className="w-12 h-12 border-4 border-[#fc3c44]/30 border-t-[#fc3c44] rounded-full animate-spin mb-4" />
                <p className="text-lg font-bold text-white">Analyse en cours…</p>
              </div>
            ) : (
              <div className="flex flex-col items-center">
                {/* Apple Music logo badge */}
                <div className="w-14 h-14 bg-gradient-to-br from-[#fc3c44] to-[#e0263d] rounded-2xl flex items-center justify-center mb-5 shadow-lg shadow-[#fc3c44]/20 group-hover:scale-110 transition-transform">
                  <svg viewBox="0 0 24 24" width="28" height="28" fill="white">
                    <path d="M23.994 6.124a9.23 9.23 0 00-.24-2.19c-.317-1.31-1.062-2.31-2.18-3.043a5.022 5.022 0 00-1.877-.726 10.496 10.496 0 00-1.564-.15c-.04-.003-.083-.01-.124-.013H5.986c-.152.01-.303.017-.455.026C4.786.143 4.043.18 3.34.358 2.004.706 1.02 1.515.432 2.778.184 3.325.05 3.906.03 4.505c-.01.205-.015.41-.02.614v14.342c.01.24.024.48.044.718.1 1.17.513 2.209 1.349 3.064a5.072 5.072 0 003.84 1.585c.255.016.51.02.765.02h12.39c.307 0 .614-.012.92-.032.852-.055 1.672-.26 2.422-.673 1.278-.705 2.085-1.775 2.407-3.2.127-.562.178-1.132.184-1.708V6.124zm-5.85 6.394c-.055.27-.147.525-.27.77-.35.702-.888 1.168-1.638 1.37-.46.126-.927.142-1.397.06-.61-.107-1.128-.38-1.54-.86-.43-.502-.606-1.08-.546-1.733.05-.553.25-1.047.604-1.466.363-.43.818-.695 1.347-.822.556-.134 1.11-.113 1.657.055.128.039.251.086.37.14v-3.86c0-.064-.005-.128-.008-.193l-.02-.22-.017-.194c-.022-.258-.06-.515-.108-.77-.04-.218-.088-.434-.143-.649a4.73 4.73 0 00-.158-.468 3.57 3.57 0 00-.238-.48c-.108-.19-.233-.367-.38-.523a3.02 3.02 0 00-.67-.534 3.63 3.63 0 00-.697-.28 5.122 5.122 0 00-.755-.136 6.867 6.867 0 00-.706-.036h-2.1c-.19 0-.377.008-.565.024-.345.03-.688.086-1.025.175a4.07 4.07 0 00-.974.41 3.22 3.22 0 00-.718.612 2.972 2.972 0 00-.457.79 3.573 3.573 0 00-.187.82 6.33 6.33 0 00-.044.732v8.96c0 .26.01.517.03.774.037.46.127.912.29 1.344.178.467.433.882.78 1.237.335.343.728.6 1.17.78.435.18.888.267 1.35.287.348.015.695.008 1.043.008h2.38c.357 0 .716-.004 1.073-.023.46-.024.908-.1 1.34-.26.53-.198.985-.508 1.36-.92.322-.353.56-.756.718-1.204.15-.43.228-.875.244-1.328.01-.284.005-.568.005-.85v-4.6c0-.2-.007-.4-.015-.598-.02-.508-.076-1.01-.15-1.51-.04-.264-.088-.525-.147-.785z"/>
                  </svg>
                </div>
                <h3 className="text-xl font-bold mb-1">Apple Music</h3>
                <p className="text-[#B3B3B3] text-sm mb-5">Historique d'activité CSV</p>
                <div className="w-full bg-[#282828] group-hover:bg-[#fc3c44]/10 rounded-xl px-4 py-3 flex items-center justify-center gap-2 transition-colors">
                  <UploadCloud size={18} className="text-[#B3B3B3] group-hover:text-[#fc3c44] transition-colors" />
                  <span className="text-sm text-[#B3B3B3] group-hover:text-[#fc3c44] transition-colors font-medium">Importer les fichiers (CSV + JSON)</span>
                </div>
                <div className="flex items-center gap-1.5 mt-4 text-xs text-[#535353] flex-wrap justify-center">
                  <FileText size={13} />
                  <span>Play Activity.csv + Library Tracks.json</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Privacy note */}
        <p className="text-[#535353] text-xs mt-8">🔒 Toutes les données restent sur votre appareil. Aucun envoi sur internet.</p>
      </div>
    </div>
  );
}
