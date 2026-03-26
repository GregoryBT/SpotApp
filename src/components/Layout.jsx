import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import GlobalFilters from './GlobalFilters';
import { AnimatePresence, motion } from 'framer-motion';

export default function Layout() {
  const location = useLocation();

  return (
    <div className="flex min-h-screen bg-[#121212] text-white font-sans overflow-x-hidden">
      <Sidebar />
      <div className="ml-64 flex-1 p-8 pb-20 w-full max-w-[1400px] mx-auto">
        <GlobalFilters />
        
        <AnimatePresence mode="wait">
          <motion.main
            key={location.pathname}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.2 }}
            className="w-full"
          >
            <Outlet />
          </motion.main>
        </AnimatePresence>
      </div>
    </div>
  );
}
