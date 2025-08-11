import { ReactNode } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

const navItems = [
  { to: "/app", label: "Dashboard" },
  { to: "/app/properties", label: "Properties" },
  { to: "/app/leads", label: "Leads" },
  { to: "/app/deals", label: "Deals" },
  { to: "/app/calendar", label: "Calendar" },
  { to: "/app/finance", label: "Finance" },
  { to: "/app/team", label: "Team" },
  { to: "/app/reports", label: "Reports" },
  { to: "/app/settings", label: "Settings" },
];

export function AppShell({ children }: { children: ReactNode }) {
  const signOut = async () => {
    await supabase.auth.signOut();
    window.location.href = "/";
  };

  return (
    <div className="min-h-screen grid md:grid-cols-[240px_1fr] bg-background text-foreground">
      <aside className="hidden md:block border-r">
        <div className="p-4 font-bold">DealHaven CRM</div>
        <nav className="px-2 py-2 space-y-1 text-sm">
          {navItems.map((it) => (
            <NavLink
              key={it.to}
              to={it.to}
              className={({ isActive }) =>
                `block rounded-md px-3 py-2 transition ${isActive ? 'bg-accent text-accent-foreground' : 'hover:bg-muted'}`
              }
              end={it.to === "/app"}
            >
              {it.label}
            </NavLink>
          ))}
        </nav>
        <div className="p-4">
          <Button variant="outline" className="w-full" onClick={signOut}>Sign out</Button>
        </div>
      </aside>
      <div className="flex flex-col min-h-screen">
        <header className="md:hidden border-b">
          <div className="container mx-auto h-14 flex items-center justify-between">
            <a href="/" className="font-bold">DealHaven CRM</a>
            <Button size="sm" onClick={signOut}>Sign out</Button>
          </div>
        </header>
        <main className="container mx-auto flex-1 py-6">
          {children}
        </main>
      </div>
    </div>
  );
}

export function AppShellLayout() {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}
