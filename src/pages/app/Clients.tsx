import { Seo } from "@/components/seo/Seo";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function Clients() {
  return (
    <>
      <Seo title="Clients | DealHaven CRM" description="Manage client profiles, activity, KYC, and linked deals." canonicalPath="/app/clients" />
      <h1 className="text-2xl font-bold mb-4 font-display">Clients</h1>
      <Card>
        <CardHeader>
          <CardTitle>Scope</CardTitle>
        </CardHeader>
        <CardContent className="text-muted-foreground">
          <ul className="list-disc pl-5 space-y-1">
            <li>Profiles & segmentation</li>
            <li>Activity timeline and tasks</li>
            <li>KYC & compliance</li>
            <li>Documents & agreements</li>
            <li>Linked deals, listings, and showings</li>
          </ul>
        </CardContent>
      </Card>
    </>
  );
}
