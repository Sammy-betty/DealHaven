import { Seo } from "@/components/seo/Seo";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function Team() {
  return (
    <>
      <Seo title="Team | DealHaven CRM" description="Manage users, roles and permissions for your organization." canonicalPath="/app/team" />
      <h1 className="text-2xl font-bold mb-4">Team</h1>
      <Card>
        <CardHeader>
          <CardTitle>Members & roles</CardTitle>
        </CardHeader>
        <CardContent className="text-muted-foreground">
          Invite teammates, assign roles and control access.
        </CardContent>
      </Card>
    </>
  );
}
