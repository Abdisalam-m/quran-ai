import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import ReadPage from './pages/ReadPage';
import VoicePage from './pages/VoicePage';
import ChatPage from './pages/ChatPage';
import SearchPage from './pages/SearchPage';
import BookmarksPage from './pages/BookmarksPage';
import PrayerPage from './pages/PrayerPage';
import MemorizePage from './pages/MemorizePage';

export default function App() {
  return (
    <BrowserRouter>
      <Navbar />
      <Routes>
        <Route path="/"               element={<Home />} />
        <Route path="/read"           element={<ReadPage />} />
        <Route path="/read/:surahId"  element={<ReadPage />} />
        <Route path="/memorize"       element={<MemorizePage />} />
        <Route path="/memorize/:surahId" element={<MemorizePage />} />
        <Route path="/search-quran"   element={<SearchPage />} />
        <Route path="/voice"          element={<VoicePage />} />
        <Route path="/prayer"         element={<PrayerPage />} />
        <Route path="/bookmarks"      element={<BookmarksPage />} />
        <Route path="/chat"           element={<ChatPage />} />
      </Routes>
    </BrowserRouter>
  );
}
