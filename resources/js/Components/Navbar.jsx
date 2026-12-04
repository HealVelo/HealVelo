import { useState, useEffect, useLayoutEffect, useCallback, useRef } from 'react';
import { Link, usePage, router } from '@inertiajs/react';
import {
  LayoutGrid,
  Users,
  Activity,
  TrendingUp,
  User,
  Settings,
  LogOut,
  Menu,
  X,
  Smartphone,
  Database,
  Tags,
  SlidersHorizontal,
} from 'lucide-react';

const NAV_ITEMS = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutGrid },
  { label: 'Patients', href: '/patients', icon: Users },
  { label: 'Physio Kit', href: '/physio-kit', icon: Activity },
  { label: 'Progress Tracking', href: '/progress-tracking', icon: TrendingUp },
  { label: 'Profile', href: '/profile', icon: User },
  { label: 'Settings', href: '/settings', icon: Settings },
];

const MOBILE_PRIMARY = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutGrid },
  { label: 'Pasien', href: '/patients', icon: Users },
  { label: 'Physio Kit', href: '/physio-kit', icon: Activity },
  { label: 'Progres', href: '/progress-tracking', icon: TrendingUp },
];

function useLiquidIndicator(containerRef, activeKey, storageKey) {
  const [position, setPosition] = useState(() => {
    if (typeof window === 'undefined') return null;
    const previous = window.__easyFisioLiquidPositions?.[storageKey];
    return previous && previous.activeKey !== activeKey ? previous.position : null;
  });
  const positionRef = useRef(position);
  positionRef.current = position;

  const measure = useCallback(() => {
    const container = containerRef.current;
    if (!container || !activeKey) {
      setPosition(null);
      return;
    }

    const activeItem = [...container.querySelectorAll('[data-liquid-item]')]
      .find((item) => item.dataset.liquidItem === activeKey);
    if (!activeItem) {
      setPosition(null);
      return;
    }

    const containerRect = container.getBoundingClientRect();
    const itemRect = activeItem.getBoundingClientRect();
    if (itemRect.width === 0 || itemRect.height === 0) return;

    const nextPosition = {
      left: itemRect.left - containerRect.left,
      top: itemRect.top - containerRect.top,
      width: itemRect.width,
      height: itemRect.height,
    };
    setPosition(nextPosition);
    window.__easyFisioLiquidPositions = window.__easyFisioLiquidPositions || {};
    window.__easyFisioLiquidPositions[storageKey] = { activeKey, position: nextPosition };
  }, [activeKey, containerRef, storageKey]);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    let firstFrame;
    let secondFrame;
    let observer = null;
    const observeLayout = () => {
      observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
      observer?.observe(container);
      container.querySelectorAll('[data-liquid-item]').forEach((item) => observer?.observe(item));
      window.addEventListener('resize', measure);
    };

    if (positionRef.current) {
      firstFrame = window.requestAnimationFrame(() => {
        secondFrame = window.requestAnimationFrame(() => {
          measure();
          observeLayout();
        });
      });
    } else {
      measure();
      observeLayout();
    }

    return () => {
      window.cancelAnimationFrame(firstFrame);
      window.cancelAnimationFrame(secondFrame);
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [containerRef, measure]);

  return position;
}

function LiquidIndicator({ position }) {
  if (!position) return null;

  return (
    <span
      aria-hidden="true"
      className="liquid-glass-indicator"
      style={{
        left: position.left,
        top: position.top,
        width: position.width,
        height: position.height,
      }}
    />
  );
}

function performLogout() {
  try {
    Object.keys(localStorage)
      .filter((key) => key.startsWith('healvelo_assessment_draft_'))
      .forEach((key) => localStorage.removeItem(key));
  } catch (e) {
    // Abaikan jika akses storage dibatasi browser
  }
  router.post('/logout');
}

