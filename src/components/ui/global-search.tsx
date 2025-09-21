import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { 
  Search, 
  Calculator, 
  Calendar, 
  Settings, 
  Users, 
  Building2, 
  Handshake, 
  FileText, 
  TrendingUp,
  MessageSquare,
  UserCheck,
  BarChart3,
  Bell,
  Shield,
  Palette,
  UserCircle2,
  DollarSign,
  Plus,
  Filter,
  Download,
  Archive
} from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command-dialog";

interface SearchResult {
  id: string;
  title: string;
  subtitle?: string;
  icon: React.ComponentType<any>;
  action: () => void;
  group: string;
}

interface GlobalSearchProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function GlobalSearch({ open: externalOpen, onOpenChange }: GlobalSearchProps = {}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const navigate = useNavigate();
  
  // Use external open state if provided, otherwise use internal
  const open = externalOpen !== undefined ? externalOpen : internalOpen;
  const setOpen = onOpenChange || setInternalOpen;

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen(!open);
      }
    };

    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const runCommand = (command: () => void) => {
    setOpen(false);
    command();
  };

  const searchResults: SearchResult[] = [
    // Navigation - Core Pages
    {
      id: "dashboard",
      title: "Dashboard",
      subtitle: "Overview and analytics",
      icon: BarChart3,
      action: () => navigate("/app"),
      group: "Navigation"
    },
    {
      id: "properties",
      title: "Properties",
      subtitle: "View and manage listings",
      icon: Building2,
      action: () => navigate("/app/properties"),
      group: "Navigation"
    },
    {
      id: "leads",
      title: "Leads", 
      subtitle: "Manage prospects",
      icon: Users,
      action: () => navigate("/app/leads"),
      group: "Navigation"
    },
    {
      id: "clients",
      title: "Clients",
      subtitle: "Client management",
      icon: UserCircle2,
      action: () => navigate("/app/clients"),
      group: "Navigation"
    },
    {
      id: "deals",
      title: "Deals",
      subtitle: "Track sales pipeline",
      icon: Handshake,
      action: () => navigate("/app/deals"),
      group: "Navigation"
    },
    {
      id: "calendar",
      title: "Calendar",
      subtitle: "Schedule appointments",
      icon: Calendar,
      action: () => navigate("/app/calendar"),
      group: "Navigation"
    },
    {
      id: "messages",
      title: "Messages",
      subtitle: "Communication hub",
      icon: MessageSquare,
      action: () => navigate("/app/messages"),
      group: "Navigation"
    },
    {
      id: "documents",
      title: "Documents",
      subtitle: "Manage files and contracts",
      icon: FileText,
      action: () => navigate("/app/documents"),
      group: "Navigation"
    },
    {
      id: "finance",
      title: "Finance",
      subtitle: "Invoices and commissions",
      icon: TrendingUp,
      action: () => navigate("/app/finance"),
      group: "Navigation"
    },
    {
      id: "team",
      title: "Team",
      subtitle: "Team management",
      icon: UserCheck,
      action: () => navigate("/app/team"),
      group: "Navigation"
    },
    {
      id: "reports",
      title: "Reports & Analytics",
      subtitle: "Business insights",
      icon: BarChart3,
      action: () => navigate("/app/reports"),
      group: "Navigation"
    },
    {
      id: "notifications",
      title: "Notifications",
      subtitle: "Stay updated",
      icon: Bell,
      action: () => navigate("/app/notifications"),
      group: "Navigation"
    },
    
    // Quick Actions
    {
      id: "new-property",
      title: "Add New Property",
      subtitle: "Create a new listing",
      icon: Plus,
      action: () => {
        navigate("/app/properties");
        // This would trigger a "new property" action
      },
      group: "Quick Actions"
    },
    {
      id: "new-lead",
      title: "Add New Lead",
      subtitle: "Create a new prospect",
      icon: Plus,
      action: () => {
        navigate("/app/leads");
        // This would trigger a "new lead" action
      },
      group: "Quick Actions"
    },
    {
      id: "new-deal",
      title: "Add New Deal",
      subtitle: "Create a new deal",
      icon: Plus,
      action: () => {
        navigate("/app/deals");
        // This would trigger a "new deal" action
      },
      group: "Quick Actions"
    },
    {
      id: "new-appointment",
      title: "Schedule Appointment",
      subtitle: "Book a new meeting",
      icon: Calendar,
      action: () => {
        navigate("/app/calendar");
        // This would trigger a "new appointment" action
      },
      group: "Quick Actions"
    },
    {
      id: "export-data",
      title: "Export Data",
      subtitle: "Download reports",
      icon: Download,
      action: () => {
        navigate("/app/reports");
        // This would trigger an export action
      },
      group: "Quick Actions"
    },
    
    // Settings & Admin
    {
      id: "settings",
      title: "Settings",
      subtitle: "Configure your CRM",
      icon: Settings,
      action: () => navigate("/app/settings"),
      group: "Settings"
    },
    {
      id: "permissions",
      title: "Permissions",
      subtitle: "Manage user access",
      icon: Shield,
      action: () => navigate("/app/permissions"),
      group: "Settings"
    },
    {
      id: "brand-ux",
      title: "Brand & UX",
      subtitle: "Customize appearance",
      icon: Palette,
      action: () => navigate("/app/brand-ux"),
      group: "Settings"
    }
  ];

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder="Search pages, create records, or find settings..." />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>
        
        {["Navigation", "Quick Actions", "Settings"].map((group) => {
          const groupResults = searchResults.filter(r => r.group === group);
          if (groupResults.length === 0) return null;
          
          return (
            <CommandGroup key={group} heading={group}>
              {groupResults.map((result) => (
                <CommandItem
                  key={result.id}
                  onSelect={() => runCommand(result.action)}
                >
                  <result.icon className="mr-2 h-4 w-4" />
                  <div className="flex flex-col">
                    <span>{result.title}</span>
                    {result.subtitle && (
                      <span className="text-xs text-muted-foreground">{result.subtitle}</span>
                    )}
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          );
        })}
      </CommandList>
    </CommandDialog>
  );
}
