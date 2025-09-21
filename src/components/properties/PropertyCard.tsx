// Minimal, compact property card component
import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Property } from '@/hooks/useProperties';
import { cn } from '@/lib/utils';
import { 
  MapPin, 
  Eye, 
  Edit, 
  Share, 
  Bed, 
  Bath, 
  Square, 
  Calendar
} from 'lucide-react';
import { motion } from 'framer-motion';
import { PropertyActionsMenu } from './PropertyActionsMenu';

interface PropertyCardProps {
  property: Property;
  onView: (property: Property) => void;
  onEdit: (property: Property) => void;
  onShare: (property: Property) => void;
  isSelected?: boolean;
  onSelect?: (property: Property, selected: boolean) => void;
  showSelection?: boolean;
  compact?: boolean;
  index?: number;
}

export function PropertyCard({ 
  property, 
  onView, 
  onEdit, 
  onShare, 
  isSelected, 
  onSelect, 
  showSelection,
  compact = false,
  index = 0
}: PropertyCardProps) {
  const formatPrice = (price: number, listingType: string) => {
    const formatted = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(price);
    
    return listingType === 'rent' ? `${formatted}/mo` : formatted;
  };

  const getStatusVariant = (status: string): "default" | "secondary" | "destructive" | "outline" => {
    switch (status) {
      case 'active': return 'default';
      case 'pending': return 'secondary';
      case 'sold': return 'destructive';
      case 'withdrawn': return 'outline';
      default: return 'outline';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'text-green-600';
      case 'pending': return 'text-yellow-600';
      case 'sold': return 'text-red-600';
      case 'withdrawn': return 'text-gray-600';
      default: return 'text-gray-600';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
      className={cn(
        "group relative",
        compact && "h-full"
      )}
    >
      <Card 
        className={cn(
          "cursor-pointer transition-all duration-200",
          "hover:shadow-md hover:scale-[1.02]",
          "bg-gradient-subtle-primary hover:bg-gradient-subtle-secondary",
          "border-gradient-primary hover:border-gradient-secondary",
          isSelected && "ring-2 ring-primary shadow-lg",
          compact ? "h-full" : ""
        )}
        onClick={() => onView(property)}
      >
        {/* Image Container */}
        <div className={cn(
          "relative overflow-hidden rounded-t-lg",
          compact ? "aspect-[16/10]" : "aspect-[16/11]"
        )}>
          <img 
            src={property.images?.[0] || '/placeholder.svg'} 
            alt={property.title} 
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" 
            loading="lazy"
          />
          
          {/* Status Badge */}
          <Badge 
            variant={getStatusVariant(property.status)}
            className={cn(
              "absolute top-2 right-2 text-xs font-medium",
              compact ? "text-[10px] px-1.5 py-0.5" : "text-xs px-2 py-1"
            )}
          >
            {property.status.charAt(0).toUpperCase() + property.status.slice(1)}
          </Badge>

          {/* Selection Checkbox */}
          {showSelection && (
            <div 
              className="absolute top-2 left-2 z-10"
              onClick={(e) => {
                e.stopPropagation();
                onSelect?.(property, !isSelected);
              }}
            >
              <div className={cn(
                "w-5 h-5 rounded border-2 bg-white/90 flex items-center justify-center",
                "transition-colors cursor-pointer",
                isSelected ? "bg-primary border-primary" : "border-white/60 hover:border-white"
              )}>
                {isSelected && (
                  <div className="w-2 h-2 bg-white rounded-sm" />
                )}
              </div>
            </div>
          )}

          {/* Action Menu */}
          <div className="absolute top-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <PropertyActionsMenu
              property={property}
              onView={(p) => { onView(p); }}
              onEdit={(p) => { onEdit(p); }}
              size="sm"
              variant="ghost"
            />
          </div>
        </div>

        {/* Content */}
        <CardContent className={cn(
          "space-y-2",
          compact ? "p-3" : "p-4"
        )}>
          {/* Title & Address */}
          <div className="space-y-1">
            <h3 className={cn(
              "font-semibold leading-tight group-hover:text-primary transition-colors line-clamp-1",
              compact ? "text-sm" : "text-base"
            )}>
              {property.title}
            </h3>
            <p className={cn(
              "text-muted-foreground flex items-center gap-1 line-clamp-1",
              compact ? "text-xs" : "text-sm"
            )}>
              <MapPin className={cn(compact ? "h-2.5 w-2.5" : "h-3 w-3")} />
              {property.address}, {property.city}, {property.state}
            </p>
          </div>

          {/* Price */}
          <div className={cn(
            "font-bold text-green-600",
            compact ? "text-lg" : "text-xl"
          )}>
            {formatPrice(property.price, property.listing_type)}
          </div>

          {/* Property Details */}
          <div className={cn(
            "flex items-center gap-3 text-muted-foreground",
            compact ? "text-xs" : "text-sm"
          )}>
            {property.bedrooms && (
              <span className="flex items-center gap-1">
                <Bed className={cn(compact ? "h-2.5 w-2.5" : "h-3 w-3")} />
                {property.bedrooms}
              </span>
            )}
            {property.bathrooms && (
              <span className="flex items-center gap-1">
                <Bath className={cn(compact ? "h-2.5 w-2.5" : "h-3 w-3")} />
                {property.bathrooms}
              </span>
            )}
            {property.square_feet && (
              <span className="flex items-center gap-1">
                <Square className={cn(compact ? "h-2.5 w-2.5" : "h-3 w-3")} />
                {property.square_feet.toLocaleString()} sq ft
              </span>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between">
            <div className={cn(
              "text-muted-foreground flex items-center gap-1",
              compact ? "text-xs" : "text-sm"
            )}>
              <Calendar className={cn(compact ? "h-2.5 w-2.5" : "h-3 w-3")} />
              {new Date(property.listing_date).toLocaleDateString()}
            </div>
            
            {property.views !== undefined && (
              <div className={cn(
                "text-muted-foreground flex items-center gap-1",
                compact ? "text-xs" : "text-sm"
              )}>
                <Eye className={cn(compact ? "h-2.5 w-2.5" : "h-3 w-3")} />
                {property.views}
              </div>
            )}
          </div>

          {/* Property Type Badge */}
          <div className="flex justify-between items-center">
            <Badge 
              variant="outline" 
              className={cn(
                "capitalize",
                compact ? "text-[10px] px-1.5 py-0.5" : "text-xs"
              )}
            >
              {property.property_type}
            </Badge>
            
            {property.listing_type !== 'sale' && (
              <Badge 
                variant="secondary"
                className={cn(
                  "capitalize",
                  compact ? "text-[10px] px-1.5 py-0.5" : "text-xs"
                )}
              >
                {property.listing_type}
              </Badge>
            )}
          </div>

          {/* Features Preview */}
          {property.features && property.features.length > 0 && !compact && (
            <div className="flex flex-wrap gap-1">
              {property.features.slice(0, 3).map((feature) => (
                <Badge 
                  key={feature} 
                  variant="outline" 
                  className="text-[10px] px-1.5 py-0.5 bg-muted/50"
                >
                  {feature}
                </Badge>
              ))}
              {property.features.length > 3 && (
                <Badge 
                  variant="outline" 
                  className="text-[10px] px-1.5 py-0.5 bg-muted/50"
                >
                  +{property.features.length - 3}
                </Badge>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
