import { ComponentType, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboardIcon,
  TruckIcon,
  RouteIcon,
  UsersIcon,
  Building2Icon,
  PackageOpenIcon,
  MapPinnedIcon,
  CreditCardIcon,
  WalletCardsIcon,
  FileTextIcon,
  SlidersHorizontalIcon,
  XIcon,
  LogOutIcon,
  ShoppingBagIcon
} from 'lucide-react';

import { useOrders } from '../../store/OrdersContext';
import { OwnerProfileModal } from '../ui/OwnerProfileModal';

interface NavItem {
  to: string;
  label: string;
  badgeKey?: 'loading' | 'orders';
  icon: ComponentType<{
    className?: string;
    strokeWidth?: number;
  }>;
}

interface NavSection {
  id: string;
  title: string;
  items: NavItem[];
}

const navSections: NavSection[] = [
  {
    id: 'main',
    title: 'MAIN',
    items: [
      {
        to: '/',
        label: 'Overview',
        icon: LayoutDashboardIcon
      },
      {
        to: '/orders',
        label: 'Orders',
        badgeKey: 'orders',
        icon: ShoppingBagIcon
      },
      {
        to: '/loading',
        label: 'Loading Hub',
        badgeKey: 'loading',
        icon: PackageOpenIcon
      },
      {
        to: '/trips',
        label: 'Trips & Routes',
        icon: RouteIcon
      }
    ]
  },
  {
    id: 'operations',
    title: 'OPERATIONS',
    items: [
      {
        to: '/fleet',
        label: 'Lorries',
        icon: TruckIcon
      },
      {
        to: '/drivers',
        label: 'Drivers',
        icon: UsersIcon
      },
      {
        to: '/loading-parties',
        label: 'Loading Parties',
        icon: Building2Icon
      },
      {
        to: '/unloading-parties',
        label: 'Unloading Parties',
        icon: MapPinnedIcon
      }
    ]
  },
  {
    id: 'finance',
    title: 'FINANCE',
    items: [
      {
        to: '/payments',
        label: 'Payments',
        icon: CreditCardIcon
      },
      {
        to: '/expenses',
        label: 'Trip Expenses',
        icon: WalletCardsIcon
      },
      {
        to: '/reports',
        label: 'Reports & Analytics',
        icon: FileTextIcon
      },
      {
        to: '/settings?tab=pricing',
        label: 'Settings & Rates',
        icon: SlidersHorizontalIcon
      }
    ]
  }
];

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export function Sidebar({ open, onClose }: SidebarProps) {
  const navigate = useNavigate();
  const { trips, orders } = useOrders();
  const [ownerModalOpen, setOwnerModalOpen] = useState(false);

  const loadingCount = trips.filter((t) => t.status === 'loading').length;
  const newOrdersCount = orders.filter((o) => o.status === 'placed').length;

  const handleLogout = () => {
    localStorage.removeItem('isAuthenticated');
    localStorage.removeItem('userRole');
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('username');
    localStorage.removeItem('name');
    navigate('/login');
  };

  const userName = localStorage.getItem('name') || 'Owner';
  const userRole = localStorage.getItem('userRole') || 'Administrator';

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md lg:hidden transition-opacity duration-300"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Desktop Layout Rail Spacer: 12px outer left margin + 64px rail width + 12px outer right margin = 88px */}
      <div className="hidden lg:block shrink-0 w-[88px] h-full pointer-events-none" />

      {/* ==============================================================
          DESKTOP: Ultra-Slim Liquid Glass Navigation Rail (64px width)
          ============================================================== */}
      <aside
        className="hidden lg:flex fixed z-[60] top-3 bottom-3 left-3 w-16 flex-col items-center justify-between rounded-[24px] border border-white/[0.08] text-neutral-100 py-3.5 select-none transition-all"
        style={{
          backgroundColor: 'rgba(14, 17, 22, 0.68)',
          backdropFilter: 'blur(24px) saturate(140%)',
          WebkitBackdropFilter: 'blur(24px) saturate(140%)',
          boxShadow:
            '0 20px 48px rgba(0, 0, 0, 0.6), inset 0 1px 1px 0 rgba(255, 255, 255, 0.12), inset 0 0 0 1px rgba(255, 255, 255, 0.04)'
        }}
        aria-label="Sidebar Navigation"
      >
        {/* Top: SGSP Gold-and-White Logo (36px, without surrounding badge) */}
        <div className="shrink-0 flex items-center justify-center w-full px-2">
          <NavLink
            to="/"
            className="group/logo relative flex h-11 w-11 items-center justify-center rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B82E]"
            title="SGSP Logistics Dashboard"
            aria-label="SGSP Dashboard Overview"
          >
            <img
              src="/sidebar-logo.png"
              alt="SGSP Logo"
              className="h-[36px] w-[36px] object-contain drop-shadow-[0_2px_8px_rgba(245,184,46,0.45)] select-none transition-transform duration-[180ms] ease-out group-hover/logo:scale-108"
            />
            {/* Tooltip */}
            <div
              role="tooltip"
              className="pointer-events-none absolute left-[calc(100%+14px)] top-1/2 -translate-y-1/2 z-50 flex items-center gap-2 whitespace-nowrap rounded-xl border border-white/[0.1] bg-[#0E1116]/95 px-3 py-1.5 text-xs font-bold text-white shadow-[0_12px_28px_rgba(0,0,0,0.65)] backdrop-blur-xl opacity-0 scale-95 transition-all duration-[180ms] ease-out group-hover/logo:opacity-100 group-hover/logo:scale-100 group-focus-visible/logo:opacity-100 group-focus-visible/logo:scale-100"
            >
              <span className="text-[#F5B82E] font-black tracking-wider">SGSP</span>
              <span className="text-white/80">Command Center</span>
              <span className="absolute -left-1 top-1/2 -translate-y-1/2 h-2 w-2 rotate-45 border-l border-b border-white/[0.1] bg-[#0E1116]" />
            </div>
          </NavLink>
        </div>

        {/* Hairline Divider */}
        <div className="w-8 h-[1px] bg-white/[0.08] my-2 shrink-0" />

        {/* Center: Navigation Items (Precisely Centered 44×44px Targets, No text clutter) */}
        <div className="flex-1 w-full flex flex-col items-center justify-start gap-1 overflow-y-auto overflow-x-hidden px-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          {navSections.map((section, sIdx) => (
            <div key={section.id} className="w-full flex flex-col items-center">
              {/* Group separator between sections */}
              {sIdx > 0 && <div className="w-7 h-[1px] bg-white/[0.06] my-1.5 shrink-0" />}

              <div className="w-full flex flex-col items-center gap-1">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const badgeNum =
                    item.badgeKey === 'loading'
                      ? loadingCount
                      : item.badgeKey === 'orders'
                      ? newOrdersCount
                      : 0;

                  return (
                    <div key={item.to} className="relative group/navitem flex items-center justify-center">
                      <NavLink
                        to={item.to}
                        end={item.to === '/'}
                        aria-label={item.label}
                        className={({ isActive }) =>
                          `relative flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-2xl transition-all duration-[180ms] ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B82E] ${
                            isActive
                              ? 'bg-[#F5B82E]/15 border border-[#F5B82E]/35 text-[#F5B82E] shadow-[0_0_16px_rgba(245,184,46,0.22)]'
                              : 'border border-transparent text-white/65 hover:text-[#F5B82E] hover:bg-[#F5B82E]/10 hover:border-[#F5B82E]/25 hover:shadow-[0_0_12px_rgba(245,184,46,0.15)]'
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            {/* Small Left Active Indicator */}
                            {isActive && (
                              <span className="absolute left-[-6px] top-1/2 -translate-y-1/2 h-5 w-[3px] rounded-r-full bg-[#F5B82E] shadow-[0_0_8px_rgba(245,184,46,0.9)]" />
                            )}

                            {/* 20px Lucide Outline Icon */}
                            <Icon
                              className={`h-5 w-5 transition-transform duration-[180ms] ease-out group-hover/navitem:scale-108 ${
                                isActive
                                  ? 'text-[#F5B82E] drop-shadow-[0_2px_8px_rgba(245,184,46,0.5)]'
                                  : 'text-white/65 group-hover/navitem:text-[#F5B82E]'
                              }`}
                              strokeWidth={1.8}
                            />

                            {/* Micro Notification Dot */}
                            {badgeNum > 0 && (
                              <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-[#0E1116] shadow-[0_0_6px_#34D399]" />
                            )}
                          </>
                        )}
                      </NavLink>

                      {/* Accessible Liquid Glass Floating Tooltip (Hover & Keyboard Focus) */}
                      <div
                        role="tooltip"
                        className="pointer-events-none absolute left-[calc(100%+14px)] top-1/2 -translate-y-1/2 z-50 flex items-center gap-2 whitespace-nowrap rounded-xl border border-white/[0.1] bg-[#0E1116]/95 px-3 py-1.5 text-xs font-semibold text-white shadow-[0_12px_28px_rgba(0,0,0,0.65)] backdrop-blur-xl opacity-0 scale-95 transition-all duration-[180ms] ease-out group-hover/navitem:opacity-100 group-hover/navitem:scale-100 group-focus-visible/navitem:opacity-100 group-focus-visible/navitem:scale-100"
                      >
                        <span>{item.label}</span>
                        {badgeNum > 0 && (
                          <span className="rounded-full bg-[#F5B82E]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#F5B82E] border border-[#F5B82E]/30">
                            {badgeNum}
                          </span>
                        )}
                        {/* Caret */}
                        <span className="absolute -left-1 top-1/2 -translate-y-1/2 h-2 w-2 rotate-45 border-l border-b border-white/[0.1] bg-[#0E1116]" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Bottom Hairline Divider */}
        <div className="w-8 h-[1px] bg-white/[0.08] my-2 shrink-0" />

        {/* Bottom: Anchored Crown Button (Owner Profile) & Logout */}
        <div className="shrink-0 flex flex-col items-center gap-1.5 w-full">
          <div className="relative group/owner flex items-center justify-center">
            <button
              type="button"
              onClick={() => setOwnerModalOpen(true)}
              className="flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-2xl border border-white/[0.08] bg-white/[0.04] text-[#F5B82E] text-sm shadow-inner hover:border-[#F5B82E]/40 hover:bg-[#F5B82E]/15 hover:shadow-[0_0_14px_rgba(245,184,46,0.3)] hover:scale-105 active:scale-95 transition-all duration-[180ms] ease-out cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B82E]"
              aria-label="View Owner Profile"
            >
              👑
            </button>

            {/* Owner Tooltip */}
            <div
              role="tooltip"
              className="pointer-events-none absolute left-[calc(100%+14px)] top-1/2 -translate-y-1/2 z-50 flex flex-col whitespace-nowrap rounded-xl border border-white/[0.1] bg-[#0E1116]/95 px-3 py-1.5 text-xs shadow-[0_12px_28px_rgba(0,0,0,0.65)] backdrop-blur-xl opacity-0 scale-95 transition-all duration-[180ms] ease-out group-hover/owner:opacity-100 group-hover/owner:scale-100 group-focus-visible/owner:opacity-100 group-focus-visible/owner:scale-100"
            >
              <span className="font-bold text-white flex items-center gap-1.5">
                <span className="text-[#F5B82E]">👑</span> {userName}
              </span>
              <span className="text-[10px] text-neutral-400 capitalize">{userRole}</span>
              <span className="absolute -left-1 top-1/2 -translate-y-1/2 h-2 w-2 rotate-45 border-l border-b border-white/[0.1] bg-[#0E1116]" />
            </div>
          </div>

          {/* Quick Sign Out Action */}
          <div className="relative group/logout flex items-center justify-center">
            <button
              type="button"
              onClick={handleLogout}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-transparent text-white/50 hover:text-red-400 hover:bg-red-500/10 hover:border-red-500/20 active:scale-95 transition-all duration-[180ms] ease-out cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
              aria-label="Sign Out"
            >
              <LogOutIcon className="h-4 w-4" />
            </button>

            {/* Sign Out Tooltip */}
            <div
              role="tooltip"
              className="pointer-events-none absolute left-[calc(100%+14px)] top-1/2 -translate-y-1/2 z-50 flex items-center whitespace-nowrap rounded-xl border border-white/[0.1] bg-[#0E1116]/95 px-3 py-1.5 text-xs font-semibold text-red-400 shadow-[0_12px_28px_rgba(0,0,0,0.65)] backdrop-blur-xl opacity-0 scale-95 transition-all duration-[180ms] ease-out group-hover/logout:opacity-100 group-hover/logout:scale-100 group-focus-visible/logout:opacity-100 group-focus-visible/logout:scale-100"
            >
              <span>Sign Out</span>
              <span className="absolute -left-1 top-1/2 -translate-y-1/2 h-2 w-2 rotate-45 border-l border-b border-white/[0.1] bg-[#0E1116]" />
            </div>
          </div>
        </div>
      </aside>

      {/* ==============================================================
          MOBILE: Compact Liquid Glass Drawer (Screens < lg)
          ============================================================== */}
      <aside
        className={`lg:hidden fixed inset-y-3 left-3 z-[60] w-64 flex flex-col rounded-[24px] border border-white/[0.08] text-neutral-100 p-4 transition-transform duration-300 ease-out select-none shadow-[0_24px_60px_rgba(0,0,0,0.85)] ${
          open ? 'translate-x-0' : '-translate-x-[calc(100%+16px)]'
        }`}
        style={{
          backgroundColor: 'rgba(14, 17, 22, 0.92)',
          backdropFilter: 'blur(24px) saturate(140%)',
          WebkitBackdropFilter: 'blur(24px) saturate(140%)'
        }}
        aria-label="Mobile Navigation Drawer"
      >
        {/* Mobile Header: Logo, Brand & Close Button */}
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-3 shrink-0">
          <NavLink
            to="/"
            onClick={onClose}
            className="flex items-center gap-2.5 focus:outline-none"
          >
            <img
              src="/sidebar-logo.png"
              alt="SGSP Logo"
              className="h-[36px] w-[36px] object-contain drop-shadow-[0_2px_8px_rgba(245,184,46,0.45)] select-none"
            />
            <div className="leading-tight">
              <p className="text-sm font-black tracking-[0.2em]">
                <span className="text-white">SG</span>
                <span className="text-[#F5B82E]">SP</span>
              </p>
              <p className="text-[8px] font-bold uppercase tracking-[0.16em] text-neutral-400">
                Logistics Command
              </p>
            </div>
          </NavLink>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.04] text-neutral-400 hover:text-white hover:bg-white/[0.1] transition-all cursor-pointer"
            aria-label="Close navigation"
          >
            <XIcon className="h-4 w-4" />
          </button>
        </div>

        {/* Mobile Navigation List */}
        <div className="flex-1 overflow-y-auto space-y-4 py-3 ti-scroll">
          {navSections.map((section) => (
            <div key={section.id} className="space-y-1">
              <p className="px-2 text-[10px] font-bold tracking-widest text-neutral-500 uppercase">
                {section.title}
              </p>
              <div className="space-y-1">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const badgeNum =
                    item.badgeKey === 'loading'
                      ? loadingCount
                      : item.badgeKey === 'orders'
                      ? newOrdersCount
                      : 0;

                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.to === '/'}
                      onClick={onClose}
                      className={({ isActive }) =>
                        `flex items-center justify-between h-11 px-3 rounded-xl transition-all duration-[180ms] ${
                          isActive
                            ? 'bg-[#F5B82E]/15 border border-[#F5B82E]/35 text-[#F5B82E] font-bold shadow-[0_0_14px_rgba(245,184,46,0.2)]'
                            : 'text-white/65 hover:text-white hover:bg-white/[0.06] border border-transparent font-medium'
                        }`
                      }
                    >
                      <div className="flex items-center gap-3">
                        <Icon className="h-5 w-5 shrink-0" strokeWidth={1.8} />
                        <span className="text-xs">{item.label}</span>
                      </div>
                      {badgeNum > 0 && (
                        <span className="rounded-full bg-[#F5B82E]/20 px-2 py-0.5 text-[10px] font-bold text-[#F5B82E] border border-[#F5B82E]/30">
                          {badgeNum}
                        </span>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Mobile Footer: Crown Profile & Sign Out */}
        <div className="border-t border-white/[0.08] pt-3 shrink-0 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              onClose();
              setOwnerModalOpen(true);
            }}
            className="flex items-center gap-2.5 p-1 rounded-xl hover:bg-white/[0.06] transition-all text-left"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] border border-white/[0.1] text-sm text-[#F5B82E]">
              👑
            </div>
            <div className="leading-tight">
              <p className="text-xs font-bold text-white truncate max-w-[120px]">{userName}</p>
              <p className="text-[10px] text-neutral-400 capitalize">{userRole}</p>
            </div>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] text-white/50 hover:text-red-400 hover:bg-red-500/10 hover:border-red-500/20 transition-all"
            title="Sign Out"
          >
            <LogOutIcon className="h-4 w-4" />
          </button>
        </div>
      </aside>

      {/* Owner Profile API Modal */}
      <OwnerProfileModal
        isOpen={ownerModalOpen}
        onClose={() => setOwnerModalOpen(false)}
      />
    </>
  );
}
