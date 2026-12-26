"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import {
    LayoutDashboard,
    Globe,
    Shield,
    Users,
    Trophy,
    Download,
    User,
    ChevronDown,
    ChevronRight,
    Bell,
    CreditCard,
    Zap,
    RefreshCw,
    Infinity,
    CircleUser,
    MousePointer2,
    Settings,
    HelpCircle,
    LogOut,
    Menu,
    X,
    Crown,
    Sun,
    Moon,
    Video,
    Wallet,
    Handshake
} from 'lucide-react';
import { useRouter, usePathname } from 'next/navigation';
import { triggerContactModal } from '@/components/ui/ContactModal';
import { PickBandwidthModal } from '@/components/ui/PickBandwidthModal';
import { PromoTelegramBadge } from '@/components/ui/PromoTelegramBadge';
import { WalletProvider, useWallet } from '@/context/WalletContext';

const HeaderWalletBadge = () => {
    const { balanceUsd, balanceBdt, isLoading } = useWallet();
    return (
        <div className="header-wallet-badge-container">
            <Link
                href="/dashboard/wallet"
                className="header-wallet-balance-link"
            >
                <Wallet size={14} className="header-wallet-icon" />
                <span className="header-balance-usd">${balanceUsd.toFixed(2)}</span>
                <span className="header-balance-bdt">
                    (৳{balanceBdt.toFixed(0)})
                </span>
            </Link>
            <Link
                href="/dashboard/wallet"
                className="header-topup-btn"
            >
                + Top Up
            </Link>
        </div>
    );
};

