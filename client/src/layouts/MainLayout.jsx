import { Outlet } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import TawkChat from '../components/chat/TawkChat';

const MainLayout = () => {
  return (
    <div className="min-h-screen flex flex-col bg-obsidian-900 relative">
      {/* Ambient glow orbs — fixed so they don't cause scroll */}
      <div
        className="glow-orb w-[600px] h-[600px] bg-gold-500/10 top-20 -left-40 fixed"
        aria-hidden="true"
      />
      <div
        className="glow-orb w-[500px] h-[500px] bg-champagne-500/8 top-1/3 -right-40 fixed"
        aria-hidden="true"
      />
      <div
        className="glow-orb w-[700px] h-[700px] bg-gold-600/5 bottom-0 left-1/3 fixed"
        aria-hidden="true"
      />

      <div className="relative z-10 flex flex-col min-h-screen">
        {/* Fixed Navbar */}
        <Navbar />

        {/* Main — padding-top compensates for fixed Navbar height */}
        <main className="flex-grow pt-[104px] lg:pt-[116px]">
          <Outlet />
        </main>

        <Footer />
      </div>

      {/* AI Chatbot widget */}
      <TawkChat />
    </div>
  );
};

export default MainLayout;