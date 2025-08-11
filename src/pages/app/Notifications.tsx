import { Seo } from "@/components/seo/Seo";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function Notifications() {
  return (
    <>
      <Seo title="Notifications | DealHaven CRM" description="Channels, rules, preferences, and digests for alerts." canonicalPath="/app/notifications" />
      <h1 className="text-2xl font-bold mb-4 font-display">Notifications</h1>
      <Card>
        <CardHeader>
          <CardTitle>Scope</CardTitle>
        </CardHeader>
        <CardContent className="text-muted-foreground">
          <ul className="list-disc pl-5 space-y-1">
            <li>Channels: in-app, email, push, SMS</li>
            <li>Rules and routing</li>
            <li>User preferences</li>
            <li>Real-time vs. digest</li>
          </ul>
        </CardContent>
      </Card>
    </>
  );
}
