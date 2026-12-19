import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { Activity, BookOpen, CalendarDays, CheckCheck, CircleHelp, LayoutDashboard, LogOut, MapPin, Menu, X } from "lucide-react";
import { api, getErrorMessage } from "./api.js";
import { AccountPage } from "./pages/AccountPage.jsx";
import { DashboardPage } from "./pages/DashboardPage.jsx";
import { ProgressPage } from "./pages/ProgressPage.jsx";
import { SyllabusPage } from "./pages/SyllabusPage.jsx";
import { TasksPage } from "./pages/TasksPage.jsx";
import { ErrorState, LoadingState } from "./components.jsx";

const navigation = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/syllabus", label: "My syllabus", icon: BookOpen },
  { to: "/tasks", label: "Daily tasks", icon: CheckCheck },
  { to: "/progress", label: "Progress", icon: Activity }
];

function App() {
  const [user, setUser] = useState(null);
  const [authStatus, setAuthStatus] = useState("loading");
  const [authError, setAuthError] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const loadSession = useCallback(async () => {
    setAuthStatus("loading");
    setAuthError("");
    try {
      const result = await api("/auth/me");
      setUser(result.user);
      setAuthStatus("signed-in");
    } catch (error) {
      if (error.status === 401) {
        setUser(null);
        setAuthStatus("signed-out");
      } else {
        setAuthError(
          error.status === 0
            ? "Couldn't reach PlaceTrack. Start the backend and check its MongoDB connection."
            : getErrorMessage(error)
        );
        setAuthStatus("error");
      }
    }
  }, []);

  useEffect(() => { loadSession(); }, [loadSession]);
  useEffect(() => { setMobileMenuOpen(false); }, [location.pathname]);
  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
      setAuthStatus("signed-out");
      navigate("/account", { replace: true });
    };
    window.addEventListener("placetrack:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("placetrack:unauthorized", handleUnauthorized);
  }, [navigate]);

  const signOut = async () => {
    try {
      await api("/auth/logout", { method: "POST" });
      setUser(null);
      setAuthStatus("signed-out");
      navigate("/account", { replace: true });
    } catch (error) {
      setAuthError(getErrorMessage(error));
    }
  };

  if (authStatus === "loading") return <div className="app-loading"><LoadingState /></div>;
  if (authStatus === "error") {
    return (
      <Routes>
        <Route
          path="/account"
          element={
            <AccountPage
              serviceError={authError}
              onRetry={loadSession}
              onAuthenticated={(signedInUser) => { setUser(signedInUser); setAuthStatus("signed-in"); }}
            />
          }
        />
        <Route path="*" element={<Navigate to="/account" replace />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route
        path="/account"
        element={user ? <AccountRedirect /> : <AccountPage onAuthenticated={(signedInUser) => { setUser(signedInUser); setAuthStatus("signed-in"); }} />}
      />
      <Route
        path="*"
        element={
          user ? (
            <AppShell
              user={user}
              onSignOut={signOut}
              mobileMenuOpen={mobileMenuOpen}
              setMobileMenuOpen={setMobileMenuOpen}
            />
          ) : (
            <Navigate to="/account" replace state={{ from: location.pathname }} />
          )
        }
      />
    </Routes>
  );
}

function AccountRedirect() {
  const [destination, setDestination] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    resolveLanding(setDestination, setError);
  }, []);
  if (error) return <div className="app-loading"><ErrorState message={error} onRetry={() => resolveLanding(setDestination, setError)} /></div>;
  return destination ? <Navigate to={destination} replace /> : <div className="app-loading"><LoadingState /></div>;
}

async function resolveLanding(setDestination, setError) {
  setError("");
  try {
    const result = await api("/dashboard");
    setDestination(result.hasPlan ? "/dashboard" : "/syllabus");
  } catch (requestError) {
    setError(getErrorMessage(requestError));
  }
}

function LandingRedirect() {
  const [destination, setDestination] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => { resolveLanding(setDestination, setError); }, []);
  if (error) return <ErrorState message={error} onRetry={() => resolveLanding(setDestination, setError)} />;
  return destination ? <Navigate to={destination} replace /> : <LoadingState />;
}

function AppShell({ user, onSignOut, mobileMenuOpen, setMobileMenuOpen }) {
  const location = useLocation();
  const pageInfo = useMemo(() => ({
    "/dashboard": ["Your workspace", "A little progress adds up."],
    "/syllabus": ["Build your rhythm", "A clear plan starts with the next step."],
    "/tasks": ["Your daily focus", "Steady progress, one task at a time."],
    "/progress": ["Look how far you’ve come", "Your effort, made visible."]
  }[location.pathname] || ["PlaceTrack", "Make progress, one task at a time."]), [location.pathname]);
  const initials = user.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();

  return (
    <div className="app-shell">
      <button className="mobile-menu-scrim" aria-label="Close navigation" onClick={() => setMobileMenuOpen(false)} hidden={!mobileMenuOpen} />
      <aside className={`sidebar ${mobileMenuOpen ? "sidebar-open" : ""}`}>
        <Link to="/dashboard" className="brand">
          <span className="brand-mark"><MapPin size={19} fill="currentColor" strokeWidth={2.5} /></span>
          <span>place<span>track</span><small>PLACEMENT PREP, MADE PERSONAL</small></span>
        </Link>
        <div className="sidebar-label">YOUR SPACE</div>
        <nav className="main-nav" aria-label="Main navigation">
          {navigation.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `nav-link ${isActive ? "nav-link-active" : ""}`}>
              <Icon size={18} strokeWidth={1.9} /><span>{label}</span>
              {to === "/tasks" && <span className="nav-dot" />}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-note"><CircleHelp size={17} /><div><strong>Small steps count.</strong><span>Your plan adapts to your pace.</span></div></div>
          <div className="profile-card">
            <div className="avatar">{initials}</div>
            <div className="profile-copy"><strong>{user.name}</strong><span>Student account</span></div>
            <button className="icon-button signout-button" onClick={onSignOut} aria-label="Sign out" title="Sign out"><LogOut size={17} /></button>
          </div>
        </div>
      </aside>
      <main className="main-area">
        <header className="topbar">
          <button className="icon-button mobile-nav-toggle" aria-label={mobileMenuOpen ? "Close menu" : "Open menu"} onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <div className="topbar-heading"><strong>{pageInfo[0]}</strong><span>{pageInfo[1]}</span></div>
          <div className="topbar-right">
            <span className="today-label"><CalendarDays size={15} /> <TodayLabel /></span>
            <div className="avatar avatar-small">{initials}</div>
          </div>
        </header>
        <div className="page-content">
          <Routes>
            <Route path="/" element={<LandingRedirect />} />
            <Route path="/dashboard" element={<DashboardPage user={user} />} />
            <Route path="/syllabus" element={<SyllabusPage />} />
            <Route path="/tasks" element={<TasksPage />} />
            <Route path="/progress" element={<ProgressPage />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </div>
        <footer className="app-footer"><span>PlaceTrack</span><span>Built for your next opportunity <span className="footer-heart">✳</span></span></footer>
      </main>
    </div>
  );
}

function TodayLabel() {
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date());
}

export default App;
