import { NavLink, useLocation } from "react-router-dom";
import { Home, Building2, Users, Handshake, Calendar as CalendarIcon, Banknote, UsersRound, BarChart3, Settings, Palette, MessageSquare, Bell, FileText, Shield } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarInset,
} from "@/components/ui/sidebar";

const items = [
  { title: "Dashboard", url: "/app", icon: Home },
  { title: "Listings", url: "/app/listings", icon: Building2 },
  { title: "Leads", url: "/app/leads", icon: Users },
  { title: "Clients", url: "/app/clients", icon: Users },
  { title: "Deals", url: "/app/deals", icon: Handshake },
  { title: "Scheduling", url: "/app/calendar", icon: CalendarIcon },
  { title: "Documents", url: "/app/documents", icon: FileText },
  { title: "Finance", url: "/app/finance", icon: Banknote },
  { title: "Messaging", url: "/app/messaging", icon: MessageSquare },
  { title: "Notifications", url: "/app/notifications", icon: Bell },
  { title: "Analytics", url: "/app/analytics", icon: BarChart3 },
  { title: "Team", url: "/app/team", icon: UsersRound },
  { title: "Permissions", url: "/app/permissions", icon: Shield },
  { title: "Brand & UX", url: "/app/brand-ux", icon: Palette },
  { title: "Settings", url: "/app/settings", icon: Settings },
];

export function AppSidebar() {
  const location = useLocation();
  const currentPath = location.pathname;

  return (
    <Sidebar collapsible="icon">
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>DealHaven</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => {
                const isActive = item.url === "/app" ? currentPath === "/app" : currentPath.startsWith(item.url);
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild isActive={isActive} tooltip={item.title}>
                      <NavLink to={item.url} end={item.url === "/app"}>
                        <item.icon />
                        <span>{item.title}</span>
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
