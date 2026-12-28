import React, { useState, useEffect, useCallback } from "react";
import { smpApi } from "../store/baseApi";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Menu,
  User,
  LogOut,
  Sun,
  Moon,
  Globe,
  PanelLeftClose,
  PanelLeftOpen,
  Maximize,
  Minimize,
  Users,
  FileText,
  Wallet,
  UserPlus,
  CalendarDays,
  ChevronDown,
  ShieldCheck,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useTheme } from "@/components/theme-provider";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "react-redux";
import { useLogoutMutation } from "@/store/slices/authApi";
import { logOut } from "@/store/authActions";
import * as toast from "@/utils/toast";
import { RootState } from "@/store";
import { selectCurrentUser } from "@/store/slices/authSlice";
import { useGetControlPanelSettingsQuery } from "@/store/slices/controlPanelApi";

interface WaliSantriLayoutProps {
  children: React.ReactNode;
  title: string;
  role: "wali-santri";
}

interface SidebarNavItem {
  title: string;
  href: string;
  icon: React.ReactNode;
}

const getInitials = (name: string): string => {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase() || "WS"
  );
};

const WaliSantriSidebar: React.FC<{
  isCollapsed: boolean;
  onCloseMobile?: () => void;
}> = ({ isCollapsed, onCloseMobile }) => {
  const location = useLocation();
  const { data: settingsResponse } = useGetControlPanelSettingsQuery();
  const settings = settingsResponse?.data;
  const appName = settings?.app_name || "e-Panyeppen";

  const navItems: SidebarNavItem[] = [
    {
      title: "Dashboard",
      href: "/dashboard/wali-santri",
      icon: <LayoutDashboard className="w-4 h-4 shrink-0" />,
    },
    {
      title: "Profile",
      href: "/dashboard/profile",
      icon: <User className="w-4 h-4 shrink-0" />,
    },
    {
      title: "Data Santri",
      href: "/dashboard/wali-santri/data-santri",
      icon: <Users className="w-4 h-4 shrink-0" />,
    },
    {
      title: "Informasi Tagihan",
      href: "/dashboard/wali-santri/tagihan",
      icon: <FileText className="w-4 h-4 shrink-0" />,
    },
    {
      title: "Topup / Transfer Dana",
      href: "/dashboard/wali-santri/transaksi",
      icon: <Wallet className="w-4 h-4 shrink-0" />,
    },
    {
      title: "Pendaftaran Santri Baru",
      href: "/dashboard/wali-santri/pendaftaran-santri",
      icon: <UserPlus className="w-4 h-4 shrink-0" />,
    },
  ];

  return (
    <nav className="flex flex-col h-full bg-white dark:bg-sidebar border-r border-slate-200 dark:border-sidebar-border text-slate-600 dark:text-sidebar-foreground transition-colors duration-200 print:hidden">
      {/* Header Brand */}
      <div
        className={cn(
          "h-16 flex items-center justify-between px-4 border-b border-slate-100 dark:border-sidebar-border shrink-0",
          isCollapsed && "justify-center px-2"
        )}
      >
        <Link
          to="/dashboard/wali-santri"
          onClick={onCloseMobile}
          className="flex items-center gap-3 min-w-0"
        >
          {settings?.app_logo ? (
            <div className="w-10 h-10 rounded-lg bg-[#093c30]/10 dark:bg-white/10 p-1.5 flex items-center justify-center shrink-0">
              <img
                src={`${import.meta.env.VITE_STORAGE_BASE_URL}uploads/logos/small/${settings.app_logo}`}
                alt="App Logo"
                className="h-full w-full object-contain"
              />
            </div>
          ) : (
            <div className="w-10 h-10 rounded-lg bg-[#093c30] text-white flex items-center justify-center font-bold text-lg shadow-sm shrink-0">
              {appName.charAt(0).toUpperCase()}
            </div>
          )}
          {!isCollapsed && (
            <div className="min-w-0 leading-tight">
              <span className="text-[15px] font-bold text-[#093c30] dark:text-emerald-400 tracking-tight block truncate">
                {appName}
              </span>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tracking-wide block truncate">
                Portal Wali Santri
              </span>
            </div>
          )}
        </Link>

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Tutup Menu"
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Navigation Body */}
      <div className="flex-1 overflow-y-auto py-3">
        <div className="space-y-0.5">
          {navItems.map((item) => {
            const isActive =
              item.href === "/dashboard/wali-santri"
                ? location.pathname === item.href
                : location.pathname === item.href ||
                  location.pathname.startsWith(`${item.href}/`);

            if (isCollapsed) {
              return (
                <Tooltip key={item.href}>
                  <TooltipTrigger asChild>
                    <Link
                      to={item.href}
                      onClick={onCloseMobile}
                      className={cn(
                        "w-full flex items-center justify-center px-2 py-2.5 text-[13px] font-medium transition-all duration-150",
                        isActive
                          ? "bg-slate-700 text-white font-semibold"
                          : "text-slate-600 dark:text-slate-300 hover:bg-slate-100/70 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white"
                      )}
                    >
                      <span
                        className={cn(
                          isActive ? "text-slate-200" : "text-slate-400"
                        )}
                      >
                        {item.icon}
                      </span>
                      <span className="sr-only">{item.title}</span>
                    </Link>
                  </TooltipTrigger>
                  <TooltipContent side="right">{item.title}</TooltipContent>
                </Tooltip>
              );
            }

            return (
              <Link
                key={item.href}
                to={item.href}
                onClick={onCloseMobile}
                className={cn(
                  "w-full flex items-center gap-3 px-5 py-2.5 text-[13px] font-medium transition-all duration-150",
                  isActive
                    ? "bg-slate-700 text-white font-semibold"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100/70 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white"
                )}
              >
                <span
                  className={cn(isActive ? "text-slate-200" : "text-slate-400")}
                >
                  {item.icon}
                </span>
                <span className="truncate">{item.title}</span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Footer Sidebar */}
      <div className="p-3 border-t border-slate-100 dark:border-sidebar-border bg-slate-50/50 dark:bg-sidebar/50 shrink-0">
        {!isCollapsed ? (
          <div className="p-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/60 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-7 h-7 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-slate-800 dark:text-slate-100 leading-tight truncate">
                  {appName}
                </p>
                <p className="text-[10px] text-emerald-700 dark:text-emerald-400 flex items-center gap-1 font-medium leading-tight">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Sistem Aktif
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex justify-center" title={`${appName} • Sistem Aktif`}>
            <span className="w-8 h-8 rounded-md bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </span>
          </div>
        )}
      </div>
    </nav>
  );
};

const DashboardHeader: React.FC<{
  title: string;
  isMobile: boolean;
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}> = ({ title, isMobile, isCollapsed, setIsCollapsed, mobileOpen, setMobileOpen }) => {
  const { theme, setTheme } = useTheme();
  const { t, i18n } = useTranslation();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [logoutApi] = useLogoutMutation();
  const currentUser = useSelector((state: RootState) =>
    selectCurrentUser(state)
  );
  const [hijriDate, setHijriDate] = useState("");

  const displayName =
    currentUser?.profile?.first_name && currentUser?.profile?.last_name
      ? `${currentUser.profile.first_name} ${currentUser.profile.last_name}`
      : currentUser?.name || t("header.usernamePlaceholder");

  useEffect(() => {
    const handleFullscreenChange = () =>
      setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () =>
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  useEffect(() => {
    const today = new Date();
    const formatter = new Intl.DateTimeFormat("id-ID-u-ca-islamic-umalqura", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    const parts = formatter.formatToParts(today);
    let year = "";
    let month = "";
    let day = "";
    for (const part of parts) {
      if (part.type === "year") year = part.value;
      if (part.type === "month") month = part.value;
      if (part.type === "day") day = part.value;
    }
    setHijriDate(`${day} ${month} ${year} H`);
  }, []);

  const toggleFullScreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(console.error);
    } else {
      document.exitFullscreen();
    }
  };

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  const changeLanguage = (lng: string) => {
    i18n.changeLanguage(lng);
  };

  const handleLogout = async () => {
    try {
      await logoutApi().unwrap();
      dispatch(logOut());
      dispatch(smpApi.util.resetApiState());
      toast.showSuccess("Anda telah berhasil logout.");
      navigate("/login");
    } catch (error) {
      console.error("Failed to logout:", error);
      toast.showError("Gagal logout. Silakan coba lagi.");
    }
  };

  return (
    <header className="h-16 pl-2 sm:pl-2.5 pr-4 lg:pr-6 bg-white dark:bg-header border-b border-slate-200/90 dark:border-border flex items-center justify-between gap-4 sticky top-0 z-30 shrink-0 print:hidden">
      {/* Sisi Kiri: Toggle Sidebar & Breadcrumb */}
      <div className="flex items-center gap-1.5 min-w-0">
        {isMobile ? (
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                aria-label="Buka Menu Navigasi"
                title="Buka Menu"
                className="p-1.5 rounded text-slate-500 hover:text-[#093c30] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
              >
                <Menu className="w-5 h-5" />
              </button>
            </SheetTrigger>
            <SheetContent side="left" className="p-0 w-64 [&>button]:hidden">
              <TooltipProvider delayDuration={0}>
                <WaliSantriSidebar
                  isCollapsed={false}
                  onCloseMobile={() => setMobileOpen(false)}
                />
              </TooltipProvider>
            </SheetContent>
          </Sheet>
        ) : (
          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            aria-label={isCollapsed ? "Rentangkan Sidebar" : "Ciutkan Sidebar"}
            title={isCollapsed ? "Rentangkan Sidebar" : "Ciutkan Sidebar"}
            className="p-1.5 rounded text-slate-500 hover:text-[#093c30] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            {isCollapsed ? (
              <PanelLeftOpen className="w-5 h-5 text-emerald-800 dark:text-emerald-400" />
            ) : (
              <PanelLeftClose className="w-5 h-5 text-slate-600 dark:text-slate-300" />
            )}
          </button>
        )}

        <div className="h-4 w-px bg-slate-200 dark:bg-slate-700 shrink-0 mx-0.5" />

        <div className="flex items-center gap-1.5 text-sm min-w-0">
          <span className="text-slate-500 dark:text-slate-400 font-medium hidden sm:inline shrink-0">
            Portal Wali
          </span>
          <span className="text-slate-300 dark:text-slate-600 hidden sm:inline shrink-0">
            /
          </span>
          <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">
            {title}
          </span>
        </div>
      </div>

      {/* Sisi Kanan: Pill Hijriah, Utilitas & Profil */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {hijriDate && (
          <div className="hidden lg:flex items-center gap-1.5 text-xs font-semibold text-[#093c30] dark:text-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/50 border border-emerald-100/90 dark:border-emerald-800/60 rounded-md px-2.5 py-1">
            <CalendarDays className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
            <span>{hijriDate}</span>
          </div>
        )}

        <div className="flex items-center gap-0.5">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-slate-500 hover:text-[#093c30] hover:bg-slate-100 dark:hover:bg-slate-800"
            onClick={toggleFullScreen}
          >
            {isFullscreen ? (
              <Minimize className="h-4 w-4" />
            ) : (
              <Maximize className="h-4 w-4" />
            )}
            <span className="sr-only">{t("header.toggleFullscreen")}</span>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-slate-500 hover:text-[#093c30] hover:bg-slate-100 dark:hover:bg-slate-800 relative"
            onClick={toggleTheme}
          >
            <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
            <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
            <span className="sr-only">{t("header.toggleTheme")}</span>
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-slate-500 hover:text-[#093c30] hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Globe className="h-4 w-4" />
                <span className="sr-only">{t("header.selectLanguage")}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => changeLanguage("id")}>
                <span className="mr-2">🇮🇩</span> Bahasa Indonesia
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => changeLanguage("en")}>
                <span className="mr-2">🇬🇧</span> English
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => changeLanguage("ar")}>
                <span className="mr-2">🇸🇦</span> العربية
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="h-6 w-px bg-slate-200 dark:bg-slate-700 hidden sm:block" />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex items-center gap-2.5 pl-1 pr-1.5 py-0.5 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800/70 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 transition-all text-left"
            >
              <div className="relative shrink-0">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#0f4c3a] to-[#093c30] text-white text-xs font-semibold flex items-center justify-center ring-2 ring-white dark:ring-slate-900 shadow-sm">
                  {getInitials(displayName)}
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white dark:border-slate-900 bg-emerald-500" />
              </div>
              <span className="hidden lg:block leading-tight">
                <span className="block text-[13px] font-bold text-slate-800 dark:text-slate-100 max-w-[160px] truncate">
                  {displayName}
                </span>
                <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                  Wali Santri
                </span>
              </span>
              <ChevronDown className="hidden lg:block w-3.5 h-3.5 text-slate-400" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-60 p-0 overflow-hidden" align="end" forceMount>
            <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-100 dark:border-slate-700 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#0f4c3a] to-[#093c30] text-white text-[11px] font-semibold flex items-center justify-center shrink-0">
                {getInitials(displayName)}
              </div>
              <div className="min-w-0">
                <p className="text-[13px] font-bold text-slate-800 dark:text-slate-100 truncate">
                  {displayName}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {currentUser?.email || "Wali Santri"}
                </p>
              </div>
            </div>
            <div className="p-1.5">
              <DropdownMenuItem asChild className="cursor-pointer">
                <Link to="/dashboard/profile">
                  <User className="mr-2 h-4 w-4 text-slate-500" />
                  <span>{t("header.profile")}</span>
                </Link>
              </DropdownMenuItem>
            </div>
            <DropdownMenuSeparator className="my-0" />
            <div className="p-1.5">
              <DropdownMenuItem
                onSelect={handleLogout}
                className="cursor-pointer text-rose-600 focus:text-rose-700 focus:bg-rose-50 dark:focus:bg-rose-950/40 font-semibold"
              >
                <LogOut className="mr-2 h-4 w-4" />
                <span>{t("header.logout")}</span>
              </DropdownMenuItem>
            </div>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
};

const Footer: React.FC<{ appName?: string }> = ({ appName = "e-Panyeppen" }) => {
  const { t } = useTranslation();
  return (
    <footer className="py-3.5 px-6 text-center text-xs text-slate-400 bg-white dark:bg-header border-t border-slate-200/80 dark:border-border shrink-0 print:hidden">
      {t("footer.copyright", { year: new Date().getFullYear() })} &bull; {appName}
    </footer>
  );
};

const WaliSantriLayout: React.FC<WaliSantriLayoutProps> = ({
  children,
  title,
}) => {
  const location = useLocation();
  const isMobile = useIsMobile();
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem("tamjid_sidebar_collapsed") === "true";
    } catch {
      return false;
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const { data: settingsResponse } = useGetControlPanelSettingsQuery();
  const settings = settingsResponse?.data;

  useEffect(() => {
    document.title = `${settings?.app_name || "e-Panyeppen"} | ${title}`;
  }, [title, settings]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const handleSetCollapsed = useCallback((collapsed: boolean) => {
    setIsCollapsed(collapsed);
    try {
      localStorage.setItem("tamjid_sidebar_collapsed", String(collapsed));
    } catch {
      // Ignore storage errors
    }
  }, []);

  return (
    <div className="flex h-screen w-full bg-[#f1f5f9] dark:bg-background text-slate-800 dark:text-foreground overflow-hidden font-sans transition-colors duration-200">
      {!isMobile && (
        <aside
          className={cn(
            "flex-shrink-0 transition-all duration-200 ease-in-out",
            isCollapsed ? "w-20" : "w-64"
          )}
        >
          <TooltipProvider delayDuration={0}>
            <WaliSantriSidebar isCollapsed={isCollapsed} />
          </TooltipProvider>
        </aside>
      )}
      <div className="flex flex-1 flex-col min-w-0 h-screen overflow-hidden">
        <DashboardHeader
          title={title}
          isMobile={isMobile}
          isCollapsed={isCollapsed}
          setIsCollapsed={handleSetCollapsed}
          mobileOpen={mobileOpen}
          setMobileOpen={setMobileOpen}
        />
        <main className="flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-6 lg:p-8">
          <div className="max-w-[1600px] mx-auto">{children}</div>
        </main>
        <Footer appName={settings?.app_name || "e-Panyeppen"} />
      </div>
    </div>
  );
};

export default WaliSantriLayout;
