import { useState } from "react";
import { Seo } from "@/components/seo/Seo";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DataTable } from "@/components/primitives/DataTable";
import { EntityDrawer } from "@/components/primitives/EntityDrawer";
import { MediaGallery } from "@/components/primitives/MediaGallery";
import { Timeline } from "@/components/primitives/Timeline";
import { Plus, Search, Filter, Grid3X3, List, MapPin, Home, DollarSign, Calendar, Eye, Edit, Share, FileText } from "lucide-react";

// Mock data
const properties = [
  {
    id: 1,
    title: "Luxury Downtown Condo",
    address: "123 Main St, Downtown",
    price: 450000,
    bedrooms: 2,
    bathrooms: 2,
    sqft: 1200,
    status: "active",
    type: "condo",
    listed: "2024-01-15",
    views: 45,
    image: "/placeholder.svg"
  },
  {
    id: 2,
    title: "Suburban Family Home",
    address: "456 Oak Ave, Suburbs",
    price: 650000,
    bedrooms: 4,
    bathrooms: 3,
    sqft: 2400,
    status: "pending",
    type: "house",
    listed: "2024-01-10",
    views: 78,
    image: "/placeholder.svg"
  },
  {
    id: 3,
    title: "Modern Loft Space",
    address: "789 Industrial Blvd",
    price: 380000,
    bedrooms: 1,
    bathrooms: 1,
    sqft: 900,
    status: "sold",
    type: "loft",
    listed: "2024-01-05",
    views: 123,
    image: "/placeholder.svg"
  }
];

const propertyColumns = [
  { key: "title", header: "Property", render: (property: any) => (
    <div className="flex items-center gap-3">
      <img src={property.image} alt={property.title} className="w-12 h-12 rounded-lg object-cover" />
      <div>
        <p className="font-medium">{property.title}</p>
        <p className="text-sm text-muted-foreground">{property.address}</p>
      </div>
    </div>
  )},
  { key: "price", header: "Price", render: (property: any) => `$${property.price.toLocaleString()}` },
  { key: "details", header: "Details", render: (property: any) => `${property.bedrooms}bd • ${property.bathrooms}ba • ${property.sqft} sq ft` },
  { key: "status", header: "Status", render: (property: any) => (
    <Badge variant={property.status === "active" ? "default" : property.status === "pending" ? "secondary" : "outline"}>
      {property.status}
    </Badge>
  )},
  { key: "views", header: "Views", render: (property: any) => property.views },
  { key: "actions", header: "Actions", render: (property: any) => (
    <div className="flex gap-2">
      <Button size="sm" variant="outline"><Eye className="h-4 w-4" /></Button>
      <Button size="sm" variant="outline"><Edit className="h-4 w-4" /></Button>
      <Button size="sm" variant="outline"><Share className="h-4 w-4" /></Button>
    </div>
  )}
];

const activityData = [
  { id: "1", title: "Property listed", description: "Listed on MLS and internal platform", timestamp: new Date("2024-01-15T10:00:00") },
  { id: "2", title: "Price updated", description: "Price reduced by $25,000", timestamp: new Date("2024-01-20T14:30:00") },
  { id: "3", title: "Showing scheduled", description: "Client viewing on Saturday 2PM", timestamp: new Date("2024-01-22T09:15:00") },
];

