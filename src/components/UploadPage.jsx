import { useRef, useLayoutEffect } from 'react';
import { useData } from '../context/DataContext';
import { UploadCloud, Music, FileJson } from 'lucide-react';
import gsap from 'gsap';

export default function UploadPage() {
  const { loadFiles, isLoading } = useData();
  const fileInputRef = useRef(null);
  const containerRef = useRef(null);

  useLayoutEffect(() => {
    if (containerRef.current) {
      gsap.fromTo(containerRef.current, 
        { opacity: 0, y: 30 }, 
        { opacity: 1, y: 0, duration: 0.6, ease: "power2.out" }
      );
    }
  }, []);

  const onFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      loadFiles(Array.from(e.target.files));
    }
  };

  return (
    <div className="min-h-screen bg-[#121212] flex flex-col items-center justify-center p-6 text-white text-center font-sans overflow-hidden relative">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#1DB954] blur-[150px] opacity-10 pointer-events-none rounded-full"></div>

      <div ref={containerRef} className="max-w-2xl z-10 w-full">
        <div className="w-20 h-20 bg-[#1DB954] rounded-full flex items-center justify-center mx-auto mb-8 shadow-2xl shadow-[#1DB954]/20">
          <Music size={40} className="text-black ml-1" />
        </div>
        
        <h1 className="text-5xl font-black tracking-tight mb-6">SpotApp</h1>
        <p className="text-[#B3B3B3] text-lg mb-12 max-w-lg mx-auto leading-relaxed">
          Analysez vos habitudes d'écoute Spotify. Importez vos fichiers <span className="text-white font-mono bg-[#282828] px-2 py-1 rounded">Streaming_History_Audio.json</span> pour commencer. Aucune donnée n'est envoyée sur internet, tout est traité localement.
        </p>

        <div 
          onClick={() => fileInputRef.current?.click()}
          className="bg-[#181818] border-2 border-dashed border-[#3E3E3E] hover:border-[#1DB954] rounded-2xl p-12 cursor-pointer transition-all group hover:bg-[#282828]/50"
        >
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={onFileChange} 
            multiple 
            accept=".json" 
            className="hidden" 
          />
          
          {isLoading ? (
            <div className="flex flex-col items-center animate-pulse">
              <div className="w-12 h-12 border-4 border-[#1DB954]/30 border-t-[#1DB954] rounded-full animate-spin mb-4"></div>
              <p className="text-xl font-bold text-white">Analyse des fichiers en cours...</p>
              <p className="text-[#B3B3B3] text-sm mt-2">Cela peut prendre quelques secondes pour les gros historiques.</p>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 bg-[#282828] group-hover:bg-[#1DB954]/10 rounded-full flex items-center justify-center mb-6 transition-colors">
                <UploadCloud size={32} className="text-[#B3B3B3] group-hover:text-[#1DB954] transition-colors" />
              </div>
              <h3 className="text-2xl font-bold mb-2">Sélectionner les fichiers JSON</h3>
              <p className="text-[#B3B3B3]">Glissez-déposez ou cliquez pour parcourir</p>
              
              <div className="flex items-center gap-2 mt-8 text-sm text-[#B3B3B3]">
                <FileJson size={16} />
                <span>Accepte plusieurs fichiers simultanément</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
