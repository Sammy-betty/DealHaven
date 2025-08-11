import { Seo } from "@/components/seo/Seo";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function Reports() {
  return (
    <>
      <Seo title="Reports | DealHaven CRM" description="Dashboards for sales, listings, activities and financial performance." canonicalPath="/app/reports" />
      <h1 className="text-2xl font-bold mb-4">Reports</h1>
      <Card>
        <CardHeader>
          <CardTitle>Analytics</CardTitle>
        </CardHeader>
        <CardContent className="text-muted-foreground">
          Explore KPIs and export insights.
        </CardContent>
      </Card>
    </>
  );
}
