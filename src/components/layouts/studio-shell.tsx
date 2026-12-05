"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  FileText,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Users,
  X,
} from "lucide-react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/clients", label: "Clients", icon: Users },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/submissions", label: "Submissions", icon: FileText },
];

export function StudioShell({
  workspaceName,
  userEmail,
  children,
}: {
  workspaceName: string;
  userEmail: string | null;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.push("/login");
      router.refresh();
    }
  }

  const navContent = (
    <div className="flex h-full flex-col justify-between">
      <div className="space-y-6">
        <div className="space-y-1 px-2">
          <Link
            href="/dashboard"
            className="block font-serif text-xl tracking-tight text-foreground"
            onClick={() => setMobileMenuOpen(false)}
          >
            Studio Brief
          </Link>
          <p className="truncate text-xs font-medium text-muted-foreground">
            {workspaceName}
          </p>
        </div>

        <nav aria-label="Studio Navigation" className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-sidebar-accent hover:text-foreground"
                )}
              >
                <Icon className="size-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-sidebar-border pt-4">
        {userEmail ? (
          <div className="px-2">
            <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
              Signed in
            </p>
            <p className="truncate text-xs font-medium text-foreground">
              {userEmail}
            </p>
          </div>
        ) : null}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={loggingOut}
          onClick={handleLogout}
          className="w-full justify-start gap-2.5 text-muted-foreground hover:text-foreground"
        >
          <LogOut className="size-4" />
          {loggingOut ? "Signing out…" : "Sign out"}
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background text-foreground lg:grid lg:grid-cols-[248px_1fr]">
      {/* Desktop Sidebar */}
      <aside className="hidden border-r border-sidebar-border bg-sidebar p-5 lg:block">
        <div className="sticky top-5 h-[calc(100vh-2.5rem)]">{navContent}</div>
      </aside>

      {/* Mobile Header + Drawer */}
      <div className="flex min-h-screen flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-background/95 px-4 py-3 backdrop-blur-xs lg:hidden">
          <div>
            <Link href="/dashboard" className="font-serif text-lg text-foreground">
              Studio Brief
            </Link>
            <p className="text-[11px] text-muted-foreground">{workspaceName}</p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={mobileMenuOpen ? "Close navigation" : "Open navigation"}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            {mobileMenuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </Button>
        </header>

        {mobileMenuOpen ? (
          <div className="border-b border-border bg-sidebar p-4 lg:hidden">
            {navContent}
          </div>
        ) : null}

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-8 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
