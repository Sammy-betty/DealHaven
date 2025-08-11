import { Seo } from "@/components/seo/Seo";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function Settings() {
  return (
    <>
      <Seo title="Settings | DealHaven CRM" description="Personal and organization settings including branding and security." canonicalPath="/app/settings" />
      <h1 className="text-2xl font-bold mb-4">Settings</h1>
      <Card>
        <CardHeader>
          <CardTitle>Preferences</CardTitle>
        </CardHeader>
        <CardContent className="text-muted-foreground">
          Update profile, company branding, 2FA and notification preferences.
        </CardContent>
      </Card>
    </>
  );
}
