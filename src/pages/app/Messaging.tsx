import { Seo } from "@/components/seo/Seo";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function Messaging() {
  return (
    <>
      <Seo title="Messaging | DealHaven CRM" description="In-app messages, email/SMS, threads, attachments, automation." canonicalPath="/app/messaging" />
      <h1 className="text-2xl font-bold mb-4 font-display">Messaging</h1>
      <Card>
        <CardHeader>
          <CardTitle>Scope</CardTitle>
        </CardHeader>
        <CardContent className="text-muted-foreground">
          <ul className="list-disc pl-5 space-y-1">
            <li>In-app messaging and threads</li>
            <li>Email/SMS integrations</li>
            <li>Attachments and search</li>
            <li>Automation & templates</li>
          </ul>
        </CardContent>
      </Card>
    </>
  );
}
