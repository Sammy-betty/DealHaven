import { useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Seo } from "@/components/seo/Seo";

export default function Dashboard() {
  // SEO
  useEffect(() => {
    // keep description short
  }, []);

  return (
    <>
      <Seo title="Dashboard | DealHaven CRM" description="Overview of your Real Estate CRM." canonicalPath="/app" />
      <h1 className="text-2xl font-bold mb-4 font-display">Dashboard</h1>
      <Card>
        <CardHeader>
          <CardTitle>Welcome to your dashboard</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">This is a protected route. You are logged in.</p>
        </CardContent>
      </Card>
    </>
  );
}
