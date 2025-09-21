// Property Details Modal with image gallery and map preview
import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Property } from '@/hooks/useProperties';
import { PropertyActionsMenu } from './PropertyActionsMenu';
import { generateQRCodeUrl } from '@/lib/services/sharing';
import { cn } from '@/lib/utils';
import { 
  X, 
  MapPin, 
  Home, 
  DollarSign, 
  Calendar, 
  User, 
  Bed, 
  Bath, 
  Square, 
  Mountain,
  Hash,
  Eye,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  QrCode
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface PropertyDetailsModalProps {
  property: Property | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: (property: Property) => void;
}

export function PropertyDetailsModal({ 
  property, 
  open, 
  onOpenChange,
  onEdit
}: PropertyDetailsModalProps) {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isImageGalleryOpen, setIsImageGalleryOpen] = useState(false);

  // Reset image index when property changes
  useEffect(() => {
    setCurrentImageIndex(0);
    setIsImageGalleryOpen(false);
  }, [property]);

  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!open || !property) return;

      if (e.key === 'Escape') {
        if (isImageGalleryOpen) {
          setIsImageGalleryOpen(false);
        } else {
          onOpenChange(false);
        }
      } else if (isImageGalleryOpen && property.images && property.images.length > 1) {
        if (e.key === 'ArrowLeft') {
          setCurrentImageIndex(prev => 
            prev === 0 ? property.images!.length - 1 : prev - 1
          );
        } else if (e.key === 'ArrowRight') {
          setCurrentImageIndex(prev => 
            prev === property.images!.length - 1 ? 0 : prev + 1
          );
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, property, isImageGalleryOpen, onOpenChange]);

  if (!property) return null;

  const address = property.addressLine2 
    ? `${property.addressLine1}, ${property.addressLine2}`
    : property.addressLine1;
  
  const fullAddress = `${address}, ${property.city}, ${property.stateOrRegion} ${property.postalCode || ''}`.trim();

  const formatPrice = (price: number, listingType: string) => {
    const formatted = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(price);
    
    return listingType === 'rent' ? `${formatted}/mo` : formatted;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-500';
      case 'pending': return 'bg-yellow-500';
      case 'sold': return 'bg-red-500';
      case 'withdrawn': return 'bg-gray-500';
      default: return 'bg-gray-500';
    }
  };

  const nextImage = () => {
    if (property.images && property.images.length > 1) {
      setCurrentImageIndex(prev => 
        prev === property.images!.length - 1 ? 0 : prev + 1
      );
    }
  };

  const prevImage = () => {
    if (property.images && property.images.length > 1) {
      setCurrentImageIndex(prev => 
        prev === 0 ? property.images!.length - 1 : prev - 1
      );
    }
  };

  const openMapView = () => {
    if (property.coordinates) {
      const { lat, lng } = property.coordinates;
      const encodedAddress = encodeURIComponent(fullAddress);
      const mapUrl = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}&query_place_id=${encodedAddress}`;
      window.open(mapUrl, '_blank');
    } else {
      const encodedAddress = encodeURIComponent(fullAddress);
      const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodedAddress}`;
      window.open(mapUrl, '_blank');
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-hidden p-0">
          <DialogHeader className="px-6 py-4 border-b">
            <div className="flex items-center justify-between">
              <DialogTitle className="text-xl font-bold line-clamp-1">
                {property.title}
              </DialogTitle>
              <div className="flex items-center gap-2">
                <PropertyActionsMenu
                  property={property}
                  onView={() => {}} // Already viewing
                  onEdit={onEdit}
                />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onOpenChange(false)}
                  className="h-8 w-8 p-0"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <MapPin className="h-3 w-3" />
              {fullAddress}
              <Badge className={cn("ml-2 text-white", getStatusColor(property.status))}>
                {property.status.charAt(0).toUpperCase() + property.status.slice(1)}
              </Badge>
            </div>
          </DialogHeader>

          <ScrollArea className="flex-1">
            <div className="p-6 space-y-6">
              {/* Hero Image and Price */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Main Image */}
                <div className="lg:col-span-2">
                  <div 
                    className="relative aspect-[16/10] rounded-lg overflow-hidden cursor-pointer group"
                    onClick={() => setIsImageGalleryOpen(true)}
                  >
                    <img
                      src={property.images?.[currentImageIndex] || '/placeholder.svg'}
                      alt={property.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    {property.images && property.images.length > 1 && (
                      <>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="absolute left-2 top-1/2 transform -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white"
                          onClick={(e) => { e.stopPropagation(); prevImage(); }}
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white"
                          onClick={(e) => { e.stopPropagation(); nextImage(); }}
                        >
                          <ChevronRight className="h-4 w-4" />
                        </Button>
                        <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 bg-black/50 text-white text-xs px-2 py-1 rounded">
                          {currentImageIndex + 1} / {property.images.length}
                        </div>
                      </>
                    )}
                    <div className="absolute top-2 right-2 bg-black/50 text-white text-xs px-2 py-1 rounded">
                      Click to expand
                    </div>
                  </div>

                  {/* Thumbnail Strip */}
                  {property.images && property.images.length > 1 && (
                    <div className="flex gap-2 mt-2 overflow-x-auto">
                      {property.images.slice(0, 6).map((image, index) => (
                        <div
                          key={index}
                          className={cn(
                            "flex-shrink-0 w-16 h-16 rounded cursor-pointer border-2 transition-colors",
                            index === currentImageIndex ? "border-primary" : "border-transparent"
                          )}
                          onClick={() => setCurrentImageIndex(index)}
                        >
                          <img
                            src={image}
                            alt={`${property.title} ${index + 1}`}
                            className="w-full h-full object-cover rounded"
                          />
                        </div>
                      ))}
                      {property.images.length > 6 && (
                        <div className="flex-shrink-0 w-16 h-16 rounded bg-muted flex items-center justify-center text-xs text-muted-foreground">
                          +{property.images.length - 6}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Price and Key Details */}
                <div className="space-y-4">
                  <Card>
                    <CardContent className="p-4">
                      <div className="text-3xl font-bold text-green-600 mb-2">
                        {formatPrice(property.price, property.listing_type)}
                      </div>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        {property.bedrooms && (
                          <div className="flex items-center gap-1">
                            <Bed className="h-3 w-3" />
                            {property.bedrooms} bed
                          </div>
                        )}
                        {property.bathrooms && (
                          <div className="flex items-center gap-1">
                            <Bath className="h-3 w-3" />
                            {property.bathrooms} bath
                          </div>
                        )}
                        {property.sqft && (
                          <div className="flex items-center gap-1 col-span-2">
                            <Square className="h-3 w-3" />
                            {property.sqft.toLocaleString()} sq ft
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Map Preview */}
                  {property.coordinates && (
                    <Card>
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="font-semibold text-sm">Location</h3>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={openMapView}
                            className="h-6 text-xs"
                          >
                            <ExternalLink className="h-3 w-3 mr-1" />
                            Open Map
                          </Button>
                        </div>
                        <div className="aspect-video bg-muted rounded overflow-hidden">
                          <iframe
                            src={`https://www.google.com/maps/embed/v1/place?key=YOUR_API_KEY&q=${property.coordinates.lat},${property.coordinates.lng}&zoom=15`}
                            className="w-full h-full border-0"
                            loading="lazy"
                            title="Property Location"
                          />
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* QR Code */}
                  <Card>
                    <CardContent className="p-4 text-center">
                      <h3 className="font-semibold text-sm mb-2 flex items-center justify-center gap-1">
                        <QrCode className="h-3 w-3" />
                        Share QR Code
                      </h3>
                      <img
                        src={generateQRCodeUrl(property, 120)}
                        alt="Property QR Code"
                        className="mx-auto w-24 h-24"
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        Scan to view property
                      </p>
                    </CardContent>
                  </Card>
                </div>
              </div>

              {/* Property Details Tabs */}
              <Tabs defaultValue="overview" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                  <TabsTrigger value="details">Details</TabsTrigger>
                  <TabsTrigger value="agent">Agent Info</TabsTrigger>
                </TabsList>

                <TabsContent value="overview" className="space-y-4">
                  {/* Description */}
                  {property.description && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Description</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm leading-relaxed whitespace-pre-wrap">
                          {property.description}
                        </p>
                      </CardContent>
                    </Card>
                  )}

                  {/* Features */}
                  {property.features && property.features.length > 0 && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Features & Amenities</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                          {property.features.map((feature, index) => (
                            <div key={index} className="flex items-center gap-2 text-sm">
                              <div className="w-1.5 h-1.5 bg-primary rounded-full" />
                              {feature}
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </TabsContent>

                <TabsContent value="details" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Property Information</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div className="space-y-3">
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Property Type:</span>
                            <span className="capitalize">{property.property_type}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Listing Type:</span>
                            <span className="capitalize">{property.listing_type}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Status:</span>
                            <Badge className={cn("text-white", getStatusColor(property.status))}>
                              {property.status.charAt(0).toUpperCase() + property.status.slice(1)}
                            </Badge>
                          </div>
                          {property.year_built && (
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Year Built:</span>
                              <span>{property.year_built}</span>
                            </div>
                          )}
                          {property.lot_size && (
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Lot Size:</span>
                              <span>{property.lot_size.toLocaleString()} sq ft</span>
                            </div>
                          )}
                        </div>
                        <div className="space-y-3">
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Price:</span>
                            <span className="font-semibold">{formatPrice(property.price, property.listing_type)}</span>
                          </div>
                          {property.bedrooms && (
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Bedrooms:</span>
                              <span>{property.bedrooms}</span>
                            </div>
                          )}
                          {property.bathrooms && (
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Bathrooms:</span>
                              <span>{property.bathrooms}</span>
                            </div>
                          )}
                          {property.sqft && (
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Square Feet:</span>
                              <span>{property.sqft.toLocaleString()}</span>
                            </div>
                          )}
                          {property.views !== undefined && (
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Views:</span>
                              <span className="flex items-center gap-1">
                                <Eye className="h-3 w-3" />
                                {property.views}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="agent" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Listing Information</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                            <User className="h-6 w-6 text-primary" />
                          </div>
                          <div>
                            <div className="font-semibold">{property.listing_agent}</div>
                            <div className="text-sm text-muted-foreground">Listing Agent</div>
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                          <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-muted-foreground" />
                            <span className="text-muted-foreground">Listed:</span>
                            <span>{new Date(property.listing_date).toLocaleDateString()}</span>
                          </div>
                          {property.mls_number && (
                            <div className="flex items-center gap-2">
                              <Hash className="h-4 w-4 text-muted-foreground" />
                              <span className="text-muted-foreground">MLS #:</span>
                              <span>{property.mls_number}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* Image Gallery Overlay */}
      <AnimatePresence>
        {isImageGalleryOpen && property.images && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center"
            onClick={() => setIsImageGalleryOpen(false)}
          >
            <div className="relative max-w-7xl max-h-full p-4" onClick={(e) => e.stopPropagation()}>
              <img
                src={property.images[currentImageIndex]}
                alt={`${property.title} ${currentImageIndex + 1}`}
                className="max-w-full max-h-full object-contain"
              />
              
              {property.images.length > 1 && (
                <>
                  <Button
                    variant="ghost"
                    size="lg"
                    className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white"
                    onClick={prevImage}
                  >
                    <ChevronLeft className="h-6 w-6" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="lg"
                    className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white"
                    onClick={nextImage}
                  >
                    <ChevronRight className="h-6 w-6" />
                  </Button>
                </>
              )}
              
              <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-black/50 text-white px-4 py-2 rounded">
                {currentImageIndex + 1} / {property.images.length}
              </div>
              
              <Button
                variant="ghost"
                size="sm"
                className="absolute top-4 right-4 bg-black/50 hover:bg-black/70 text-white"
                onClick={() => setIsImageGalleryOpen(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

