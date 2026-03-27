import { useLayoutEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import GlobalFilters from './GlobalFilters';
import gsap from 'gsap';

export default function Layout() {
  const location = useLocation();
  const mainRef = useRef(null);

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
        <GlobalFilters />
        
        <main ref={mainRef} className="w-full">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
