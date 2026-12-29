import React, { useState, useRef, useEffect } from 'react';
import { Theme } from '../types';
import { MoonIcon, SunIcon, SignOutIcon, UserIcon, FileIcon, LockIcon } from './icons';
import { GoogleButton } from './GoogleButton';
import { useAuth } from '../services/auth';
import { useLiquidGlassRefract } from '../services/liquidGlass';

interface HeaderProps {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  onOpenVault: () => void;
  vaultCount: number;
  onOpenByok: () => void;
  byokActive: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  theme,
  setTheme,
  onOpenVault,
  vaultCount,
  onOpenByok,
  byokActive,
}) => {
  const { user, isAuthenticated, isInitializing, signOut } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLDivElement>(null);
  const { enabled: refractEnabled, map: refractMap, scale: refractScale } = useLiquidGlassRefract(pillRef, {
    bezelPx: 14,
    scale: 18,
  });

  // Track scroll position with passive rAF-throttled listener for scroll-reactive Liquid Glass
  useEffect(() => {
    let rafId = 0;
    const syncScroll = () => {
      rafId = 0;
      setIsScrolled(window.scrollY > 8);
    };
    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(syncScroll);
    };
    syncScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  // Close menu when clicking outside or pressing Escape
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMenuOpen(false);
      }
    };

    if (isMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMenuOpen]);

  const spawnFadeVeil = (next: Theme) => {
    const el = document.createElement('div');
    el.className = 'theme-fade-fallback';
    el.style.background = next === 'dark' ? '#0e1014' : '#faf9f5';
    document.body.appendChild(el);
    window.setTimeout(() => el.remove(), 520);
  };

  const handleSetTheme = (next: Theme, event?: React.MouseEvent) => {
    if (next === theme) return;
    const root = document.documentElement;
    if (event) {
      const rect = event.currentTarget.getBoundingClientRect();
      root.style.setProperty('--theme-x', `${rect.left + rect.width / 2}px`);
      root.style.setProperty('--theme-y', `${rect.top + rect.height / 2}px`);
    }
    root.dataset.themeDir = next === 'dark' ? 'to-dark' : 'to-light';

    const apply = () => {
      root.classList.toggle('dark', next === 'dark');
      setTheme(next);
    };

    if ('startViewTransition' in document) {
      const vt = (document as Document & {
        startViewTransition: (cb: () => void) => { finished: Promise<void> };
      }).startViewTransition(apply);
      vt.finished.finally(() => {
        delete root.dataset.themeDir;
      });
    } else {
      spawnFadeVeil(next);
      window.setTimeout(apply, 60);
    }
  };

  const toggleTheme = (event: React.MouseEvent<HTMLButtonElement>) => {
    const next = theme === 'light' ? 'dark' : 'light';
    handleSetTheme(next, event);
  };

  return (
    <>
      {/* Chromium-only SDF rounded-pill bevel displacement filter for optical rim refraction */}
      {refractEnabled && refractMap.href && (
        <svg
          width="0"
          height="0"
          aria-hidden="true"
          style={{ position: 'absolute', pointerEvents: 'none', overflow: 'hidden' }}
        >
          <defs>
            <filter
              id="lg-pill-lens"
              x="0%"
              y="0%"
              width="100%"
              height="100%"
              colorInterpolationFilters="sRGB"
            >
              <feImage
                href={refractMap.href}
                x="0"
                y="0"
                width={refractMap.w}
                height={refractMap.h}
                preserveAspectRatio="none"
                result="dispMap"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="dispMap"
                scale={refractScale}
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          </defs>
        </svg>
      )}

      {/* Two-tier progressive scroll-edge blur veil behind floating header pill */}
      <div
        className="header-blur-veil"
        data-scrolled={isScrolled ? 'true' : 'false'}
        aria-hidden="true"
      >
        <div className="header-blur-step-1" />
        <div className="header-blur-step-2" />
        <div className="header-blur-tint" />
      </div>

      <header className="fixed top-0 inset-x-0 z-50 pt-[max(0.625rem,env(safe-area-inset-top))] px-3 sm:px-6 pointer-events-none">
        <div className="container mx-auto max-w-5xl relative pointer-events-auto" ref={pillRef}>
          {/* Sibling Liquid Glass plane so the account popover is NOT trapped inside a backdrop root */}
          <div
            aria-hidden="true"
            data-scrolled={isScrolled ? 'true' : 'false'}
            className="absolute inset-0 -z-10 rounded-full sm:rounded-2xl liquid-glass liquid-glass-lens pointer-events-none"
          />

          <div className="relative z-10 h-14 sm:h-16 px-3.5 sm:px-6 flex items-center justify-between gap-3">
            {/* Brand */}
            <div className="flex items-center gap-2.5 sm:gap-3 flex-shrink-0 min-w-0">
              <div className="w-8 h-8 sm:w-8.5 sm:h-8.5 rounded-xl bg-stone-900 dark:bg-stone-950 border border-amber-500/35 flex items-center justify-center shadow-xs ring-1 ring-black/10 dark:ring-white/5 transition-transform duration-200 hover:scale-105 select-none flex-shrink-0">
                <span className="font-serif font-bold text-xs sm:text-[13.5px] tracking-tight leading-none flex items-center">
                  <span className="text-stone-50">C</span>
                  <span className="text-amber-500">C</span>
                </span>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                <span className="text-sm sm:text-base font-bold tracking-tight text-stone-900 dark:text-stone-50 truncate">
                  CoverCraft
                </span>
                <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded-full text-[9.5px] font-mono uppercase tracking-wider bg-white/45 dark:bg-white/8 text-stone-600 dark:text-stone-300 border border-black/8 dark:border-white/12">
                  STUDIO
                </span>
              </div>
            </div>

            {/* Controls: Dynamic Theme Switch + Unified Avatar Menu */}
            <div className="flex items-center gap-2 sm:gap-2.5 relative" ref={menuRef}>
              {/* Dynamic Sliding Pill Theme Toggle (PC & Mobile) */}
              <button
                id="theme-toggle-btn"
                type="button"
                role="switch"
                aria-checked={theme === 'dark'}
                onClick={toggleTheme}
                aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
                title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
                className="relative inline-flex items-center h-8 w-[58px] sm:h-[34px] sm:w-[64px] p-1 rounded-full border transition-all duration-300 focus-ring flex-shrink-0 cursor-pointer select-none active:scale-95
                  bg-stone-200/70 hover:bg-stone-200/90 border-black/10
                  dark:bg-white/[0.08] dark:hover:bg-white/[0.12] dark:border-white/14
                  shadow-[inset_0_1px_2px_rgba(0,0,0,0.08)] dark:shadow-[inset_0_1px_2px_rgba(0,0,0,0.42)]"
              >
                {/* Sliding thumb */}
                <span
                  aria-hidden="true"
                  className={`absolute top-1 left-1 w-6 h-6 sm:w-[26px] sm:h-[26px] rounded-full flex items-center justify-center shadow-xs transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                    theme === 'dark'
                      ? 'translate-x-[24px] sm:translate-x-[28px] bg-stone-900 text-amber-300 ring-1 ring-white/15'
                      : 'translate-x-0 bg-white text-amber-600 ring-1 ring-black/8'
                  }`}
                >
                  <SunIcon
                    className={`w-3.5 h-3.5 absolute transition-all duration-300 ${
                      theme === 'light'
                        ? 'opacity-100 rotate-0 scale-100'
                        : 'opacity-0 -rotate-90 scale-50'
                    }`}
                  />
                  <MoonIcon
                    className={`w-3.5 h-3.5 absolute transition-all duration-300 ${
                      theme === 'dark'
                        ? 'opacity-100 rotate-0 scale-100'
                        : 'opacity-0 rotate-90 scale-50'
                    }`}
                  />
                </span>
                {/* Subtle opposite-side ambient icon */}
                <span
                  aria-hidden="true"
                  className={`w-6 h-6 sm:w-[26px] sm:h-[26px] flex items-center justify-center transition-opacity duration-200 ${
                    theme === 'dark' ? 'opacity-45 text-stone-400' : 'opacity-0'
                  }`}
                >
                  <SunIcon className="w-3 h-3" />
                </span>
                <span
                  aria-hidden="true"
                  className={`w-6 h-6 sm:w-[26px] sm:h-[26px] flex items-center justify-center ml-auto transition-opacity duration-200 ${
                    theme === 'light' ? 'opacity-45 text-stone-500' : 'opacity-0'
                  }`}
                >
                  <MoonIcon className="w-3 h-3" />
                </span>
              </button>

              {/* Avatar Circle Button */}
              <button
                id="profile-menu-button"
                type="button"
                onClick={() => setIsMenuOpen((prev) => !prev)}
                aria-expanded={isMenuOpen}
                aria-label="Account and settings menu"
                title={isAuthenticated && user ? user.name : 'Account and settings'}
                className="relative w-9 h-9 rounded-full flex items-center justify-center border transition-all duration-150 focus-ring active:scale-95 select-none cursor-pointer
                  bg-gradient-to-b from-white/75 to-stone-100/60 hover:from-white/90 hover:to-stone-100/80
                  dark:from-white/[0.12] dark:to-white/[0.05] dark:hover:from-white/[0.18] dark:hover:to-white/[0.09]
                  border-black/10 dark:border-white/16
                  shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]
                  hover:border-amber-500/45 dark:hover:border-amber-400/45 hover:shadow-2xs"
              >
                {isInitializing ? (
                  <div className="w-full h-full rounded-full bg-stone-300/60 dark:bg-white/15 animate-pulse" />
                ) : isAuthenticated && user ? (
                  <>
                    {user.picture ? (
                      <img
                        src={user.picture}
                        alt={user.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full rounded-full object-cover select-none"
                      />
                    ) : (
                      <span className="text-xs font-bold text-stone-800 dark:text-stone-100">
                        {user.name.charAt(0).toUpperCase()}
                      </span>
                    )}
                    <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white/90 dark:ring-stone-900/90" />
                  </>
                ) : (
                  <UserIcon className="w-5 h-5 text-stone-700 dark:text-stone-200 transition-colors" />
                )}
              </button>

              {/* Dropdown Popover Card — genuinely blurs live scrolling page behind header */}
              {isMenuOpen && (
                <div
                  role="dialog"
                  aria-label="Account and settings"
                  data-scrolled="true"
                  className="absolute right-0 top-11 mt-1.5 w-[min(19rem,calc(100vw-2rem))] sm:w-84 rounded-2xl liquid-glass shadow-2xl p-4.5 z-50 text-stone-800 dark:text-stone-100 animate-in fade-in zoom-in-95 duration-150"
                >
                  <div className="relative z-10">
                    {/* 1. Account Section */}
                    {isAuthenticated && user ? (
                      <div className="space-y-3 pb-3 border-b border-stone-300/50 dark:border-white/10">
                        <div className="flex items-center gap-3">
                          {user.picture ? (
                            <img
                              src={user.picture}
                              alt={user.name}
                              referrerPolicy="no-referrer"
                              className="w-10 h-10 rounded-full object-cover ring-1 ring-stone-200/80 dark:ring-white/15 select-none flex-shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-stone-900 text-white dark:bg-stone-800 dark:text-stone-100 border border-stone-200/60 dark:border-white/15 flex items-center justify-center font-bold text-sm flex-shrink-0 select-none">
                              {user.name.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-bold text-stone-900 dark:text-stone-50 truncate">
                              {user.name}
                            </div>
                            <div className="text-xs text-stone-500 dark:text-stone-400 truncate">
                              {user.email}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-500/12 border border-emerald-500/25 px-2 py-0.5 rounded-full">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Signed in with Google
                          </span>

                          <button
                            type="button"
                            onClick={() => {
                              signOut();
                              setIsMenuOpen(false);
                            }}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-stone-600 dark:text-stone-300 hover:text-red-600 dark:hover:text-red-400 transition-colors py-1 px-2 rounded-lg hover:bg-white/45 dark:hover:bg-white/10"
                          >
                            <SignOutIcon className="w-3.5 h-3.5" />
                            <span>Sign out</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3 pb-3.5 border-b border-stone-300/50 dark:border-white/10">
                        <div>
                          <h4 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                            Sign in to CoverCraft
                          </h4>
                          <p className="text-xs text-stone-600 dark:text-stone-300 mt-1 leading-relaxed">
                            Sign in with Google to generate cover letters. Your drafts stay saved on this device.
                          </p>
                        </div>

                        <div className="pt-1 flex justify-center">
                          <GoogleButton
                            size="small"
                            fullWidth
                            onSuccess={() => setIsMenuOpen(false)}
                          />
                        </div>
                      </div>
                    )}

                    {/* 2. Workspace Tools */}
                    <div className="py-3.5 space-y-2 border-b border-stone-300/50 dark:border-white/10">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                        Workspace
                      </div>

                      <div className="space-y-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setIsMenuOpen(false);
                            onOpenVault();
                          }}
                          className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left bg-white/42 dark:bg-white/6 hover:bg-white/65 dark:hover:bg-white/12 border border-black/6 dark:border-white/10 transition-colors cursor-pointer"
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <span className="w-8 h-8 rounded-lg bg-white/70 dark:bg-white/10 border border-black/6 dark:border-white/12 flex items-center justify-center flex-shrink-0 text-amber-700 dark:text-amber-400">
                              <FileIcon className="w-4 h-4" />
                            </span>
                            <span className="min-w-0">
                              <span className="block text-xs font-semibold text-stone-900 dark:text-stone-100">
                                Resume Vault
                              </span>
                              <span className="block text-[10.5px] text-stone-500 dark:text-stone-400 truncate">
                                Saved base resumes
                              </span>
                            </span>
                          </span>
                          {vaultCount > 0 && (
                            <span className="font-mono text-[10px] tabular-nums font-bold px-2 py-0.5 rounded-full bg-stone-200/75 dark:bg-white/12 text-stone-700 dark:text-stone-200 flex-shrink-0">
                              {vaultCount}
                            </span>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setIsMenuOpen(false);
                            onOpenByok();
                          }}
                          className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left border transition-colors cursor-pointer ${
                            byokActive
                              ? 'bg-emerald-500/12 hover:bg-emerald-500/18 border-emerald-500/25'
                              : 'bg-white/42 dark:bg-white/6 hover:bg-white/65 dark:hover:bg-white/12 border-black/6 dark:border-white/10'
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`w-8 h-8 rounded-lg border flex items-center justify-center flex-shrink-0 ${
                                byokActive
                                  ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                                  : 'bg-white/70 dark:bg-white/10 border-black/6 dark:border-white/12 text-stone-700 dark:text-stone-200'
                              }`}
                            >
                              <LockIcon className="w-4 h-4" />
                            </span>
                            <span className="min-w-0">
                              <span className="block text-xs font-semibold text-stone-900 dark:text-stone-100">
                                Custom API Key
                              </span>
                              <span className="block text-[10.5px] text-stone-500 dark:text-stone-400 truncate">
                                Optional · Use your own key
                              </span>
                            </span>
                          </span>
                          {byokActive && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full flex-shrink-0 bg-emerald-500/18 text-emerald-800 dark:text-emerald-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              Active
                            </span>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* 3. Theme & Appearance Section */}
                    <div className="pt-3.5 space-y-2">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                        Appearance
                      </div>

                      <div className="relative grid grid-cols-2 p-1 rounded-xl bg-stone-200/55 dark:bg-white/[0.06] border border-black/6 dark:border-white/10">
                        {/* Sliding active indicator */}
                        <span
                          aria-hidden="true"
                          className={`absolute top-1 bottom-1 w-[calc(50%-0.25rem)] rounded-lg shadow-xs transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                            theme === 'dark'
                              ? 'translate-x-[calc(100%)] left-1 bg-stone-900/95 ring-1 ring-white/12'
                              : 'translate-x-0 left-1 bg-white/95 ring-1 ring-black/6'
                          }`}
                        />
                        <button
                          type="button"
                          onClick={(e) => handleSetTheme('light', e)}
                          className={`relative z-10 inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs transition-colors duration-200 select-none cursor-pointer
                            ${
                              theme === 'light'
                                ? 'text-stone-900 font-bold'
                                : 'text-stone-600 dark:text-stone-400 font-semibold hover:text-stone-900 dark:hover:text-stone-200'
                            }`}
                        >
                          <SunIcon className={`w-3.5 h-3.5 transition-transform duration-300 ${theme === 'light' ? 'text-amber-600 scale-105' : 'text-stone-400'}`} />
                          <span>Light</span>
                        </button>

                        <button
                          type="button"
                          onClick={(e) => handleSetTheme('dark', e)}
                          className={`relative z-10 inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs transition-colors duration-200 select-none cursor-pointer
                            ${
                              theme === 'dark'
                                ? 'text-stone-50 font-bold'
                                : 'text-stone-600 dark:text-stone-400 font-semibold hover:text-stone-900 dark:hover:text-stone-200'
                            }`}
                        >
                          <MoonIcon className={`w-3.5 h-3.5 transition-transform duration-300 ${theme === 'dark' ? 'text-amber-300 scale-105' : 'text-stone-500'}`} />
                          <span>Dark</span>
                        </button>
                      </div>
                    </div>

                    {/* 4. Keyboard Shortcuts Cheat Sheet (desktop) */}
                    <div className="hidden sm:block pt-3.5 mt-3.5 border-t border-stone-300/50 dark:border-white/10 space-y-1.5">
                      <div className="text-[10.5px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                        Shortcuts
                      </div>
                      <div className="space-y-1 text-[11px] text-stone-600 dark:text-stone-300">
                        <div className="flex items-center justify-between gap-2">
                          <span>Generate letter</span>
                          <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded-md bg-white/50 dark:bg-white/10 border border-black/8 dark:border-white/15">
                            ⌘ / Ctrl + Enter
                          </kbd>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span>Save draft</span>
                          <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded-md bg-white/50 dark:bg-white/10 border border-black/8 dark:border-white/15">
                            ⌘ / Ctrl + S
                          </kbd>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span>Close popup / Exit Focus View</span>
                          <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded-md bg-white/50 dark:bg-white/10 border border-black/8 dark:border-white/15">
                            Esc
                          </kbd>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>
    </>
  );
};
