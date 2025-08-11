import { Seo } from "@/components/seo/Seo";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function Properties() {
  return (
    <>
      <Seo title="Properties | DealHaven CRM" description="Manage property listings: residential, commercial, rentals and sales." canonicalPath="/app/properties" />
      <h1 className="text-2xl font-bold mb-4">Properties</h1>
      <Card>
        <CardHeader>
          <CardTitle>Listings overview</CardTitle>
        </CardHeader>
        <CardContent className="text-muted-foreground">
          Add, import and organize listings with photos, videos and virtual tours.
        </CardContent>
      </Card>
    </>
  );
}
