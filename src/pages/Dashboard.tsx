import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export default function Dashboard() {
  const { toast } = useToast();

  // SEO
  useEffect(() => {
    document.title = "Dashboard | DealHaven CRM";
    const desc = "Your Real Estate CRM dashboard.";
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute("content", desc);
  }, []);

  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) toast({ title: "Error signing out", description: error.message, variant: "destructive" });
    else window.location.href = "/";
  };

  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="border-b">
        <div className="container mx-auto h-16 flex items-center justify-between">
          <a href="/" className="font-bold">DealHaven CRM</a>
          <div className="flex items-center gap-3">
            <Button variant="outline" asChild>
              <a href="/">Back to site</a>
            </Button>
            <Button onClick={handleSignOut}>Sign out</Button>
          </div>
        </div>
      </header>
      <section className="container mx-auto py-10">
        <Card>
          <CardHeader>
            <CardTitle>Welcome to your dashboard</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">This is a protected route. You are logged in.</p>
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
