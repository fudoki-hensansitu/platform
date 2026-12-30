import { ArrowSquareOutIcon, BookOpenIcon, ChartBarIcon, HouseIcon, KeyIcon, SignOutIcon, UserCircleIcon, type Icon } from '@phosphor-icons/react';
import { Link } from '@void/react';
import type { ReactNode } from 'react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { Initial } from '@/components/initial';
import { Logo } from '@/components/logo';
import { DOCS } from '@/lib/links';
import type { Viewer } from '@/lib/viewer';

type Section = 'home' | 'keys' | 'usage' | 'account';

const NAV: { id: Exclude<Section, 'account'>; label: string; icon: Icon; href: string }[] = [
  { id: 'home', label: 'ホーム', icon: HouseIcon, href: '/' },
  { id: 'keys', label: 'API キー', icon: KeyIcon, href: '/api-keys' },
  { id: 'usage', label: '使用量', icon: ChartBarIcon, href: '/usage' },
];

const logOut = () =>
  fetch('/logout', { method: 'POST' })
    .then((res) => res.json() as Promise<{ url: string }>)
    .then(({ url }) => window.location.assign(url))
    .catch(() => window.location.assign('/'));

function NavUser({ viewer, active }: { viewer: Viewer; active: boolean }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<SidebarMenuButton size="lg" isActive={active} className="data-popup-open:bg-sidebar-accent" />}>
        <Initial name={viewer.name} />
        <span className="grid min-w-0 flex-1 leading-[1.3]">
          <span className="truncate font-medium">{viewer.name}</span>
          <span className="truncate text-xs text-muted-foreground">{viewer.email}</span>
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-(--anchor-width) min-w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="truncate">{viewer.email}</DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href="/account" aria-current={active ? 'page' : undefined} />}>
          <UserCircleIcon />
          アカウント
        </DropdownMenuItem>
        <DropdownMenuItem onClick={logOut}>
          <SignOutIcon />
          ログアウト
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function AppSidebar({ active, viewer }: { active: Section; viewer: Viewer | null }) {
  return (
    <Sidebar>
      <SidebarHeader className="px-4 pt-4">
        <Link href="/" className="flex h-12 items-center rounded-lg px-2">
          <Logo className="h-6 w-auto text-primary" />
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup className="px-4">
          <SidebarMenu>
            {NAV.map(({ id, label, icon: NavIcon, href }) => (
              <SidebarMenuItem key={id}>
                <SidebarMenuButton isActive={id === active} render={<Link href={href} aria-current={id === active ? 'page' : undefined} />}>
                  <NavIcon />
                  <span>{label}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="px-4">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton render={<a href={DOCS} target="_blank" rel="noopener" />}>
              <BookOpenIcon />
              <span>ドキュメント</span>
              <ArrowSquareOutIcon className="ms-auto text-muted-foreground" aria-hidden="true" />
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>{viewer && <NavUser viewer={viewer} active={active === 'account'} />}</SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

export function AppShell({ active, viewer, children }: { active: Section; viewer: Viewer | null; children: ReactNode }) {
  return (
    <SidebarProvider>
      <AppSidebar active={active} viewer={viewer} />
      <SidebarInset>
        <header className="flex h-14 items-center gap-2 border-b px-4 md:hidden">
          <SidebarTrigger />
          <Link href="/" className="flex items-center">
            <Logo className="h-6 w-auto text-primary" />
          </Link>
        </header>
        <div className="mx-auto w-full max-w-[816px] px-4 pt-6 pb-16 md:px-12 md:pt-10">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
