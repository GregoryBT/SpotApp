import { useLayoutEffect, useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import GlobalFilters from './GlobalFilters';
import gsap from 'gsap';

export default function Layout() {
  const location = useLocation();
  const mainRef = useRef(null);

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
    <div className="flex min-h-screen bg-[#121212] text-white font-sans overflow-x-hidden">
      <Sidebar />
      <div className="ml-64 flex-1 p-8 pb-20 w-full max-w-[1400px] mx-auto">
        <GlobalFilters hideYear={location.pathname.startsWith('/evolution')} />
        
        <main ref={mainRef} className="w-full">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
