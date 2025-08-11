import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";

export default function Auth() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [loading, setLoading] = useState(false);
  const [signin, setSignin] = useState({ email: "", password: "" });
  const [signup, setSignup] = useState({ email: "", password: "" });

  // SEO
  useEffect(() => {
    document.title = "Sign in | DealHaven CRM";
    const desc = "Login or create an account to access your Real Estate CRM.";
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute("content", desc);
    else {
      const m = document.createElement("meta");
      m.setAttribute("name", "description");
      m.setAttribute("content", desc);
      document.head.appendChild(m);
    }
    const canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    const href = window.location.origin + "/auth";
    if (canonical) canonical.href = href; else {
      const link = document.createElement("link");
      link.setAttribute("rel", "canonical");
      link.setAttribute("href", href);
      document.head.appendChild(link);
    }
  }, []);

  useEffect(() => {
    if (session) navigate("/app", { replace: true });
  }, [session, navigate]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: signin.email,
      password: signin.password,
    });
    setLoading(false);
    if (error) {
      toast({ title: "Sign in failed", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Welcome back" });
      navigate("/app", { replace: true });
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const redirectUrl = `${window.location.origin}/`;
    const { error } = await supabase.auth.signUp({
      email: signup.email,
      password: signup.password,
      options: { emailRedirectTo: redirectUrl },
    });
    setLoading(false);
    if (error) {
      toast({ title: "Sign up failed", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Confirm your email", description: "Check your inbox to complete sign up." });
    }
  };

  return (
    <main className="min-h-screen bg-background text-foreground grid place-items-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-center">DealHaven CRM</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="signin">
            <TabsList className="grid grid-cols-2 w-full">
              <TabsTrigger value="signin">Sign in</TabsTrigger>
              <TabsTrigger value="signup">Sign up</TabsTrigger>
            </TabsList>
            <TabsContent value="signin">
              <form className="grid gap-4 mt-4" onSubmit={handleSignIn}>
                <div className="grid gap-2">
                  <Label htmlFor="email-in">Email</Label>
                  <Input id="email-in" type="email" placeholder="you@example.com" value={signin.email} onChange={(e) => setSignin({ ...signin, email: e.target.value })} required />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="password-in">Password</Label>
                  <Input id="password-in" type="password" value={signin.password} onChange={(e) => setSignin({ ...signin, password: e.target.value })} required />
                </div>
                <Button type="submit" disabled={loading} variant="hero" className="w-full">{loading ? "Signing in..." : "Sign in"}</Button>
              </form>
            </TabsContent>
            <TabsContent value="signup">
              <form className="grid gap-4 mt-4" onSubmit={handleSignUp}>
                <div className="grid gap-2">
                  <Label htmlFor="email-up">Email</Label>
                  <Input id="email-up" type="email" placeholder="you@example.com" value={signup.email} onChange={(e) => setSignup({ ...signup, email: e.target.value })} required />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="password-up">Password</Label>
                  <Input id="password-up" type="password" value={signup.password} onChange={(e) => setSignup({ ...signup, password: e.target.value })} required />
                </div>
                <Button type="submit" disabled={loading} className="w-full">{loading ? "Creating account..." : "Create account"}</Button>
                <p className="text-xs text-muted-foreground text-center">By continuing you agree to our terms and privacy policy.</p>
              </form>
            </TabsContent>
          </Tabs>
          <div className="mt-6 text-center text-sm">
            <a href="/" className="hover:text-primary">Back to site</a>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
