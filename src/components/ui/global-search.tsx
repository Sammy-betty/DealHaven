import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Calculator, Calendar, Settings, Users, Building2, Handshake, FileText, TrendingUp } from "lucide-react";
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

export function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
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
    // Navigation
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
      id: "finance",
      title: "Finance",
      subtitle: "Invoices and commissions",
      icon: TrendingUp,
      action: () => navigate("/app/finance"),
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
    
    // Quick Actions
    {
      id: "new-property",
      title: "Add New Property",
      subtitle: "Create a new listing",
      icon: Building2,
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
      icon: Users,
      action: () => {
        navigate("/app/leads");
        // This would trigger a "new lead" action
      },
      group: "Quick Actions"
    },
    
    // Settings
    {
      id: "settings",
      title: "Settings",
      subtitle: "Configure your CRM",
      icon: Settings,
      action: () => navigate("/app/settings"),
      group: "Settings"
    }
  ];

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder="Search properties, leads, deals..." />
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