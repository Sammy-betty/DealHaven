import { Seo } from "@/components/seo/Seo";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

export default function BrandUX() {
  const personas = [
    {
      name: "Solo Realtor",
      summary: "Operates independently with tight schedules; needs speed and simplicity.",
      goals: [
        "Capture and follow up on leads quickly",
        "Manage showings and offers from mobile",
        "Keep paperwork minimal and automated",
      ],
      pains: ["Context switching across tools", "Manual data entry", "Losing track of hot leads"],
      keyActions: ["Add lead", "Schedule showing", "Generate offer package"],
    },
    {
      name: "Team Lead",
      summary: "Coordinates a small team; cares about pipeline visibility and accountability.",
      goals: [
        "See team performance and deal stages",
        "Assign leads and standardize follow-ups",
        "Coach with insights from activity reports",
      ],
      pains: ["No shared view of pipeline", "Inconsistent processes", "Hard to measure conversion"],
      keyActions: ["Distribute leads", "Review pipeline", "Create playbooks"],
    },
    {
      name: "Brokerage Admin",
      summary: "Ensures compliance, branding, and smooth onboarding for agents.",
      goals: [
        "Standardize listing intake and docs",
        "Maintain brand templates and assets",
        "Monitor compliance and audit trails",
      ],
      pains: ["Out-of-date templates", "Missed compliance steps", "Fragmented storage"],
      keyActions: ["Manage templates", "Approve docs", "Set checklists"],
    },
    {
      name: "Finance Controller",
      summary: "Oversees payments, commissions, and financial reporting.",
      goals: [
        "Accurate, timely payments and splits",
        "Clear reconciliation and exports",
        "Forecast revenue by pipeline stage",
      ],
      pains: ["Manual reconciliation", "Late or incorrect payouts", "Limited visibility into accruals"],
      keyActions: ["Approve payouts", "Export to accounting", "Configure splits"],
    },
  ];

  const journeys = [
    {
      id: "sales-pipeline",
      title: "Lead → Client → Showing → Offer → Deal → Docs → Payments/Commissions",
      stages: [
        "Lead captured (web, import, referral)",
        "Qualify and convert to client",
        "Schedule and track showings",
        "Draft and submit offer",
        "Negotiate and mark as deal",
        "Execute and store documents",
        "Trigger payments and commission splits",
      ],
    },
    {
      id: "listing-intake",
      title: "Listing Intake Workflow",
      stages: [
        "Seller intake + KYC",
        "Property data and disclosures",
        "Pricing strategy and comps",
        "Media, signage, and marketing plan",
        "Go live + feedback loop",
        "Offer review and contract",
      ],
    },
    {
      id: "agency-onboarding",
      title: "Agency Onboarding & Branding",
      stages: [
        "Invite team and set roles",
        "Upload brand kit (logos, colors, templates)",
        "Configure pipelines and stages",
        "Connect calendars and email",
        "Import contacts and listings",
        "Publish playbooks and compliance checks",
      ],
    },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: "DealHaven CRM Brand & UX Personas and Journeys",
    about: personas.map((p) => ({ "@type": "Audience", audienceType: p.name })),
    articleSection: ["Personas", "User Journeys"],
  };

  return (
    <>
      <Seo
        title="Brand & UX Personas and Journeys | DealHaven CRM"
        description="Foundational personas and core user journeys for DealHaven CRM."
        canonicalPath="/app/brand-ux"
        jsonLd={jsonLd}
      />

      <header className="mb-6">
        <h1 className="text-2xl font-bold font-display">Brand & UX</h1>
        <p className="text-muted-foreground mt-1">Foundations: personas and critical journeys.</p>
      </header>

      <main className="space-y-8">
        <section aria-labelledby="personas">
          <h2 id="personas" className="text-xl font-semibold mb-3">Personas</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {personas.map((p) => (
              <Card key={p.name} className="h-full">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">{p.name}</CardTitle>
                    <Badge variant="secondary">Primary</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">{p.summary}</p>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <h3 className="text-sm font-medium">Goals</h3>
                    <ul className="mt-1 list-disc pl-5 text-sm text-muted-foreground">
                      {p.goals.map((g) => (
                        <li key={g}>{g}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3 className="text-sm font-medium">Pain points</h3>
                    <ul className="mt-1 list-disc pl-5 text-sm text-muted-foreground">
                      {p.pains.map((g) => (
                        <li key={g}>{g}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3 className="text-sm font-medium">Key actions</h3>
                    <ul className="mt-1 list-disc pl-5 text-sm text-muted-foreground">
                      {p.keyActions.map((g) => (
                        <li key={g}>{g}</li>
                      ))}
                    </ul>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section aria-labelledby="journeys">
          <h2 id="journeys" className="text-xl font-semibold mb-3">User Journeys</h2>
          <Accordion type="single" collapsible className="w-full">
            {journeys.map((j) => (
              <AccordionItem key={j.id} value={j.id}>
                <AccordionTrigger className="text-base font-medium">{j.title}</AccordionTrigger>
                <AccordionContent>
                  <ol className="list-decimal pl-6 space-y-1 text-sm text-muted-foreground">
                    {j.stages.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ol>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>
      </main>
    </>
  );
}
