import { ReactNode, useState } from "react";
import { Outlet } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { SidebarProvider, SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import { GlobalSearch } from "@/components/ui/global-search";
import { Search } from "lucide-react";

export function AppShell({ children }: { children: ReactNode }) {
  const [searchOpen, setSearchOpen] = useState(false);
  
  const signOut = async () => {
    await supabase.auth.signOut();
    window.location.href = "/";
  };

  const openSearch = () => {
    setSearchOpen(true);
  };

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <AppSidebar />
        <SidebarInset>
          <header className="border-b">
            <div className="container mx-auto h-14 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <SidebarTrigger className="ml-1" />
                <a href="/" className="font-bold">DealHaven CRM</a>
              </div>
              <div className="flex items-center gap-2">
                {/* Mobile Search Button */}
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="sm:hidden"
                  onClick={openSearch}
                >
                  <Search className="h-4 w-4" />
                </Button>
                
                {/* Desktop Search Button */}
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="hidden sm:flex"
                  onClick={openSearch}
                >
                  <Search className="h-4 w-4 mr-2" />
                  Search...
                  <kbd className="ml-2 pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground opacity-100">
                    <span className="text-xs">⌘</span>K
                  </kbd>
                </Button>
                <Button variant="outline" size="sm" asChild>
                  <a href="/">Site</a>
                </Button>
                <Button size="sm" onClick={signOut}>Sign out</Button>
              </div>
            </div>
            <GlobalSearch open={searchOpen} onOpenChange={setSearchOpen} />
          </header>
          <main className="container mx-auto py-6">
            {children}
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}

export function AppShellLayout() {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}
