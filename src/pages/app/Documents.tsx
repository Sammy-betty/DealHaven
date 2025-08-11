import { Seo } from "@/components/seo/Seo";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function Documents() {
  return (
    <>
      <Seo title="Documents & Signing | DealHaven CRM" description="Templates, e-signature, versioning, and audit trail." canonicalPath="/app/documents" />
      <h1 className="text-2xl font-bold mb-4 font-display">Documents & Signing</h1>
      <Card>
        <CardHeader>
          <CardTitle>Scope</CardTitle>
        </CardHeader>
        <CardContent className="text-muted-foreground">
          <ul className="list-disc pl-5 space-y-1">
            <li>Document templates and branding</li>
            <li>E-signature integrations</li>
            <li>Versioning & audit trail</li>
            <li>Compliance checklists</li>
            <li>Storage and access permissions</li>
          </ul>
        </CardContent>
      </Card>
    </>
  );
}
