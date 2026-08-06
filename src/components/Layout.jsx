import { useLayoutEffect, useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';
import Sidebar from './Sidebar';
import GlobalFilters from './GlobalFilters';
import gsap from 'gsap';

export default function Layout() {
  const location = useLocation();
  const mainRef = useRef(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    if (!isMenuOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setIsMenuOpen(false);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [isMenuOpen]);

  useEffect(() => {
    let title = 'SpotApp - Dashboard';
    const path = location.pathname;
    
    if (path.startsWith('/artists')) title = 'SpotApp - Artistes';
    else if (path.startsWith('/tracks')) title = 'SpotApp - Titres';
    else if (path.startsWith('/comparison')) title = 'SpotApp - Comparaison';
    else if (path.startsWith('/evolution')) title = 'SpotApp - Comparaison mensuelle';
    else if (path.startsWith('/podcasts')) title = 'SpotApp - Podcasts';
    else if (path.startsWith('/habits')) title = 'SpotApp - Habitudes';
    else if (path.startsWith('/raw')) title = 'SpotApp - Données brutes';
    else if (path.startsWith('/artist/')) {
      const parts = path.split('/');
      if (parts[2]) title = `SpotApp - ${decodeURIComponent(parts[2])}`;
    }
    else if (path.startsWith('/track/')) {
      const parts = path.split('/');
      if (parts[3]) title = `SpotApp - ${decodeURIComponent(parts[3])}`;
    }

    document.title = title;
  }, [location.pathname]);

  useLayoutEffect(() => {
    if (mainRef.current) {
      gsap.fromTo(mainRef.current, 
        { opacity: 0, y: 15 }, 
        { opacity: 1, y: 0, duration: 0.3, ease: "power2.out" }
      );
    }
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-[#121212] text-white font-sans overflow-x-hidden">
      <Sidebar isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} />
      <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-[#282828] bg-[#121212]/95 px-4 backdrop-blur lg:hidden">
        <button type="button" onClick={() => setIsMenuOpen(true)} className="rounded-lg p-2 text-[#B3B3B3] hover:bg-[#282828] hover:text-white" aria-label="Ouvrir le menu">
          <Menu size={24} />
        </button>
        <img src="/favicon.svg" alt="" className="h-8 w-8" />
        <span className="font-bold">SpotApp</span>
      </header>
      <div className="w-full px-4 pb-16 pt-4 sm:px-6 lg:ml-64 lg:w-[calc(100%-16rem)] lg:px-8 lg:pb-20 lg:pt-8">
        <div className="mx-auto w-full max-w-[1400px]">
        <GlobalFilters hideYear={location.pathname.startsWith('/evolution')} />
        
        <main ref={mainRef} className="w-full">
          <Outlet />
        </main>
        </div>
      </div>
    </div>
  );
}
