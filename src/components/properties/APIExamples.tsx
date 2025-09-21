// API Usage Examples for Properties
// This component demonstrates how to use the new API endpoints

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Property } from '@/hooks/useProperties';
import { PropertiesAPI } from '@/lib/api/properties';
import { PDFExportService, downloadPDF } from '@/lib/services/pdfExport';
import { simulateAPICall } from '@/lib/api/routes';
import { 
  Download, 
  Search, 
  BarChart3, 
  FileText,
  Trash2,
  Edit,
  Plus,
  Eye
} from 'lucide-react';

export function APIExamples() {
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProperties, setSelectedProperties] = useState<string[]>([]);
  const [stats, setStats] = useState<any>(null);
  const { toast } = useToast();

  // Example 1: Search Properties
  const handleSearch = async () => {
    if (!searchQuery.trim()) return;

    setLoading(true);
    try {
      const searchResults = await PropertiesAPI.searchProperties(searchQuery, {
        fuzzyMatch: true,
        limit: 10
      });

      toast({
        title: "Search Complete",
        description: `Found ${searchResults.total} properties in ${searchResults.searchTime.toFixed(2)}ms`,
      });

      console.log('Search Results:', searchResults);
    } catch (error) {
      toast({
        title: "Search Failed",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Example 2: Get Statistics
  const handleGetStats = async () => {
    setLoading(true);
    try {
      const propertyStats = await PropertiesAPI.getPropertyStats();
      setStats(propertyStats);

      toast({
        title: "Statistics Loaded",
        description: `Total properties: ${propertyStats.total}`,
      });
    } catch (error) {
      toast({
        title: "Stats Failed",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Example 3: Export Properties as CSV
  const handleExportCSV = async () => {
    setLoading(true);
    try {
      const exportData = await PropertiesAPI.exportProperties('csv', {
        status: 'active',
        limit: 100
      });

      // Create download
      const blob = new Blob([exportData.data as string], { type: exportData.contentType });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = exportData.filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast({
        title: "Export Complete",
        description: `Downloaded ${exportData.filename}`,
      });
    } catch (error) {
      toast({
        title: "Export Failed",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Example 4: Generate Sample PDF
  const handleGenerateSamplePDF = async () => {
    setLoading(true);
    try {
      // Get the first property for demo
      const propertiesResponse = await PropertiesAPI.getProperties({ limit: 1 });
      if (propertiesResponse.data.length === 0) {
        throw new Error('No properties available for PDF generation');
      }

      const property = propertiesResponse.data[0];
      
      const pdfBlob = await PDFExportService.generatePropertyBrochure(property, {
        includeQRCode: true,
        includeMap: true,
        includeImageGallery: true,
        pageOrientation: 'portrait'
      });

      const filename = `Sample_Property_Brochure.pdf`;
      downloadPDF(pdfBlob, filename);

      toast({
        title: "PDF Generated",
        description: "Sample property brochure downloaded",
      });
    } catch (error) {
      toast({
        title: "PDF Generation Failed",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Example 5: Bulk Operations
  const handleBulkUpdate = async () => {
    if (selectedProperties.length === 0) {
      toast({
        title: "No Properties Selected",
        description: "Please select properties to update",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const updatedProperties = await PropertiesAPI.bulkUpdateProperties(
        selectedProperties,
        { status: 'pending' as Property['status'] }
      );

      toast({
        title: "Bulk Update Complete",
        description: `Updated ${updatedProperties.length} properties`,
      });

      setSelectedProperties([]);
    } catch (error) {
      toast({
        title: "Bulk Update Failed",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Example 6: API Simulation
  const handleAPISimulation = async () => {
    setLoading(true);
    try {
      // Simulate various API calls
      const queries = new URLSearchParams({
        status: 'active',
        type: 'house',
        minPrice: '100000',
        maxPrice: '500000'
      });

      const response = await simulateAPICall('/api/properties', {
        method: 'GET',
        query: queries
      });

      if (response.success) {
        toast({
          title: "API Simulation Success",
          description: `Retrieved ${response.data?.length || 0} properties`,
        });
        console.log('API Response:', response);
      } else {
        throw new Error(response.error);
      }
    } catch (error) {
      toast({
        title: "API Simulation Failed",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 p-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold mb-2">Properties API Examples</h2>
        <p className="text-muted-foreground">
          Demonstration of the enhanced Properties API endpoints and PDF export functionality
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Search Example */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="h-4 w-4" />
              Advanced Search
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <Label htmlFor="search">Search Query</Label>
              <Input
                id="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Enter search terms..."
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              />
            </div>
            <Button 
              onClick={handleSearch} 
              disabled={loading || !searchQuery.trim()}
              className="w-full"
            >
              <Search className="h-4 w-4 mr-2" />
              Search Properties
            </Button>
          </CardContent>
        </Card>

        {/* Statistics Example */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Property Statistics
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button 
              onClick={handleGetStats} 
              disabled={loading}
              className="w-full"
            >
              <BarChart3 className="h-4 w-4 mr-2" />
              Get Statistics
            </Button>
            {stats && (
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Total Properties:</span>
                  <Badge variant="secondary">{stats.total}</Badge>
                </div>
                <div className="flex justify-between">
                  <span>Average Price:</span>
                  <Badge variant="secondary">${Math.round(stats.avgPrice).toLocaleString()}</Badge>
                </div>
                <div className="flex justify-between">
                  <span>Recent Listings:</span>
                  <Badge variant="secondary">{stats.recentListings}</Badge>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Export Example */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Download className="h-4 w-4" />
              Data Export
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button 
              onClick={handleExportCSV} 
              disabled={loading}
              className="w-full"
            >
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
            <Button 
              onClick={handleGenerateSamplePDF} 
              disabled={loading}
              variant="outline"
              className="w-full"
            >
              <FileText className="h-4 w-4 mr-2" />
              Generate PDF
            </Button>
          </CardContent>
        </Card>

        {/* Bulk Operations Example */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Edit className="h-4 w-4" />
              Bulk Operations
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <Label>Selected Properties</Label>
              <Input
                placeholder="Property IDs (comma separated)"
                value={selectedProperties.join(', ')}
                onChange={(e) => setSelectedProperties(
                  e.target.value.split(',').map(id => id.trim()).filter(Boolean)
                )}
              />
            </div>
            <Button 
              onClick={handleBulkUpdate} 
              disabled={loading || selectedProperties.length === 0}
              className="w-full"
            >
              <Edit className="h-4 w-4 mr-2" />
              Bulk Update
            </Button>
          </CardContent>
        </Card>

        {/* API Simulation Example */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Eye className="h-4 w-4" />
              API Simulation
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button 
              onClick={handleAPISimulation} 
              disabled={loading}
              className="w-full"
            >
              <Eye className="h-4 w-4 mr-2" />
              Simulate API Call
            </Button>
            <p className="text-xs text-muted-foreground">
              Demonstrates the RESTful API endpoints with proper request/response handling
            </p>
          </CardContent>
        </Card>

        {/* Documentation Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              API Documentation
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-2 text-sm">
              <div><strong>Endpoints:</strong></div>
              <div className="text-xs space-y-1">
                <div><code>GET /api/properties</code></div>
                <div><code>POST /api/properties</code></div>
                <div><code>PUT /api/properties/:id</code></div>
                <div><code>DELETE /api/properties/:id</code></div>
                <div><code>GET /api/properties/search</code></div>
                <div><code>GET /api/properties/stats</code></div>
                <div><code>POST /api/properties/bulk/*</code></div>
                <div><code>GET /api/properties/:id/export.pdf</code></div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {loading && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="p-6">
            <div className="flex items-center gap-3">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
              <span>Processing...</span>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

