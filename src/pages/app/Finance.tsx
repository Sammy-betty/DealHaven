import { Seo } from "@/components/seo/Seo";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function Finance() {
  return (
    <>
      <Seo title="Finance | DealHaven CRM" description="Invoices, billing, commissions and payment integrations." canonicalPath="/app/finance" />
      <h1 className="text-2xl font-bold mb-4">Finance</h1>
      <Card>
        <CardHeader>
          <CardTitle>Financials</CardTitle>
        </CardHeader>
        <CardContent className="text-muted-foreground">
          Create invoices, record payments and track commissions.
        </CardContent>
      </Card>
    </>
  );
}
