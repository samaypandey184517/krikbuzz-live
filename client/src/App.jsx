import { BrowserRouter, Route, Routes } from 'react-router-dom';
import Navbar from './components/layout/Navbar.jsx';
import Footer from './components/layout/Footer.jsx';
import HomePage from './pages/HomePage.jsx';
import MatchCentrePage from './pages/MatchCentrePage.jsx';
import LeaderboardPage from './pages/LeaderboardPage.jsx';
import CommunityPage from './pages/CommunityPage.jsx';
import PlaceholderPage from './pages/PlaceholderPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

function App() {
  return (
    <BrowserRouter>
      <div className="flex min-h-screen flex-col bg-navy-950 text-slate-100">
        <Navbar />
        <div className="flex-1">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route
              path="/matches"
              element={
                <PlaceholderPage
                  upcomingPhase="Coming in Phase 2C"
                  title="Matches Directory"
                  description="The full searchable matches page will be expanded with live backend feeds. For now, browse and filter all demo matches directly from the Home dashboard."
                />
              }
            />
            <Route path="/matches/:matchId" element={<MatchCentrePage />} />
            <Route path="/leaderboard" element={<LeaderboardPage />} />
            <Route path="/community" element={<CommunityPage />} />
            <Route
              path="/login"
              element={
                <PlaceholderPage
                  upcomingPhase="Coming in Phase 2E"
                  title="Login & Profile"
                  description="Fan and Admin authentication forms (JWT + bcrypt) will be built in Phase 2E and wired to the backend in Phase 9."
                />
              }
            />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </div>
        <Footer />
      </div>
    </BrowserRouter>
  );
}

export default App;