export default function Properties() {
  const [view, setView] = useState<"grid" | "list">("list");
  const [selectedProperty, setSelectedProperty] = useState<any>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const handlePropertyClick = (property: any) => {
    setSelectedProperty(property);
    setDrawerOpen(true);
  };

  return (
    <>
      <Seo title="Properties | DealHaven CRM" description="Manage property listings: residential, commercial, rentals and sales." canonicalPath="/app/properties" />
      
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Properties</h1>
            <p className="text-muted-foreground">Manage your property listings and track performance</p>
          </div>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Add Property
          </Button>
        </div>

        {/* Filters & Search */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="Search properties..." className="pl-10" />
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm">
                  <Filter className="h-4 w-4 mr-2" />
                  Filters
                </Button>
                <div className="flex rounded-lg border">
                  <Button
                    variant={view === "list" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setView("list")}
                    className="rounded-r-none border-r-0"
                  >
                    <List className="h-4 w-4" />
                  </Button>
                  <Button
                    variant={view === "grid" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setView("grid")}
                    className="rounded-l-none"
                  >
                    <Grid3X3 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Properties Content */}
        {view === "list" ? (
          <Card>
            <CardHeader>
              <CardTitle>All Properties ({properties.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <DataTable
                data={properties}
                columns={propertyColumns}
              />
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {properties.map((property) => (
              <Card key={property.id} className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => handlePropertyClick(property)}>
                <div className="aspect-video relative overflow-hidden rounded-t-lg">
                  <img src={property.image} alt={property.title} className="w-full h-full object-cover" />
                  <Badge className="absolute top-3 right-3" variant={property.status === "active" ? "default" : property.status === "pending" ? "secondary" : "outline"}>
                    {property.status}
                  </Badge>
                </div>
                <CardContent className="p-4">
                  <div className="space-y-2">
                    <h3 className="font-semibold text-lg">{property.title}</h3>
                    <p className="text-muted-foreground text-sm flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {property.address}
                    </p>
                    <div className="flex items-center justify-between">
                      <span className="text-2xl font-bold text-primary">${property.price.toLocaleString()}</span>
                      <div className="flex items-center gap-1 text-sm text-muted-foreground">
                        <Eye className="h-3 w-3" />
                        {property.views}
                      </div>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span>{property.bedrooms}bd</span>
                      <span>{property.bathrooms}ba</span>
                      <span>{property.sqft} sq ft</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Property Detail Drawer */}
        <EntityDrawer
          title={selectedProperty?.title || "Property Details"}
          description={selectedProperty?.address}
          open={drawerOpen}
          onOpenChange={setDrawerOpen}
          size="xl"
        >
          {selectedProperty && (
            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="media">Media</TabsTrigger>
                <TabsTrigger value="activity">Activity</TabsTrigger>
                <TabsTrigger value="documents">Documents</TabsTrigger>
              </TabsList>
              
              <TabsContent value="overview" className="mt-6 space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Home className="h-5 w-5" />
                      Property Details
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="grid gap-4 md:grid-cols-2">
                    <div>
                      <p className="text-sm font-medium">Price</p>
                      <p className="text-2xl font-bold text-primary">${selectedProperty.price.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium">Status</p>
                      <Badge variant="default">{selectedProperty.status}</Badge>
                    </div>
                    <div>
                      <p className="text-sm font-medium">Bedrooms</p>
                      <p className="text-lg">{selectedProperty.bedrooms}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium">Bathrooms</p>
                      <p className="text-lg">{selectedProperty.bathrooms}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium">Square Feet</p>
                      <p className="text-lg">{selectedProperty.sqft}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium">Listed Date</p>
                      <p className="text-lg">{new Date(selectedProperty.listed).toLocaleDateString()}</p>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
              
              <TabsContent value="media" className="mt-6">
                <MediaGallery
                  items={[
                    { id: "1", type: "image", src: "/placeholder.svg", alt: "Property photo 1" },
                    { id: "2", type: "image", src: "/placeholder.svg", alt: "Property photo 2" },
                    { id: "3", type: "image", src: "/placeholder.svg", alt: "Property photo 3" },
                  ]}
                />
              </TabsContent>
              
              <TabsContent value="activity" className="mt-6">
                <Timeline items={activityData} />
              </TabsContent>
              
              <TabsContent value="documents" className="mt-6">
                <Card>
                  <CardContent className="p-6 text-center text-muted-foreground">
                    <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No documents uploaded yet</p>
                    <Button variant="outline" className="mt-4">
                      <Plus className="h-4 w-4 mr-2" />
                      Upload Document
                    </Button>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          )}
        </EntityDrawer>
      </div>
    </>
  );
}