const DashboardLayoutContent = ({ children }: { children: React.ReactNode }) => {
    const [expandedGroups, setExpandedGroups] = useState<string[]>(['SOCKSS PROXIES', 'TRAFFIC PLANS', 'FINANCE & BILLING', 'ACCOUNT & SETTINGS', 'REFERRAL', 'TOOL', 'Promotion Plan']);
    const router = useRouter();
    const pathname = usePathname();
    const [userEmail, setUserEmail] = useState<string | null>(null);
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
    const [windowWidth, setWindowWidth] = useState(1200);
    const [isMounted, setIsMounted] = useState(false);
    const [isDarkMode, setIsDarkMode] = useState(false);
    const [showAppCard, setShowAppCard] = useState(true);

    const toggleDarkMode = () => {
        const nextMode = !isDarkMode;
        setIsDarkMode(nextMode);
        if (nextMode) {
            document.body.classList.add('dark-mode');
            localStorage.setItem('theme', 'dark');
        } else {
            document.body.classList.remove('dark-mode');
            localStorage.setItem('theme', 'light');
        }
    };

    const toggleGroup = (group: string) => {
        setExpandedGroups(prev =>
            prev.includes(group) ? prev.filter(g => g !== group) : [...prev, group]
        );
    };

    React.useEffect(() => {
        const savedTheme = localStorage.getItem('theme');
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        if (savedTheme === 'dark' || (!savedTheme && prefersDark)) {
            setIsDarkMode(true);
            document.body.classList.add('dark-mode');
        } else {
            setIsDarkMode(false);
            document.body.classList.remove('dark-mode');
        }
    }, []);

    React.useEffect(() => {
        setIsMounted(true);
        setWindowWidth(window.innerWidth);
        const handleResize = () => setWindowWidth(window.innerWidth);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    React.useEffect(() => {
        const token = localStorage.getItem('auth_token');
        if (!token) {
            router.push('/login');
            return;
        }
        const email = localStorage.getItem('user_email');
        if (email) {
            setUserEmail(email);
        }
    }, [router]);

    const handleLogout = () => {
        localStorage.removeItem('auth_token');
        localStorage.removeItem('user_email');
        router.push('/login');
    };

    interface SidebarLink {
        name: string;
        icon: React.ReactNode;
        path: string;
        active?: boolean;
        badge?: string;
        badgeColor?: string;
        external?: boolean;
        subtitle?: string;
    }

    interface SidebarGroup {
        group: string;
        items: SidebarLink[];
    }

    type SidebarItem = ({ group: string; items: SidebarLink[] } & { name?: undefined }) | (SidebarLink & { group?: undefined });

    const sidebarItems: SidebarItem[] = [
        { name: 'Dashboard', icon: <LayoutDashboard size={18} />, path: '/dashboard' },
        { name: 'Products & Pricing', icon: <Globe size={18} />, path: '/residential-proxies' },
        {
            group: 'TRAFFIC PLANS',
            items: [
                { name: 'Residential Proxies', icon: <RefreshCw size={18} />, path: '/dashboard/residential-proxies' },
                { name: 'Premium Residential Proxies', icon: <Crown size={18} style={{ color: '#FFA800' }} />, path: '/dashboard/premium-residential-proxies' }
            ]
        },
        {
            group: 'FINANCE & BILLING',
            items: [
                { name: 'My Wallet', icon: <Wallet size={18} style={{ color: '#0086ff' }} />, path: '/dashboard/wallet' },
                { name: 'Affiliate Program', icon: <Users size={18} />, path: '/dashboard/affiliate' },
                { name: 'Reseller Program', icon: <Handshake size={18} style={{ color: '#0086ff' }} />, path: '/dashboard/reseller' }
            ]
        },
        {
            group: 'ACCOUNT & SETTINGS',
            items: [
                { name: 'My Profile', icon: <User size={18} style={{ color: '#0086ff' }} />, path: '/dashboard/profile' }
            ]
        },
        { name: 'Tutorial', icon: <Video size={18} />, path: '/dashboard/tutorials' },
        { name: 'Support', icon: <HelpCircle size={18} style={{ color: '#0088cc' }} />, path: 'https://t.me/Real_proxy_Recharge', external: true, subtitle: '@Real_proxy_Recharge' },
    ];

    const isPathActive = (targetPath: string) => {
        if (!pathname) return false;
        if (targetPath === '/dashboard') {
            return pathname === '/dashboard' || pathname === '/dashboard/';
        }
        return pathname === targetPath || pathname === targetPath + '/' || pathname.startsWith(targetPath + '/');
    };

    return (
        <div className="dashboard-wrapper">
            {/* Sidebar Backdrop for Mobile */}
            {isSidebarOpen && (
                <div
                    className="sidebar-backdrop"
                    onClick={() => setIsSidebarOpen(false)}
                />
            )}

            {/* Sidebar */}
            <aside className={`dashboard-sidebar ${isSidebarOpen ? 'show' : ''} ${isSidebarCollapsed ? 'collapsed' : ''}`}>
                {/* Logo Area */}
                <div className="sidebar-logo">
                    <Link href="/" style={{ textDecoration: 'none' }}>
                        <img src="/logo.png" alt="Logo" className="logo-img" />
                    </Link>
                    <button
                        className="sidebar-close-btn"
                        onClick={() => setIsSidebarOpen(false)}
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Navigation Menu */}
                <div className="sidebar-nav custom-scrollbar">
                    {sidebarItems.map((item, idx) => {
                        if ('group' in item) {
                            const isExpanded = expandedGroups.includes((item as any).group);
                            return (
                                <div key={idx} style={{ marginBottom: '8px' }}>
                                    <div
                                        onClick={() => toggleGroup(item.group as string)}
                                        className="nav-group-header"
                                    >
                                        {item.group as string}
                                        {isExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                                    </div>
                                    {isExpanded && (item as any).items.map((subItem: any, sIdx: number) => {
                                        const isActive = isPathActive(subItem.path);
                                        return (
                                            <Link
                                                key={sIdx}
                                                href={subItem.path}
                                                className={`nav-item ${isActive ? 'active' : ''}`}
                                                onClick={() => { if (windowWidth < 1024) setIsSidebarOpen(false); }}
                                            >
                                                <span className="nav-icon">{subItem.icon}</span>
                                                <span className="nav-text">{subItem.name}</span>
                                                {subItem.badge && (
                                                    <span className="nav-badge" style={{ backgroundColor: subItem.badgeColor }}>
                                                        {subItem.badge}
                                                    </span>
                                                )}
                                            </Link>
                                        );
                                    })}
                                </div>
                            );
                        } else if ((item as any).external) {
                            return (
                                <a
                                    key={idx}
                                    href={item.path}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="nav-item"
                                    onClick={() => { if (windowWidth < 1024) setIsSidebarOpen(false); }}
                                >
                                    <span className="nav-icon">{item.icon}</span>
                                    <span className="nav-text" style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.2 }}>
                                        <span>{item.name}</span>
                                        {(item as any).subtitle && (
                                            <span style={{ fontSize: '10px', opacity: 0.75 }}>{(item as any).subtitle}</span>
                                        )}
                                    </span>
                                </a>
                            );
                        } else {
                            const isActive = isPathActive(item.path);
                            return (
                                <Link
                                    key={idx}
                                    href={item.path}
                                    className={`nav-item ${isActive ? 'active' : ''}`}
                                    onClick={() => { if (windowWidth < 1024) setIsSidebarOpen(false); }}
                                >
                                    <span className="nav-icon">{item.icon}</span>
                                    <span className="nav-text">{item.name}</span>
                                </Link>
                            );
                        }
                    })}
                </div>

                {/* Android App QR Card (Desktop: QR + Google Play link | Mobile: direct Install link) */}
                <div className="sidebar-app-promo-wrap">
                    {showAppCard && (
                        <div className="sidebar-app-card-shell">
                            <button
                                type="button"
                                className="app-promo-close"
                                aria-label="Hide Real Proxy App card"
                                title="Hide"
                                onClick={() => setShowAppCard(false)}
                            >
                                <X size={12} />
                            </button>

                            <a
                                href="https://play.google.com/store/apps/details?id=com.realproxy.connect"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="sidebar-app-promo sidebar-app-promo-desktop"
                                title="Scan or click to get Real Proxy App on Google Play"
                            >
                                <div className="app-promo-qr">
                                    <img src="/realproxy-app-qr.png" alt="Scan to get Real Proxy App on Google Play" />
                                </div>
                                <div className="app-promo-text">
                                    <span className="app-promo-eyebrow">
                                        <span className="app-promo-new-tag">New</span>
                                        <span>Android app</span>
                                    </span>
                                    <span className="app-promo-title">Real Proxy</span>
                                    <span className="app-promo-sub">Scan to install</span>
                                    <span className="app-promo-link">Google Play &#8599;</span>
                                </div>
                            </a>

                            <a
                                href="https://play.google.com/store/apps/details?id=com.realproxy.connect"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="sidebar-app-promo sidebar-app-promo-mobile"
                                onClick={() => setIsSidebarOpen(false)}
                            >
                                <div className="app-promo-icon-tile">
                                    <img src="/logo.png" alt="Real Proxy" />
                                </div>
                                <div className="app-promo-text">
                                    <span className="app-promo-eyebrow">
                                        <span className="app-promo-new-tag">New</span>
                                        <span>Android app</span>
                                    </span>
                                    <span className="app-promo-title">Real Proxy</span>
                                    <span className="app-promo-link">Install on Google Play &#8599;</span>
                                </div>
                            </a>
                        </div>
                    )}

                    <PromoTelegramBadge inline />
                </div>
            </aside>

            {/* Main Content Area */}
            <div className="main-container">
                {/* Header */}
                <header className="dashboard-header">
                    <div className="header-left">
                        <button
                            className={`sidebar-toggle ${isSidebarCollapsed ? 'is-collapsed' : ''}`}
                            onClick={() => {
                                if (window.innerWidth < 1024) {
                                    setIsSidebarOpen(!isSidebarOpen);
                                } else {
                                    setIsSidebarCollapsed(!isSidebarCollapsed);
                                }
                            }}
                        >
                            <Menu size={20} />
                            <span className="toggle-label">
                                {!isMounted ? 'Collapse' : (windowWidth < 1024
                                    ? (isSidebarOpen ? 'Close' : 'Menu')
                                    : (isSidebarCollapsed ? 'Expand' : 'Collapse'))}
                            </span>
                        </button>
                    </div>

                    <div className="header-right">
                        <HeaderWalletBadge />
                        <div className="header-actions">
                            <HelpCircle size={20} className="header-icon" onClick={triggerContactModal} style={{ cursor: 'pointer' }} />
                            <Bell size={20} className="header-icon" />
                        </div>

                        <button
                            onClick={toggleDarkMode}
                            className="theme-toggle-btn"
                            aria-label="Toggle Dark Mode"
                            title="Toggle Dark Mode"
                            style={{
                                background: 'none',
                                border: 'none',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: isDarkMode ? '#F8FAFC' : '#4E5969',
                                padding: '8px',
                                borderRadius: '50%',
                                transition: 'background-color 0.2s',
                            }}
                        >
                            {isDarkMode ? <Sun size={20} color="#FFA800" /> : <Moon size={20} />}
                        </button>

                        <div className="user-profile">
                            <Link href="/dashboard/profile" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center' }}>
                                <div className="user-info" style={{ cursor: 'pointer' }} title="View Profile">
                                    <CircleUser size={28} color="#0086ff" strokeWidth={1.5} />
                                    <span className="user-name">{userEmail || 'User'}</span>
                                    <ChevronDown size={14} color="#86909C" />
                                </div>
                            </Link>
                            <button
                                onClick={handleLogout}
                                className="logout-btn"
                            >
                                <LogOut size={14} />
                                <span className="logout-text">Logout</span>
                            </button>
                        </div>
                    </div>
                </header>

                {/* Content */}
                <main className="dashboard-main custom-scrollbar">
                    {children}
                </main>

                {/* Global Pick Bandwidth Interactive Purchase Modal */}
                <PickBandwidthModal />
            </div>

            <style jsx global>{`
                @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&display=swap');
                
                body {
                    margin: 0;
                    padding: 0;
                    overflow: hidden;
                }

                .dashboard-wrapper {
                    display: flex;
                    height: 100vh;
                    background-color: #f2f3f5;
                    color: #1D2129;
                    font-family: 'Poppins', sans-serif;
                    overflow-x: hidden;
                    width: 100vw;
                }

                .dashboard-sidebar {
                    width: 300px;
                    background-color: white;
                    display: flex;
                    flex-direction: column;
                    flex-shrink: 0;
                    z-index: 100;
                    border-right: 1px solid #f0f0f0;
                    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                }

                .dashboard-sidebar.collapsed {
                    width: 80px;
                }

                .sidebar-logo {
                    padding: 12px 20px;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    overflow: hidden;
                    min-height: 72px;
                }

                .logo-img {
                    height: 52px;
                    width: auto;
                    transition: all 0.3s ease;
                    display: block;
                }

                @media (max-width: 1024px) {
                    .logo-img {
                        height: 65px;
                    }
                }

                .sidebar-logo img {
                    transition: all 0.3s ease;
                }

                .dashboard-sidebar.collapsed .sidebar-logo {
                    padding: 24px 10px;
                    justify-content: center;
                }

                .dashboard-sidebar.collapsed .sidebar-logo img {
                    width: 60px !important;
                    height: auto !important;
                }

                .sidebar-close-btn {
                    display: none;
                    background: none;
                    border: none;
                    padding: 4px;
                    color: #86909C;
                    cursor: pointer;
                }

                .sidebar-nav {
                    flex: 1;
                    overflow-y: auto;
                    padding: 4px 0;
                }

                .nav-group-header {
                    padding: 10px 24px 4px;
                    font-size: 11px;
                    color: #86909C;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    cursor: pointer;
                    text-transform: uppercase;
                    letter-spacing: 1px;
                    font-weight: 700;
                }

                .nav-item {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    padding: 0 24px;
                    height: 36px;
                    font-size: 13.5px;
                    color: #4E5969;
                    text-decoration: none;
                    transition: background-color 0.15s ease, color 0.15s ease;
                    position: relative;
                }

                .nav-item:hover {
                    background-color: #f7f8fa;
                    color: #0086ff;
                }

                .nav-item.active {
                    color: #0086ff;
                    background-color: #e7f2ff;
                    font-weight: 600;
                }

                .nav-icon {
                    color: #86909C;
                }

                .nav-item.active .nav-icon {
                    color: #0086ff;
                }

                .nav-text {
                    flex: 1;
                    overflow: hidden;
                    text-overflow: ellipsis;
                    white-space: nowrap;
                    transition: opacity 0.2s ease;
                }

                .dashboard-sidebar.collapsed .nav-text,
                .dashboard-sidebar.collapsed .nav-group-header,
                .dashboard-sidebar.collapsed .nav-badge {
                    opacity: 0;
                    pointer-events: none;
                    width: 0;
                    display: none;
                }

                .dashboard-sidebar.collapsed .nav-item {
                    justify-content: center;
                    padding: 0;
                }

                .dashboard-sidebar.collapsed .nav-icon {
                    margin: 0;
                }
                .nav-group-header {
                    padding: 10px 24px 4px;
                    font-size: 11px;
                    color: #86909C;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    cursor: pointer;
                    text-transform: uppercase;
                    letter-spacing: 1px;
                    font-weight: 700;
                    transition: all 0.2s;
                }

                .main-container {
                    flex: 1;
                    display: flex;
                    flex-direction: column;
                    overflow: hidden;
                }

                .dashboard-header {
                    height: 64px;
                    background-color: white;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    padding: 0 32px;
                    flex-shrink: 0;
                    border-bottom: 1px solid #f0f0f0;
                }

                .header-left {
                    display: flex;
                    align-items: center;
                }

                .sidebar-toggle {
                    display: flex;
                    align-items: center;
                    background: white;
                    border: 1px solid #e5e6eb;
                    padding: 6px 12px;
                    border-radius: 6px;
                    cursor: pointer;
                    color: #4E5969;
                    font-weight: 600;
                    transition: all 0.2s;
                    box-shadow: 0 1px 2px rgba(0,0,0,0.05);
                }

                .sidebar-toggle:hover {
                    background-color: #f7f8fa;
                    border-color: #d1d5db;
                }

                .toggle-label {
                    font-size: 14px;
                    margin-left: 8px;
                }

                .header-right {
                    display: flex;
                    align-items: center;
                    gap: 24px;
                }

                .header-wallet-badge-container {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    flex-shrink: 0;
                }

                .header-wallet-balance-link {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    padding: 5px 10px;
                    border-radius: 8px;
                    background: rgba(0, 134, 255, 0.12);
                    border: 1px solid rgba(0, 134, 255, 0.3);
                    color: #0086ff;
                    text-decoration: none;
                    font-weight: 700;
                    font-size: 12px;
                    white-space: nowrap;
                    flex-shrink: 0;
                    transition: all 0.2s;
                }

                .header-wallet-balance-link:hover {
                    background: rgba(0, 134, 255, 0.18);
                    border-color: #0086ff;
                }

                .header-balance-bdt {
                    font-size: 11px;
                    opacity: 0.8;
                    font-weight: 500;
                }

                .header-topup-btn {
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    padding: 5px 10px;
                    height: 28px;
                    border-radius: 8px;
                    background: linear-gradient(135deg, #0086ff 0%, #0066cc 100%);
                    color: #fff;
                    text-decoration: none;
                    font-weight: 700;
                    font-size: 11px;
                    box-shadow: 0 2px 6px rgba(0, 134, 255, 0.3);
                    white-space: nowrap;
                    flex-shrink: 0;
                    line-height: 1;
                    box-sizing: border-box;
                    transition: all 0.2s;
                }

                .header-topup-btn:hover {
                    transform: translateY(-1px);
                    box-shadow: 0 3px 8px rgba(0, 134, 255, 0.4);
                }

                .header-actions {
                    display: flex;
                    gap: 20px;
                    color: #86909C;
                }

                .header-icon {
                    cursor: pointer;
                }

                .language-selector {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    padding: 0 12px;
                    height: 32px;
                    background-color: #f7f8fa;
                    border: 1px solid #e5e6eb;
                    border-radius: 4px;
                    cursor: pointer;
                    font-size: 13px;
                    color: #4E5969;
                }

                .user-profile {
                    display: flex;
                    align-items: center;
                    gap: 16px;
                    padding-left: 16px;
                    border-left: 1px solid #f0f0f0;
                }

                .user-info {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    cursor: pointer;
                }

                .user-name {
                    font-size: 14px;
                    font-weight: 600;
                    color: #1D2129;
                }

                .logout-btn {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    padding: 6px 12px;
                    border: 1px solid #ff4d4f;
                    border-radius: 4px;
                    background-color: transparent;
                    color: #ff4d4f;
                    font-size: 12px;
                    font-weight: 600;
                    cursor: pointer;
                }

                .dashboard-main {
                    flex: 1;
                    overflow-y: auto;
                    padding: 32px;
                }

                .custom-scrollbar::-webkit-scrollbar {
                    width: 6px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: transparent;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: #dfe1e4;
                    border-radius: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: #c9cdd4;
                }

                @media (max-width: 1024px) {
                    .dashboard-sidebar {
                        position: fixed;
                        left: -300px;
                        top: 0;
                        bottom: 0;
                        box-shadow: 0 0 20px rgba(0,0,0,0.1);
                    }

                    .dashboard-sidebar.show {
                        left: 0;
                    }

                    .sidebar-backdrop {
                        position: fixed;
                        top: 0;
                        left: 0;
                        right: 0;
                        bottom: 0;
                        background: rgba(0,0,0,0.4);
                        z-index: 90;
                        backdrop-filter: blur(2px);
                    }

                    .sidebar-toggle {
                        background: transparent;
                        border: 1px solid #e5e6eb;
                    }

                    .dashboard-header {
                        padding: 0 16px;
                    }

                    .mobile-only {
                        display: flex;
                    }

                    .desktop-only {
                        display: none;
                    }

                    .sidebar-close-btn {
                        display: flex;
                    }

                    .dashboard-header {
                        padding: 0 16px;
                    }

                    .header-actions {
                        display: none;
                    }

                    .user-name {
                        display: none;
                    }

                    .logout-text {
                        display: none;
                    }

                    .dashboard-main {
                        padding: 20px 16px;
                    }
                }

                @media (max-width: 640px) {
                    .dashboard-header {
                        padding: 0 10px;
                    }
                    .header-right {
                        gap: 6px;
                    }
                    .header-wallet-badge-container {
                        gap: 4px;
                    }
                    .header-wallet-balance-link {
                        padding: 4px 6px;
                        font-size: 11px;
                        gap: 4px;
                    }
                    .header-balance-bdt {
                        display: none;
                    }
                    .header-topup-btn {
                        padding: 4px 8px;
                        height: 26px;
                        font-size: 10px;
                    }
                    .language-selector {
                        display: none;
                    }
                    
                    .user-profile {
                        padding-left: 0;
                        border-left: none;
                    }
                }

                /* Modern Dark Mode Styling Overrides */
                body.dark-mode {
                    background-color: #080C14;
                    color: #F8FAFC;
                }

                body.dark-mode .dashboard-wrapper {
                    background-color: #080C14;
                    color: #F8FAFC;
                }

                body.dark-mode .dashboard-sidebar {
                    background-color: #0B101D;
                    border-right-color: rgba(255, 255, 255, 0.07);
                }

                body.dark-mode .nav-group-header {
                    color: #64748B;
                    font-size: 11px;
                    letter-spacing: 0.05em;
                }

                body.dark-mode .nav-item {
                    color: #94A3B8;
                    border-radius: 8px;
                    transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
                }

                body.dark-mode .nav-item:hover {
                    background-color: rgba(255, 255, 255, 0.04);
                    color: #F8FAFC;
                }

                body.dark-mode .nav-item.active {
                    color: #38BDF8;
                    background: linear-gradient(90deg, rgba(0, 134, 255, 0.16) 0%, rgba(0, 134, 255, 0.04) 100%);
                    border-left: 3px solid #0086FF;
                    font-weight: 600;
                    box-shadow: 0 2px 10px rgba(0, 134, 255, 0.12);
                }

                body.dark-mode .nav-icon {
                    color: #64748B;
                }

                body.dark-mode .nav-item:hover .nav-icon {
                    color: #CBD5E1;
                }

                body.dark-mode .nav-item.active .nav-icon {
                    color: #38BDF8;
                }

                body.dark-mode .dashboard-header {
                    background-color: rgba(11, 16, 29, 0.85);
                    backdrop-filter: blur(16px);
                    -webkit-backdrop-filter: blur(16px);
                    border-bottom-color: rgba(255, 255, 255, 0.07);
                }

                body.dark-mode .sidebar-toggle {
                    background-color: rgba(255, 255, 255, 0.04);
                    border-color: rgba(255, 255, 255, 0.1);
                    color: #F8FAFC;
                }

                body.dark-mode .sidebar-toggle:hover {
                    background-color: rgba(255, 255, 255, 0.08);
                    border-color: rgba(255, 255, 255, 0.15);
                }

                body.dark-mode .header-wallet-balance-link {
                    background: rgba(0, 134, 255, 0.12);
                    border-color: rgba(0, 134, 255, 0.3);
                    color: #38BDF8;
                }

                body.dark-mode .header-wallet-balance-link:hover {
                    background: rgba(0, 134, 255, 0.2);
                    border-color: #0086ff;
                }

                body.dark-mode .user-name {
                    color: #F8FAFC;
                }

                body.dark-mode .user-profile {
                    border-left-color: rgba(255, 255, 255, 0.08);
                }

                body.dark-mode .header-icon {
                    color: #94A3B8;
                    transition: color 0.2s;
                }

                body.dark-mode .header-icon:hover {
                    color: #F8FAFC;
                }

                body.dark-mode .logout-btn {
                    border-color: rgba(239, 68, 68, 0.35);
                    background-color: rgba(239, 68, 68, 0.08);
                    color: #F87171;
                    transition: all 0.2s;
                }

                body.dark-mode .logout-btn:hover {
                    background-color: rgba(239, 68, 68, 0.18);
                    border-color: #EF4444;
                }

                /* Android App QR Card */
                .sidebar-app-promo-wrap {
                    padding: 12px 16px 12px;
                    border-top: 1px solid #eef0f3;
                    flex-shrink: 0;
                    display: flex;
                    flex-direction: column;
                    gap: 8px;
                }

                .sidebar-app-card-shell {
                    position: relative;
                }

                .app-promo-close {
                    position: absolute;
                    top: 8px;
                    right: 8px;
                    z-index: 3;
                    width: 20px;
                    height: 20px;
                    border-radius: 999px;
                    border: none;
                    background: transparent;
                    color: #64748b;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    cursor: pointer;
                    padding: 0;
                    transition: background-color 0.15s ease, color 0.15s ease;
                }

                .app-promo-close:hover {
                    background: rgba(15, 23, 42, 0.08);
                    color: #0f172a;
                }

                body.dark-mode .app-promo-close {
                    background: transparent;
                    color: #94a3b8;
                }

                body.dark-mode .app-promo-close:hover {
                    background: rgba(255, 255, 255, 0.12);
                    color: #ffffff;
                }

                .dashboard-sidebar.collapsed .app-promo-close {
                    display: none;
                }

                .dashboard-sidebar.collapsed .sidebar-promo-tg-inline {
                    display: none;
                }

                .sidebar-app-promo {
                    position: relative;
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    padding: 12px;
                    border-radius: 12px;
                    background-color: #f8fafc;
                    border: 1px solid #e5e7eb;
                    color: #0f172a;
                    text-decoration: none;
                    overflow: hidden;
                    transition: background-color 0.15s ease, border-color 0.15s ease;
                }

                .sidebar-app-promo::after {
                    content: "";
                    position: absolute;
                    top: -20%;
                    bottom: -20%;
                    left: 0;
                    width: 50%;
                    background: linear-gradient(
                        90deg,
                        rgba(0, 134, 255, 0) 0%,
                        rgba(0, 134, 255, 0.09) 50%,
                        rgba(0, 134, 255, 0) 100%
                    );
                    transform: translateX(-160%) skewX(-20deg);
                    animation: appCardShimmer 3.8s ease-in-out infinite;
                    pointer-events: none;
                    z-index: 1;
                }

                .sidebar-app-promo:hover {
                    background-color: #f1f5f9;
                    border-color: #cbd5e1;
                }

                @keyframes appCardShimmer {
                    0% {
                        transform: translateX(-160%) skewX(-20deg);
                    }
                    56%, 100% {
                        transform: translateX(340%) skewX(-20deg);
                    }
                }

                @media (prefers-reduced-motion: reduce) {
                    .sidebar-app-promo::after {
                        animation: none;
                        display: none;
                    }
                }

                .app-promo-eyebrow {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    font-size: 11px;
                    font-weight: 400;
                    color: #64748b;
                    padding-right: 22px;
                    white-space: nowrap;
                }

                .app-promo-new-tag {
                    display: inline-flex;
                    align-items: center;
                    padding: 1px 6px;
                    border-radius: 4px;
                    background-color: #eff6ff;
                    color: #0066cc;
                    border: 1px solid #bfdbfe;
                    font-size: 10px;
                    font-weight: 600;
                    line-height: 1.4;
                    flex-shrink: 0;
                }

                .app-promo-qr {
                    position: relative;
                    z-index: 2;
                    width: 80px;
                    height: 80px;
                    border-radius: 8px;
                    background-color: #ffffff;
                    border: 1px solid #e5e7eb;
                    padding: 2px;
                    flex-shrink: 0;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }

                .app-promo-qr img {
                    width: 100%;
                    height: 100%;
                    display: block;
                    image-rendering: auto;
                }

                .app-promo-text {
                    position: relative;
                    z-index: 2;
                    flex: 1;
                    min-width: 0;
                    display: flex;
                    flex-direction: column;
                    gap: 2px;
                    line-height: 1.3;
                }

                .app-promo-title {
                    font-size: 14px;
                    font-weight: 600;
                    color: #0f172a;
                    white-space: nowrap;
                }

                .app-promo-sub {
                    font-size: 11.5px;
                    font-weight: 400;
                    color: #64748b;
                    white-space: nowrap;
                }

                .app-promo-link {
                    margin-top: 2px;
                    font-size: 12px;
                    font-weight: 500;
                    color: #0086ff;
                    text-decoration: none;
                    white-space: nowrap;
                }

                .sidebar-app-promo:hover .app-promo-link {
                    text-decoration: underline;
                    text-underline-offset: 2px;
                }

                .dashboard-sidebar.collapsed .sidebar-app-promo-wrap {
                    padding: 12px 10px 16px;
                }

                .dashboard-sidebar.collapsed .sidebar-app-promo {
                    justify-content: center;
                    padding: 6px;
                    background-color: transparent;
                    border-color: transparent;
                }

                .dashboard-sidebar.collapsed .sidebar-app-promo::after {
                    display: none;
                }

                .dashboard-sidebar.collapsed .app-promo-qr {
                    width: 44px;
                    height: 44px;
                }

                .dashboard-sidebar.collapsed .app-promo-text {
                    display: none;
                }

                body.dark-mode .sidebar-app-promo-wrap {
                    border-top-color: rgba(255, 255, 255, 0.08);
                }

                body.dark-mode .sidebar-app-promo {
                    background-color: #111827;
                    border-color: rgba(255, 255, 255, 0.08);
                    color: #f1f5f9;
                }

                body.dark-mode .sidebar-app-promo::after {
                    background: linear-gradient(
                        90deg,
                        rgba(56, 189, 248, 0) 0%,
                        rgba(56, 189, 248, 0.12) 50%,
                        rgba(56, 189, 248, 0) 100%
                    );
                }

                body.dark-mode .sidebar-app-promo:hover {
                    background-color: #162032;
                    border-color: rgba(255, 255, 255, 0.14);
                }

                body.dark-mode .app-promo-eyebrow {
                    color: #94a3b8;
                }

                body.dark-mode .app-promo-new-tag {
                    background-color: rgba(56, 189, 248, 0.14);
                    border-color: rgba(56, 189, 248, 0.3);
                    color: #38bdf8;
                }

                body.dark-mode .app-promo-title {
                    color: #f1f5f9;
                }

                body.dark-mode .app-promo-sub {
                    color: #94a3b8;
                }

                body.dark-mode .app-promo-qr {
                    background-color: #ffffff;
                    border-color: rgba(255, 255, 255, 0.16);
                }

                .sidebar-app-promo-desktop {
                    width: 100%;
                }

                .sidebar-app-promo-mobile {
                    display: none;
                }

                .app-promo-icon-tile {
                    width: 36px;
                    height: 36px;
                    border-radius: 8px;
                    background-color: #ffffff;
                    border: 1px solid #e5e7eb;
                    padding: 4px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    flex-shrink: 0;
                }

                .app-promo-icon-tile img {
                    width: 100%;
                    height: 100%;
                    object-fit: contain;
                    display: block;
                }

                @media (max-width: 1023px) {
                    .sidebar-app-promo-desktop {
                        display: none;
                    }
                    .sidebar-app-promo-mobile {
                        display: flex;
                    }
                }
            `}</style>
        </div>
    );
};

const DashboardLayout = ({ children }: { children: React.ReactNode }) => {
    return (
        <WalletProvider>
            <DashboardLayoutContent>{children}</DashboardLayoutContent>
        </WalletProvider>
    );
};

export default DashboardLayout;
