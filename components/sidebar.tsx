'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { useSession, signOut } from 'next-auth/react';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  Search,
  Map,
  Crosshair,
  BarChart3,
  Download,
  User,
  LogOut,
  DollarSign,
  Users,
  Target,
  MapPin,
  ArrowLeftRight,
  ClipboardEdit,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/dashboard/buscar', label: 'Buscar Partidas', icon: Search },
  { href: '/dashboard/manual', label: 'Registro Manual', icon: ClipboardEdit },
  { href: '/dashboard/heatmap', label: 'Heatmap Analyzer', icon: Map },
  { href: '/dashboard/death-tracker', label: 'Death Tracker', icon: Crosshair },
  { href: '/dashboard/gaps', label: 'Map Gap Analysis', icon: MapPin },
  { href: '/dashboard/economia', label: 'Economía', icon: DollarSign },
  { href: '/dashboard/equipo', label: 'Análisis de Equipo', icon: Users },
  { href: '/dashboard/rivales', label: 'Análisis de Rivales', icon: Target },
  { href: '/dashboard/comparar', label: 'Comparar Partidas', icon: ArrowLeftRight },
  { href: '/dashboard/stats', label: 'Estadísticas', icon: BarChart3 },
  { href: '/dashboard/exportar', label: 'Exportar', icon: Download },
  { href: '/dashboard/perfil', label: 'Mi Perfil', icon: User },
];

export function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession() || {};

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-2 py-4">
        <div className="relative h-10 w-10">
          <Image src="/logo.png" alt="ValoAnalytics Pro" fill className="object-contain" />
        </div>
        <div>
          <h2 className="font-display text-lg font-bold tracking-tight text-primary">
            ValoAnalytics
          </h2>
          <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Pro</p>
        </div>
      </div>

      <nav className="mt-4 flex-1 space-y-1">
        {navItems.map((item) => {
          const isActive = pathname === item.href || pathname?.startsWith?.(item.href + '/');
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-fast',
                isActive
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:bg-accent hover:text-foreground'
              )}
            >
              <Icon className="h-4 w-4 flex-shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-border pt-4 mt-4">
        <div className="flex items-center gap-3 px-3 py-2">
          <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center">
            <span className="text-xs font-bold text-primary">
              {session?.user?.name?.[0]?.toUpperCase?.() ?? 'U'}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{session?.user?.name ?? 'Usuario'}</p>
            <p className="text-xs text-muted-foreground truncate">{session?.user?.email ?? ''}</p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start gap-3 mt-1 text-muted-foreground hover:text-destructive"
          onClick={() => signOut?.({ callbackUrl: '/login' })}
        >
          <LogOut className="h-4 w-4" />
          Cerrar sesión
        </Button>
      </div>
    </div>
  );
}