export default function Navbar() {
  const { url, props } = usePage();
  const authUser = props.auth?.user;
  const [accountSheetOpen, setAccountSheetOpen] = useState(false);
  const canManageRag = ['admin', 'supervisor'].includes(authUser?.role);
  const navItems = [
    ...NAV_ITEMS,
    ...(canManageRag
      ? [
          { label: 'Dashboard RAG', href: '/supervisor/rag', icon: Database },
          { label: 'Kategori Dokumen', href: '/supervisor/rag/categories', icon: Tags },
          { label: 'Personalisasi Chatbot', href: '/supervisor/rag/personalization', icon: SlidersHorizontal },
        ]
      : []),
  ];

  const isActive = (href) => url === href || url.startsWith(href + '/');
  const isRagActive = (href) => (href === '/supervisor/rag' ? url === href : isActive(href));
  const isAccountActive = isActive('/profile') || isActive('/settings') || isActive('/pengaturan/perangkat');
  const activeDesktopHref = navItems.find(({ href }) =>
    canManageRag && href.startsWith('/supervisor/rag') ? isRagActive(href) : isActive(href)
  )?.href;
  const activeMobileHref = MOBILE_PRIMARY.find(({ href }) => isActive(href))?.href
    || (isAccountActive || accountSheetOpen ? 'account' : null);
  const desktopNavRef = useRef(null);
  const mobileNavRef = useRef(null);
  const desktopIndicator = useLiquidIndicator(desktopNavRef, activeDesktopHref, 'desktop');
  const mobileIndicator = useLiquidIndicator(mobileNavRef, activeMobileHref, 'mobile');

  useEffect(() => {
    setAccountSheetOpen(false);
  }, [url]);

  return (
    <>
      {/* Sidebar Desktop Liquid Glass */}
      <aside className="glass-nav-rail sticky top-0 hidden h-screen w-60 shrink-0 flex-col justify-between border-r px-3.5 py-5 md:flex print:hidden">
        <div>
          <div className="mb-6 flex items-center gap-3 px-2">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-blue-600 text-white">
              <Activity size={18} strokeWidth={2.2} aria-hidden="true" />
            </div>
            <span className="text-base font-bold tracking-tight" aria-label="Easy Fisio">
              <span className="text-[#00B7F5]">Easy</span>{' '}
              <span className="text-blue-950">Fisio</span>
            </span>
          </div>

          <nav ref={desktopNavRef} className="relative isolate flex flex-col gap-1" aria-label="Navigasi utama">
            <LiquidIndicator position={desktopIndicator} />
            {navItems.map(({ label, href, icon: Icon }) => {
              const active = canManageRag && href.startsWith('/supervisor/rag') ? isRagActive(href) : isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  data-liquid-item={href}
                  aria-current={active ? 'page' : undefined}
                  className={`relative z-10 flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold transition-colors duration-300 ${
                    active
                      ? 'text-blue-950'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center">
                    <Icon size={17} strokeWidth={active ? 2.2 : 1.9} aria-hidden="true" />
                  </span>
                  <span className="truncate">{label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-slate-200 pt-3 space-y-2">
          {authUser && (
            <Link
              href="/profile"
              className="flex items-center gap-2.5 rounded-md px-2.5 py-2 hover:bg-slate-50 transition-colors"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-slate-100 text-xs font-bold text-slate-700">
                {(authUser.name || 'U').substring(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-slate-900">{authUser.name}</p>
                <p className="text-[11px] text-slate-500 capitalize">
                  {authUser.role === 'admin' ? 'Admin' : authUser.role === 'supervisor' ? 'Supervisor' : 'Mahasiswa'}
                </p>
              </div>
            </Link>
          )}

          <button
            type="button"
            onClick={performLogout}
            className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
          >
            <span className="flex h-5 w-5 shrink-0 items-center justify-center">
              <LogOut size={16} strokeWidth={2} aria-hidden="true" />
            </span>
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Top Bar Mobile Liquid Glass */}
      <header className="glass-nav-top sticky top-0 z-40 flex h-14 items-center justify-between border-b px-4 md:hidden print:hidden">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-blue-600 text-white">
            <Activity size={16} strokeWidth={2.2} aria-hidden="true" />
          </div>
          <span className="text-sm font-bold tracking-tight" aria-label="Easy Fisio">
            <span className="text-[#00B7F5]">Easy</span>{' '}
            <span className="text-blue-950">Fisio</span>
          </span>
        </Link>

        <button
          type="button"
          onClick={() => setAccountSheetOpen((v) => !v)}
          aria-expanded={accountSheetOpen}
          aria-label="Menu akun"
          className="flex h-10 w-10 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
        >
          {accountSheetOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
        </button>
      </header>

      {/* Drawer Akun Mobile (Profile, Settings, Perangkat, Keluar) */}
      {accountSheetOpen && (
        <div className="fixed inset-0 z-50 md:hidden print:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setAccountSheetOpen(false)}
            aria-hidden="true"
          />
          <div className="glass-nav-drawer fixed inset-x-0 bottom-16 mx-3 rounded-2xl border p-2 shadow-xl">
            {authUser && (
              <div className="border-b border-slate-100 px-3 py-2.5 mb-1">
                <p className="text-xs font-bold text-slate-900 truncate">{authUser.name}</p>
                <p className="text-[11px] text-slate-500 capitalize">
                  {authUser.role === 'admin' ? 'Admin' : authUser.role === 'supervisor' ? 'Supervisor' : 'Mahasiswa'}
                </p>
              </div>
            )}
            {canManageRag && (
              <>
                {[
                  { label: 'Dashboard RAG', href: '/supervisor/rag', icon: Database },
                  { label: 'Kategori Dokumen', href: '/supervisor/rag/categories', icon: Tags },
                  { label: 'Personalisasi Chatbot', href: '/supervisor/rag/personalization', icon: SlidersHorizontal },
                ].map(({ label, href, icon: Icon }) => (
                  <Link key={href} href={href} className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-xs font-semibold ${isRagActive(href) ? 'bg-blue-50 text-blue-700' : 'text-slate-700 hover:bg-slate-50'}`}>
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center"><Icon size={16} aria-hidden="true" /></span>
                    <span>{label}</span>
                  </Link>
                ))}
              </>
            )}
            <Link
              href="/profile"
              className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-xs font-semibold ${
                isActive('/profile') ? 'bg-blue-50 text-blue-700' : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span className="flex h-5 w-5 shrink-0 items-center justify-center">
                <User size={16} aria-hidden="true" />
              </span>
              <span>Profile</span>
            </Link>
            <Link
              href="/settings"
              className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-xs font-semibold ${
                isActive('/settings') ? 'bg-blue-50 text-blue-700' : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span className="flex h-5 w-5 shrink-0 items-center justify-center">
                <Settings size={16} aria-hidden="true" />
              </span>
              <span>Settings</span>
            </Link>
            <a
              href="/pengaturan/perangkat"
              className="flex items-center gap-3 rounded-md px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <span className="flex h-5 w-5 shrink-0 items-center justify-center">
                <Smartphone size={16} aria-hidden="true" />
              </span>
              <span>Kelola Perangkat</span>
            </a>
            <button
              type="button"
              onClick={performLogout}
              className="mt-1 flex w-full items-center gap-3 rounded-md border-t border-slate-100 px-3 py-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
            >
              <span className="flex h-5 w-5 shrink-0 items-center justify-center">
                <LogOut size={16} aria-hidden="true" />
              </span>
              <span>Keluar</span>
            </button>
          </div>
        </div>
      )}

      {/* Fixed Bottom Nav Mobile Solid */}
      <nav
        aria-label="Navigasi bawah"
        className="glass-nav-dock fixed bottom-0 inset-x-0 z-40 border-t px-1 py-1 md:hidden print:hidden"
      >
        <div ref={mobileNavRef} className="relative isolate grid grid-cols-5 gap-1">
          <LiquidIndicator position={mobileIndicator} />
          {MOBILE_PRIMARY.map(({ label, href, icon: Icon }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                data-liquid-item={href}
                aria-current={active ? 'page' : undefined}
                className={`relative z-10 flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 transition-colors duration-300 ${
                  active ? 'text-blue-950' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <span className="flex h-5 w-5 items-center justify-center">
                  <Icon size={17} strokeWidth={active ? 2.2 : 1.9} aria-hidden="true" />
                </span>
                <span className="text-[10px] font-semibold truncate max-w-full">{label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setAccountSheetOpen((v) => !v)}
            data-liquid-item="account"
            aria-current={isAccountActive ? 'page' : undefined}
            className={`relative z-10 flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 transition-colors duration-300 ${
              isAccountActive || accountSheetOpen
                ? 'text-blue-950'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <span className="flex h-5 w-5 items-center justify-center">
              <User size={17} strokeWidth={isAccountActive ? 2.2 : 1.9} aria-hidden="true" />
            </span>
            <span className="text-[10px] font-semibold">Akun</span>
          </button>
        </div>
      </nav>
    </>
  );
}
