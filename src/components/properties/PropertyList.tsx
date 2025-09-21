// Property list view component with minimal table design
import React from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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
  Calendar,
  ArrowUpDown,
  ArrowUp,
  ArrowDown
} from 'lucide-react';
import { motion } from 'framer-motion';
import { PropertyActionsMenu } from './PropertyActionsMenu';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';

interface PropertyListProps {
  properties: Property[];
  onView: (property: Property) => void;
  onEdit: (property: Property) => void;
  onShare: (property: Property) => void;
  selectedProperties?: Set<string>;
  onSelectProperty?: (property: Property, selected: boolean) => void;
  showSelection?: boolean;
  sortField?: string;
  sortDirection?: 'asc' | 'desc';
  onSort?: (field: string) => void;
  loading?: boolean;
}

interface SortHeaderProps {
  field: string;
  label: string;
  sortField?: string;
  sortDirection?: 'asc' | 'desc';
  onSort?: (field: string) => void;
  className?: string;
}

function SortableHeader({ field, label, sortField, sortDirection, onSort, className }: SortHeaderProps) {
  const isActive = sortField === field;
  const nextDirection = isActive && sortDirection === 'asc' ? 'desc' : 'asc';

  const SortIcon = () => {
    if (!isActive) return <ArrowUpDown className="h-3 w-3 opacity-50" />;
    return sortDirection === 'asc' ? 
      <ArrowUp className="h-3 w-3" /> : 
      <ArrowDown className="h-3 w-3" />;
  };

  return (
    <TableHead className={cn("cursor-pointer select-none", className)}>
      <div 
        className="flex items-center gap-1 hover:text-foreground transition-colors"
        onClick={() => onSort?.(field)}
      >
        {label}
        <SortIcon />
      </div>
    </TableHead>
  );
}

export function PropertyList({
  properties,
  onView,
  onEdit,
  onShare,
  selectedProperties = new Set(),
  onSelectProperty,
  showSelection = false,
  sortField,
  sortDirection,
  onSort,
  loading = false
}: PropertyListProps) {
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

  if (loading) {
    return (
      <div className="rounded-lg border bg-card">
        <div className="p-6 text-center text-muted-foreground">
          <div className="flex items-center justify-center gap-2">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
            Loading properties...
          </div>
        </div>
      </div>
    );
  }

  if (properties.length === 0) {
    return (
      <div className="rounded-lg border bg-card">
        <div className="p-12 text-center text-muted-foreground">
          <div className="space-y-3">
            <div className="mx-auto w-16 h-16 bg-muted rounded-full flex items-center justify-center">
              <MapPin className="h-8 w-8" />
            </div>
            <h3 className="text-lg font-medium text-foreground">No properties found</h3>
            <p>Try adjusting your filters or search terms.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border bg-card">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent border-b">
            {showSelection && (
              <TableHead className="w-12">
                <div className="flex items-center justify-center">
                  <input
                    type="checkbox"
                    className="rounded border-gray-300"
                    checked={selectedProperties.size === properties.length && properties.length > 0}
                    onChange={(e) => {
                      properties.forEach(property => {
                        onSelectProperty?.(property, e.target.checked);
                      });
                    }}
                  />
                </div>
              </TableHead>
            )}
            
            <TableHead className="min-w-[250px]">Property</TableHead>
            
            <SortableHeader 
              field="price" 
              label="Price" 
              sortField={sortField} 
              sortDirection={sortDirection} 
              onSort={onSort}
              className="min-w-[120px]"
            />
            
            <TableHead className="min-w-[120px]">Details</TableHead>
            
            <SortableHeader 
              field="status" 
              label="Status" 
              sortField={sortField} 
              sortDirection={sortDirection} 
              onSort={onSort}
              className="min-w-[100px]"
            />
            
            <SortableHeader 
              field="listing_date" 
              label="Listed" 
              sortField={sortField} 
              sortDirection={sortDirection} 
              onSort={onSort}
              className="min-w-[100px]"
            />
            
            <TableHead className="w-12"></TableHead>
          </TableRow>
        </TableHeader>
        
        <TableBody>
          {properties.map((property, index) => (
            <motion.tr
              key={property.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, delay: index * 0.03 }}
              className={cn(
                "group hover:bg-muted/50 transition-colors cursor-pointer",
                selectedProperties.has(property.id) && "bg-primary/5"
              )}
              onClick={() => onView(property)}
            >
              {showSelection && (
                <TableCell>
                  <div className="flex items-center justify-center">
                    <input
                      type="checkbox"
                      className="rounded border-gray-300"
                      checked={selectedProperties.has(property.id)}
                      onChange={(e) => {
                        e.stopPropagation();
                        onSelectProperty?.(property, e.target.checked);
                      }}
                    />
                  </div>
                </TableCell>
              )}
              
              {/* Property Info */}
              <TableCell>
                <div className="flex items-center gap-3">
                  <img 
                    src={property.images?.[0] || '/placeholder.svg'} 
                    alt={property.title} 
                    className="w-12 h-12 rounded-lg object-cover border shrink-0" 
                    loading="lazy"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-sm leading-tight line-clamp-1">
                      {property.title}
                    </div>
                    <div className="text-xs text-muted-foreground flex items-center gap-1 line-clamp-1">
                      <MapPin className="h-2.5 w-2.5 shrink-0" />
                      {property.address}, {property.city}, {property.state}
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="outline" className="text-[10px] px-1.5 py-0.5 capitalize">
                        {property.property_type}
                      </Badge>
                      {property.listing_type !== 'sale' && (
                        <Badge variant="secondary" className="text-[10px] px-1.5 py-0.5 capitalize">
                          {property.listing_type}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              </TableCell>
              
              {/* Price */}
              <TableCell>
                <div className="font-semibold text-green-600 text-sm">
                  {formatPrice(property.price, property.listing_type)}
                </div>
              </TableCell>
              
              {/* Details */}
              <TableCell>
                <div className="text-xs space-y-1">
                  <div className="flex items-center gap-3">
                    {property.bedrooms && (
                      <span className="flex items-center gap-1">
                        <Bed className="h-2.5 w-2.5" />
                        {property.bedrooms}
                      </span>
                    )}
                    {property.bathrooms && (
                      <span className="flex items-center gap-1">
                        <Bath className="h-2.5 w-2.5" />
                        {property.bathrooms}
                      </span>
                    )}
                  </div>
                  {property.square_feet && (
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <Square className="h-2.5 w-2.5" />
                      {property.square_feet.toLocaleString()} sq ft
                    </div>
                  )}
                </div>
              </TableCell>
              
              {/* Status */}
              <TableCell>
                <Badge 
                  variant={getStatusVariant(property.status)} 
                  className="text-xs capitalize"
                >
                  {property.status}
                </Badge>
              </TableCell>
              
              {/* Listed Date */}
              <TableCell>
                <div className="text-xs text-muted-foreground flex items-center gap-1">
                  <Calendar className="h-2.5 w-2.5" />
                  {new Date(property.listing_date).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric'
                  })}
                </div>
              </TableCell>
              
              {/* Actions */}
              <TableCell>
                <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                  <PropertyActionsMenu
                    property={property}
                    onView={(p) => { onView(p); }}
                    onEdit={(p) => { onEdit(p); }}
                    size="sm"
                    variant="ghost"
                  />
                </div>
              </TableCell>
            </motion.tr>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
