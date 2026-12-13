import { useEffect, useState } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import {
  BarChart3,
  BookOpen,
  CloudSun,
  Compass,
  Database,
  FileClock,
  LayoutDashboard,
  LogOut,
  Menu,
  ScanLine,
  Sprout,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import { auth, authFetch, logOut, signInWithGoogle } from './lib/firebase';
import { LandingPage } from './components/LandingPage';
import { FarmerDashboard } from './components/FarmerDashboard';
import { DiseaseDetector } from './components/DiseaseDetector';
import { DiseaseLibrary } from './components/DiseaseLibrary';
import { MyCropsView } from './components/MyCropsView';
import { HistoryAndReports } from './components/HistoryAndReports';
import {
  FarmingAdvisoryView,
  WeatherDashboard,
} from './components/WeatherAndAdvisory';
import { ProfileView } from './components/ProfileView';
import {
  AdminCatalogView,
  AdminDashboardView,
  AdminUsersView,
} from './components/AdminConsole';
import type {
  AppUser,
  DetectionRecord,
  WorkspacePage,
} from './types/krishi';

const PAGE_LABELS: Record<WorkspacePage, string> = {
  dashboard: 'Farmer Dashboard',
  detect: 'Disease Detection',
  history: 'Detection History',
  library: 'Disease Library',
  advisory: 'Farming Advisory',
  weather: 'Weather Dashboard',
  crops: 'My Crops',
  profile: 'Profile',
  'admin-dashboard': 'Admin Dashboard',
  'admin-catalog': 'Crops & Diseases CRUD',
  'admin-users': 'User Management',
};

export default function App() {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [appUser, setAppUser] = useState<AppUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [showLanding, setShowLanding] = useState(true);
  const [activePage, setActivePage] = useState<WorkspacePage>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [selectedDetection, setSelectedDetection] =
    useState<DetectionRecord | null>(null);

  const syncUserProfile = async () => {
    try {
      const res = await authFetch('/api/me');
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Could not load user profile.');
      }
      setAppUser(json.user as AppUser);
      setAuthError(null);
    } catch (err: unknown) {
      setAuthError(
        err instanceof Error ? err.message : 'Unable to sync account.',
      );
    }
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser) {
        await syncUserProfile();
      } else {
        setAppUser(null);
        setShowLanding(true);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const handleSignIn = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
      await syncUserProfile();
      setShowLanding(false);
      setActivePage('dashboard');
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Sign-in was cancelled or blocked.';
      setAuthError(message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await logOut();
    setAppUser(null);
    setShowLanding(true);
    setActivePage('dashboard');
    setMobileNavOpen(false);
  };

  const navigateTo = (page: WorkspacePage) => {
    setActivePage(page);
    setMobileNavOpen(false);
    if (page !== 'history') {
      setSelectedDetection(null);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F7F9F7] flex items-center justify-center">
        <p className="font-display text-lg font-semibold text-[#165B3A]">
          Loading KrishiVision...
        </p>
      </div>
    );
  }

  if (showLanding || !firebaseUser || !appUser) {
    return (
      <LandingPage
        onSignIn={handleSignIn}
        authLoading={authLoading}
        authError={authError}
        isAuthenticated={Boolean(firebaseUser && appUser)}
        onEnterWorkspace={() => setShowLanding(false)}
      />
    );
  }

  const farmerNav: Array<{
    id: WorkspacePage;
    label: string;
    icon: typeof LayoutDashboard;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'detect', label: 'Detect Disease', icon: ScanLine },
    { id: 'crops', label: 'My Crops', icon: Sprout },
    { id: 'history', label: 'Detection History', icon: FileClock },
    { id: 'library', label: 'Disease Library', icon: BookOpen },
    { id: 'advisory', label: 'Farming Advisory', icon: Compass },
    { id: 'weather', label: 'Weather', icon: CloudSun },
    { id: 'profile', label: 'Profile', icon: UserIcon },
  ];

  const adminNav: Array<{
    id: WorkspacePage;
    label: string;
    icon: typeof BarChart3;
  }> = [
    { id: 'admin-dashboard', label: 'Admin Analytics', icon: BarChart3 },
    { id: 'admin-catalog', label: 'Crops & Diseases', icon: Database },
    { id: 'admin-users', label: 'User Accounts', icon: Users },
  ];

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-white border-r border-[#DCE4DD]">
      <div className="h-16 px-5 flex items-center justify-between border-b border-[#DCE4DD]">
        <button
          type="button"
          onClick={() => setShowLanding(true)}
          className="font-display text-lg font-bold tracking-tight text-[#14221B] whitespace-nowrap cursor-pointer"
        >
          KrishiVision
        </button>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 text-[#4F6358] hover:text-[#14221B]"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <div>
          <p className="px-3 text-xs font-medium text-[#4F6358] mb-2">
            Farmer Workspace
          </p>
          <div className="space-y-1">
            {farmerNav.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-[#165B3A] text-white'
                      : 'text-[#4F6358] hover:bg-[#EEF3EE] hover:text-[#14221B]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {appUser.role === 'admin' && (
          <div className="pt-4 border-t border-[#EEF3EE]">
            <p className="px-3 text-xs font-medium text-[#4F6358] mb-2">
              Administration
            </p>
            <div className="space-y-1">
              {adminNav.map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'bg-[#165B3A] text-white'
                        : 'text-[#4F6358] hover:bg-[#EEF3EE] hover:text-[#14221B]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </nav>

      <div className="p-4 border-t border-[#DCE4DD]">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-medium text-[#14221B] truncate">
              {appUser.fullName}
            </p>
            <p className="text-xs text-[#4F6358] capitalize truncate">
              {appUser.role} · {appUser.location || 'India'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            aria-label="Sign out"
            className="p-2 text-[#4F6358] hover:text-[#B91C1C] transition-colors cursor-pointer shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F9F7] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[260px] shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-[270px] max-w-[85vw] h-full">
            <SidebarContent />
          </div>
          <button
            type="button"
            aria-label="Close backdrop"
            onClick={() => setMobileNavOpen(false)}
            className="flex-1 bg-black/40"
          />
        </div>
      )}

      {/* Main Workspace Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur border-b border-[#DCE4DD] px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 text-[#14221B]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-[#4F6358] truncate">
              <span className="hidden sm:inline">KrishiVision / </span>
              <span className="font-medium text-[#14221B]">
                {PAGE_LABELS[activePage]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {activePage !== 'detect' && (
              <button
                type="button"
                onClick={() => navigateTo('detect')}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-[#165B3A] rounded-lg hover:bg-[#11482E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ScanLine className="w-3.5 h-3.5" />
                New Leaf Scan
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 lg:px-8 py-6 lg:py-8">
          {activePage === 'dashboard' && (
            <FarmerDashboard
              farmerName={appUser.fullName}
              onNavigate={navigateTo}
              onSelectDetection={(record) => {
                setSelectedDetection(record);
                setActivePage('history');
              }}
            />
          )}

          {activePage === 'detect' && (
            <DiseaseDetector farmerName={appUser.fullName} />
          )}

          {activePage === 'crops' && <MyCropsView />}

          {activePage === 'history' && (
            <HistoryAndReports
              farmerName={appUser.fullName}
              initialSelected={selectedDetection}
              onClearInitialSelected={() => setSelectedDetection(null)}
            />
          )}

          {activePage === 'library' && <DiseaseLibrary />}

          {activePage === 'advisory' && (
            <FarmingAdvisoryView
              defaultLocation={appUser.location || 'Maharashtra'}
            />
          )}

          {activePage === 'weather' && (
            <WeatherDashboard
              defaultLocation={appUser.location || 'Nashik, Maharashtra'}
            />
          )}

          {activePage === 'profile' && (
            <ProfileView
              user={appUser}
              onUserUpdated={setAppUser}
              onSignOut={handleSignOut}
            />
          )}

          {activePage === 'admin-dashboard' && appUser.role === 'admin' && (
            <AdminDashboardView />
          )}

          {activePage === 'admin-catalog' && appUser.role === 'admin' && (
            <AdminCatalogView />
          )}

          {activePage === 'admin-users' && appUser.role === 'admin' && (
            <AdminUsersView currentUserId={appUser.id} />
          )}
        </main>
      </div>
    </div>
  );
}
