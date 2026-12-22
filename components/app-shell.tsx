import { ArrowSquareOutIcon, BookOpenIcon, ChartBarIcon, KeyIcon, SignOutIcon, UserCircleIcon, type Icon } from '@phosphor-icons/react';
import { Link } from '@void/react';
import type { ReactNode } from 'react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { Logo } from '@/components/logo';
import { DOCS } from '@/lib/links';
import type { Viewer } from '@/lib/viewer';

type Section = 'keys' | 'usage' | 'account';

const NAV: { id: Section; label: string; icon: Icon; href: string | null }[] = [
  { id: 'keys', label: 'API キー', icon: KeyIcon, href: '/' },
  { id: 'usage', label: '使用量', icon: ChartBarIcon, href: null },
  { id: 'account', label: 'アカウント', icon: UserCircleIcon, href: '/account' },
];

function NavUser({ viewer }: { viewer: Viewer }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<SidebarMenuButton size="lg" className="data-popup-open:bg-sidebar-accent" />}>
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-secondary text-base font-medium text-secondary-foreground">{viewer.name.slice(0, 1).toUpperCase()}</span>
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
        <form method="post" action="/logout">
          <DropdownMenuItem nativeButton render={<button type="submit" className="w-full" />}>
            <SignOutIcon />
            ログアウト
          </DropdownMenuItem>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function AppSidebar({ active, viewer }: { active: Section; viewer: Viewer }) {
  return (
    <Sidebar>
      <SidebarHeader className="pt-4">
        <Link href="/" className="flex h-12 items-center rounded-lg px-2">
          <Logo className="h-6 w-auto text-primary" />
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu>
            {NAV.map(({ id, label, icon: NavIcon, href }) => (
              <SidebarMenuItem key={id}>
                {href ? (
                  <SidebarMenuButton isActive={id === active} render={<Link href={href} aria-current={id === active ? 'page' : undefined} />}>
                    <NavIcon />
                    <span>{label}</span>
                  </SidebarMenuButton>
                ) : (
                  <SidebarMenuButton disabled className="disabled:text-muted-foreground disabled:opacity-100">
                    <NavIcon />
                    <span>
                      {label}
                      <span className="sr-only">（準備中）</span>
                    </span>
                  </SidebarMenuButton>
                )}
              </SidebarMenuItem>
            ))}
            <SidebarMenuItem>
              <SidebarMenuButton render={<a href={DOCS} target="_blank" rel="noopener" />}>
                <BookOpenIcon />
                <span>ドキュメント</span>
                <ArrowSquareOutIcon className="ms-auto text-muted-foreground" aria-hidden="true" />
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <NavUser viewer={viewer} />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

export function AppShell({ active, viewer, children }: { active: Section; viewer: Viewer; children: ReactNode }) {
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
        <div className="w-full max-w-[960px] px-4 pt-6 pb-16 md:px-12 md:pt-10">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
