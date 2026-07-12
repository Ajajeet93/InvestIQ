import { useState, useCallback, useEffect } from 'react';
import SideNav from './components/SideNav.jsx';
import TopBar from './components/TopBar.jsx';
import SearchPage from './components/SearchPage.jsx';
import LoadingPage from './components/LoadingPage.jsx';
import ResultPage from './components/ResultPage.jsx';
import SettingsPage from './components/SettingsPage.jsx';
import AuthPage from './components/AuthPage.jsx';
import HistoryPage from './components/HistoryPage.jsx';
import { streamResearch, fetchHistory } from './api.js';
import { mapHistoryEntry } from './utils/historyMapper.js';

export default function App() {
  const [token, setToken]         = useState(localStorage.getItem('investiq_token'));
  const [isGuest, setIsGuest]     = useState(false);
  const [user, setUser]           = useState(() => {
    try { return JSON.parse(localStorage.getItem('investiq_user')); } catch { return null; }
  });

  const [navPage, setNavPage]     = useState('research');
  const [phase, setPhase]         = useState('idle');
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const [query, setQuery]         = useState('');
  const [steps, setSteps]         = useState([]);
  const [streamText, setStreamText] = useState('');
  const [verdict, setVerdict]     = useState(null);
  const [sessionId, setSessionId] = useState(null);
  const [errMsg, setErrMsg]       = useState('');
  const [history, setHistory]     = useState([]);
  const [notifications, setNotifications] = useState([]);

  // Load history on mount or auth
  useEffect(() => {
    if (token) {
      fetchHistory().then(data => {
        setHistory(data.map(mapHistoryEntry));
      });
    }
  }, [token]);

  const handleLogout = () => {
    localStorage.removeItem('investiq_token');
    localStorage.removeItem('investiq_user');
    setToken(null);
    setUser(null);
    setIsGuest(false);
    setHistory([]);
    setPhase('idle');
  };

  const handleSearch = useCallback((companyName, provider = 'groq') => {
    setQuery(companyName);
    setSteps([]);
    setStreamText('');
    setVerdict(null);
    setSessionId(null);
    setErrMsg('');
    setPhase('loading');
    setNavPage('research');

    streamResearch(companyName, provider, (event) => {
      if (event.type === 'session') {
        setSessionId(event.sessionId);
      } else if (event.type === 'step') {
        setSteps((prev) => [...prev, event]);
      } else if (event.type === 'stream') {
        setStreamText((prev) => prev + event.text);
      } else if (event.type === 'verdict') {
        setVerdict(event);
        setPhase('result');
        
        // Add notification
        const notif = {
          id: Date.now(),
          title: `Analysis Complete: ${companyName.toUpperCase()}`,
          message: event.verdict?.summary || 'New research available.',
          time: new Date(),
          read: false
        };
        setNotifications(prev => [notif, ...prev]);

        // Request and send browser notification
        if ("Notification" in window) {
          if (Notification.permission === "granted") {
            new Notification(notif.title, { body: notif.message, icon: '/favicon.ico' });
          } else if (Notification.permission !== "denied") {
            Notification.requestPermission().then(permission => {
              if (permission === "granted") {
                new Notification(notif.title, { body: notif.message, icon: '/favicon.ico' });
              }
            });
          }
        }
        
        if (token) {
          // Add to history and refresh from DB to ensure sync
          fetchHistory().then(data => {
            setHistory(data.map(mapHistoryEntry));
          });
        } else {
          // Guest mode: just keep local state
          setHistory(prev => {
            const newEntry = mapHistoryEntry({
              ticker: event.companyInfo?.ticker || companyName.toUpperCase(),
              company_name: event.companyInfo?.name || companyName,
              confidence: event.verdict?.confidence ? event.verdict.confidence * 10 : 85.0,
              verdict: event.verdict?.verdict?.toUpperCase() || 'INVEST',
              summary: event.verdict?.summary || 'Analysis completed successfully.',
              financial_data: event.financialData || {}
            });
            const filtered = prev.filter(h => h.ticker !== newEntry.ticker);
            return [newEntry, ...filtered];
          });
        }
      } else if (event.type === 'error') {
        setErrMsg(event.message || 'Unknown error');
        setPhase('error');
      }
    });
  }, [token]);

  const handleNewAnalysis = () => {
    setPhase('idle');
    setSteps([]);
    setVerdict(null);
    setErrMsg('');
    setNavPage('research');
  };

  const sidebarW = sidebarOpen ? 240 : 72;

  const statusLabel =
    phase === 'loading' ? 'Agent Active' :
    phase === 'result'  ? 'Analysis Complete' : null;

  const renderContent = () => {
    if (navPage === 'settings') return <SettingsPage onLogout={handleLogout} user={user} isGuest={isGuest} />;
    if (navPage === 'history')  return <HistoryPage history={history} isGuest={isGuest} onRerun={(ticker) => handleSearch(ticker)} />;

    if (phase === 'idle' || phase === 'error')
      return <SearchPage recentAnalyses={history.slice(0, 3)} onSearch={handleSearch} errorMsg={phase === 'error' ? errMsg : ''} />;
    if (phase === 'loading')
      return <LoadingPage query={query} steps={steps} streamText={streamText} />;
    return <ResultPage query={query} verdict={verdict} steps={steps} onNewAnalysis={handleNewAnalysis} sessionId={sessionId} />;
  };

  if (!token && !isGuest) {
    return <AuthPage 
      onAuthSuccess={(t, u) => { setToken(t); setUser(u); setIsGuest(false); }} 
      onGuest={() => setIsGuest(true)}
    />;
  }

  return (
    <div className="flex bg-background text-on-background min-h-screen overflow-hidden">
      <SideNav
        activePage={navPage}
        collapsed={!sidebarOpen}
        onNavigate={(page) => {
          setNavPage(page);
          if (page !== 'research') return;
          if (phase !== 'loading') setPhase('idle');
        }}
        onNewAnalysis={handleNewAnalysis}
        onToggle={() => setSidebarOpen((p) => !p)}
        user={user}
        isGuest={isGuest}
        onLogin={handleLogout}
      />

      <div 
        className="flex-1 flex flex-col h-screen overflow-hidden transition-all duration-300 ease-in-out"
        style={{ marginLeft: sidebarW }}
      >
        <TopBar
          statusLabel={statusLabel}
          onMenuClick={() => setSidebarOpen((p) => !p)}
          onUserClick={() => setNavPage('settings')}
          notifications={notifications}
          onMarkRead={() => setNotifications(prev => prev.map(n => ({ ...n, read: true })))}
        />
        <main className="flex-1 overflow-y-auto bg-background">
          {renderContent()}
        </main>
      </div>
    </div>
  );
}
