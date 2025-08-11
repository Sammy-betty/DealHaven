import { Seo } from "@/components/seo/Seo";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function Deals() {
  return (
    <>
      <Seo title="Deals | DealHaven CRM" description="Track deal pipelines, milestones and documents for each transaction." canonicalPath="/app/deals" />
      <h1 className="text-2xl font-bold mb-4">Deals</h1>
      <Card>
        <CardHeader>
          <CardTitle>Pipeline overview</CardTitle>
        </CardHeader>
        <CardContent className="text-muted-foreground">
          Visualize stages, forecast revenue and manage closing tasks.
        </CardContent>
      </Card>
    </>
  );
}
