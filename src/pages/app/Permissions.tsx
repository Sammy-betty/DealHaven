import { Seo } from "@/components/seo/Seo";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function Permissions() {
  return (
    <>
      <Seo title="Permissions | DealHaven CRM" description="Roles, scopes, team access, and audit logs configuration." canonicalPath="/app/permissions" />
      <h1 className="text-2xl font-bold mb-4 font-display">Permissions</h1>
      <Card>
        <CardHeader>
          <CardTitle>Scope</CardTitle>
        </CardHeader>
        <CardContent className="text-muted-foreground">
          <ul className="list-disc pl-5 space-y-1">
            <li>Role-based access control</li>
            <li>Team and organization permissions</li>
            <li>Granular scopes per module</li>
            <li>Audit logs visibility</li>
          </ul>
        </CardContent>
      </Card>
    </>
  );
}
