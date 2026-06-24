import { Link, useLocation } from 'react-router-dom';

const LINKS = [
  { to: '/',          label: 'Home',      icon: '🏠' },
  { to: '/read',      label: 'Read',      icon: '📖' },
  { to: '/memorize',  label: 'Memorize',  icon: '🧠' },
  { to: '/search-quran', label: 'Search', icon: '🔍' },
  { to: '/voice',     label: 'Recite',    icon: '🎙️' },
  { to: '/prayer',    label: 'Prayer',    icon: '🕌' },
  { to: '/bookmarks', label: 'Saved',     icon: '🔖' },
  { to: '/chat',      label: 'AI Chat',   icon: '🤖' },
];

export default function Navbar() {
  const { pathname } = useLocation();

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-[#0a1410]/95 backdrop-blur border-b border-[#2d5a3d]/50">
      <div className="max-w-7xl mx-auto px-3 flex items-center justify-between h-13">
        <Link to="/" className="flex items-center gap-1.5 text-emerald-400 font-bold text-base shrink-0 mr-3">
          <span className="text-xl">☽</span>
          <span className="hidden sm:inline">QuranAI</span>
        </Link>
        <div className="flex gap-0.5 overflow-x-auto scrollbar-none py-2">
          {LINKS.map(l => {
            const active = pathname === l.to || (l.to !== '/' && pathname.startsWith(l.to));
            return (
              <Link
                key={l.to}
                to={l.to}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
                  active
                    ? 'bg-emerald-600 text-white'
                    : 'text-gray-400 hover:text-white hover:bg-white/10'
                }`}
              >
                <span>{l.icon}</span>
                <span className="hidden md:inline">{l.label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
