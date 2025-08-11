import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Check, Building2, Users, Calendar, FileSignature, LineChart, Shield, CreditCard } from "lucide-react";
import heroImage from "@/assets/hero-realestate-crm.jpg";
import { toast } from "@/hooks/use-toast";

const Index = () => {
  // SEO
  useEffect(() => {
    document.title = "Real Estate CRM SaaS | DealHaven Suite"; // <60 chars

    const metaDesc = document.querySelector('meta[name="description"]');
    const desc = "All-in-one Real Estate CRM: listings, leads, deals, scheduling, payments & analytics.";
    if (metaDesc) metaDesc.setAttribute("content", desc);
    else {
      const m = document.createElement("meta");
      m.setAttribute("name", "description");
      m.setAttribute("content", desc);
      document.head.appendChild(m);
    }

    const canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    const href = window.location.origin + window.location.pathname;
    if (canonical) canonical.href = href;
    else {
      const link = document.createElement("link");
      link.setAttribute("rel", "canonical");
      link.setAttribute("href", href);
      document.head.appendChild(link);
    }

    // Structured data
    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.text = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: "DealHaven Suite",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      offers: { "@type": "Offer", price: "29", priceCurrency: "USD" },
      description: desc,
      url: window.location.origin,
    });
    document.head.appendChild(script);
    return () => {
      document.head.removeChild(script);
    };
  }, []);

  // Simple lead form (frontend only)
  const [lead, setLead] = useState({ name: "", email: "", agency: "" });
  const onSubmitLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lead.name || !lead.email) {
      toast({ title: "Missing info", description: "Please add your name and email.", variant: "destructive" });
      return;
    }
    toast({ title: "Thanks!", description: "We\u2019ll reach out shortly with your demo details." });
    setLead({ name: "", email: "", agency: "" });
  };

  const features = useMemo(
    () => [
      { icon: Building2, title: "Listings A-Z", desc: "Residential, commercial, rentals & sales with photos, videos, tours." },
      { icon: Users, title: "Leads & Clients", desc: "Profiles, comms tracking, email templates & pipelines." },
      { icon: Calendar, title: "Scheduling", desc: "Showings & appointments with calendar sync and reminders." },
      { icon: FileSignature, title: "Deals & Docs", desc: "Milestones, storage, e-sign workflows & audit logs." },
      { icon: CreditCard, title: "Finance Suite", desc: "Invoices, billing, commissions & payment integrations." },
      { icon: Shield, title: "Security", desc: "2FA, encryption, GDPR & role-based access controls." },
      { icon: LineChart, title: "Analytics", desc: "Sales, listings, activities & financial dashboards." },
    ],
    []
  );

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 backdrop-blur supports-[backdrop-filter]:bg-background/80 border-b">
        <nav className="container mx-auto flex items-center justify-between h-16">
          <a href="#home" className="font-bold text-lg">
            DealHaven <span className="text-transparent bg-clip-text bg-gradient-to-r from-[hsl(var(--brand))] to-[hsl(var(--brand-2))]">Suite</span>
          </a>
          <div className="hidden md:flex items-center gap-6 text-sm">
            <a href="#features" className="hover:text-primary">Features</a>
            <a href="#pricing" className="hover:text-primary">Pricing</a>
            <a href="#faq" className="hover:text-primary">FAQ</a>
            <a href="/auth" className="hover:text-primary">Sign in</a>
            <Button variant="premium" asChild>
              <a href="#demo">Book demo</a>
            </Button>
            <Button variant="hero" asChild>
              <a href="/app">Open app</a>
            </Button>
          </div>
        </nav>
      </header>

      <main id="home">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 -z-10">
            <img src={heroImage} alt="Real Estate CRM hero city skyline" className="w-full h-full object-cover opacity-30" loading="eager" />
          </div>
          <div className="container mx-auto py-20 md:py-28">
            <div className="max-w-3xl">
              <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight mb-6 font-display animate-fade-in">
                Global Real Estate CRM & Management SaaS
              </h1>
              <p className="text-lg md:text-xl text-muted-foreground mb-8">
                Run your agency end-to-end: listings, leads, deals, scheduling, billing and analytics\u2014all in one secure, multi-tenant platform.
              </p>
                <div className="flex flex-col sm:flex-row gap-4">
                  <Button variant="hero" size="lg" asChild>
                    <a href="/app">Open app</a>
                  </Button>
                  <Button variant="outline" size="lg" asChild>
                    <a href="#features">Explore features</a>
                  </Button>
                </div>
              <p className="mt-4 text-sm text-muted-foreground">No credit card required. Cancel anytime.</p>
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="container mx-auto py-16 md:py-24">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-3">Everything you need to close more deals</h2>
            <p className="text-muted-foreground">Built for global realtors, teams and management companies.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <Card key={i} className="h-full">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <f.icon className="text-[hsl(var(--brand))]" />
                    <CardTitle>{f.title}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="text-muted-foreground">{f.desc}</CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Analytics highlight */}
        <section className="container mx-auto py-12 md:py-20">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <div>
              <h3 className="text-2xl md:text-3xl font-bold mb-3">Powerful reporting & analytics</h3>
              <p className="text-muted-foreground mb-4">Real-time dashboards for listings, sales performance, client activity and revenue. Make data-driven decisions with confidence.</p>
              <ul className="space-y-2 text-sm">
                {[
                  "Customizable dashboards and saved reports",
                  "Team KPIs and commission tracking",
                  "Export to CSV and scheduled email summaries",
                ].map((t) => (
                  <li key={t} className="flex items-start gap-2"><Check className="mt-0.5 size-4 text-[hsl(var(--brand))]" /> {t}</li>
                ))}
              </ul>
            </div>
            <Card>
              <CardContent className="p-0">
                <img src={heroImage} alt="Analytics dashboards preview" className="w-full h-[280px] md:h-[360px] object-cover" loading="lazy" />
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="container mx-auto py-16 md:py-24">
          <div className="text-center mb-12">
            <h3 className="text-3xl md:text-4xl font-bold mb-3">Simple, transparent pricing</h3>
            <p className="text-muted-foreground">Scale from solo realtor to enterprise brokerage.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { name: "Starter", price: "$29", items: ["1 user", "Core CRM", "Basic analytics"] },
              { name: "Team", price: "$99", items: ["Up to 10 users", "Scheduling", "Payments & commissions"] },
              { name: "Enterprise", price: "Custom", items: ["Unlimited users", "SSO, 2FA, audit logs", "Dedicated success"] },
            ].map((p) => (
              <Card key={p.name}>
                <CardHeader>
                  <CardTitle className="flex items-baseline justify-between">
                    <span>{p.name}</span>
                    <span className="text-2xl font-extrabold">{p.price}</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 mb-4 text-sm">
                    {p.items.map((it) => (
                      <li key={it} className="flex items-start gap-2"><Check className="mt-0.5 size-4 text-[hsl(var(--brand))]" /> {it}</li>
                    ))}
                  </ul>
                  <Button variant="hero" className="w-full">Start now</Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Lead form */}
        <section id="demo" className="container mx-auto py-12 md:py-20">
          <Card>
            <CardHeader>
              <CardTitle>Request a personalized demo</CardTitle>
            </CardHeader>
            <CardContent>
              <form className="grid md:grid-cols-3 gap-4" onSubmit={onSubmitLead}>
                <Input placeholder="Your name" value={lead.name} onChange={(e) => setLead({ ...lead, name: e.target.value })} />
                <Input type="email" placeholder="Email" value={lead.email} onChange={(e) => setLead({ ...lead, email: e.target.value })} />
                <Input placeholder="Agency (optional)" value={lead.agency} onChange={(e) => setLead({ ...lead, agency: e.target.value })} />
                <div className="md:col-span-3">
                  <Button variant="hero" size="lg">Send request</Button>
                </div>
              </form>
              <p className="text-xs text-muted-foreground mt-3">We use secure, compliant processes. No spam, unsubscribe anytime.</p>
            </CardContent>
          </Card>
        </section>

        {/* FAQ */}
        <section id="faq" className="container mx-auto py-16 md:py-24">
          <div className="text-center mb-8">
            <h3 className="text-2xl md:text-3xl font-bold">Frequently asked questions</h3>
          </div>
          <Accordion type="single" collapsible className="max-w-3xl mx-auto">
            <AccordionItem value="item-1">
              <AccordionTrigger>Is my data isolated per agency?</AccordionTrigger>
              <AccordionContent>Yes. We implement multi-tenant isolation with strict RLS policies, per-tenant encryption and audit logs.</AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-2">
              <AccordionTrigger>Do you support calendar sync and reminders?</AccordionTrigger>
              <AccordionContent>Absolutely. Native calendar sync (Google/Outlook) and configurable reminders for showings and tasks.</AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-3">
              <AccordionTrigger>How do payments and commissions work?</AccordionTrigger>
              <AccordionContent>Track invoices, collect payments via integrations, and auto-calc commissions with adjustable rules.</AccordionContent>
            </AccordionItem>
          </Accordion>
        </section>
      </main>

      <footer className="border-t">
        <div className="container mx-auto py-8 text-sm flex flex-col md:flex-row items-center justify-between gap-3">
          <p>© {new Date().getFullYear()} DealHaven Suite. All rights reserved.</p>
          <nav className="flex gap-4">
            <a href="#features" className="hover:text-primary">Features</a>
            <a href="#pricing" className="hover:text-primary">Pricing</a>
            <a href="#faq" className="hover:text-primary">FAQ</a>
          </nav>
        </div>
      </footer>
    </div>
  );
};

export default Index;
