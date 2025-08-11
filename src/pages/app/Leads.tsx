import { Seo } from "@/components/seo/Seo";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function Leads() {
  return (
    <>
      <Seo title="Leads | DealHaven CRM" description="Track leads and clients with communication history and pipelines." canonicalPath="/app/leads" />
      <h1 className="text-2xl font-bold mb-4">Leads</h1>
      <Card>
        <CardHeader>
          <CardTitle>Lead management</CardTitle>
        </CardHeader>
        <CardContent className="text-muted-foreground">
          Capture, qualify and nurture leads. View timelines, notes and tasks.
        </CardContent>
      </Card>
    </>
  );
}
