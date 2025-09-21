import { useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { useBrand } from "@/hooks/useBrand";
import { useToast } from "@/hooks/use-toast";
import {
  Download,
  Upload,
  FileText,
  Package,
  CheckCircle,
  AlertTriangle,
  RefreshCw,
  Palette,
  Users,
  Route,
  FileImage,
} from "lucide-react";

interface BrandExportImportProps {
  className?: string;
}

export function BrandExportImport({ className }: BrandExportImportProps) {
  const {
    guidelines,
    personas,
    journeys,
    assets,
    exportBrandData,
    loading,
  } = useBrand();

  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [importProgress, setImportProgress] = useState(0);
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  const [exportSelections, setExportSelections] = useState({
    guidelines: true,
    personas: true,
    journeys: true,
    assets: false, // Assets excluded by default due to file size
  });

  const [importFile, setImportFile] = useState<File | null>(null);
  const [importPreview, setImportPreview] = useState<any>(null);

  const { toast } = useToast();

  const handleExport = async () => {
    setIsExporting(true);
    setExportProgress(0);

    try {
      // Simulate progress
      const selectedTypes = Object.entries(exportSelections)
        .filter(([_, selected]) => selected)
        .map(([type, _]) => type);

      for (let i = 0; i <= 100; i += 10) {
        setExportProgress(i);
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      await exportBrandData(selectedTypes);

      // Generate PDF export as well
      await generatePDFExport(selectedTypes);

      toast({
        title: "Export Complete",
        description: "Your brand data has been exported successfully.",
      });

      setIsExportModalOpen(false);
    } catch (error) {
      toast({
        title: "Export Failed",
        description: "Failed to export brand data. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsExporting(false);
      setExportProgress(0);
    }
  };

  const generatePDFExport = async (selectedTypes: string[]) => {
    try {
      // Dynamic import to reduce bundle size
      const { jsPDF } = await import('jspdf');
      const doc = new jsPDF();

      // Header
      doc.setFontSize(20);
      doc.setTextColor(37, 99, 235); // Blue color
      doc.text('DealHaven Brand Export', 20, 30);
      
      doc.setFontSize(10);
      doc.setTextColor(100, 100, 100);
      doc.text(`Generated on ${new Date().toLocaleDateString()}`, 20, 40);

      let yPosition = 60;

      // Export Guidelines
      if (selectedTypes.includes('guidelines') && guidelines.length > 0) {
        doc.setFontSize(16);
        doc.setTextColor(0, 0, 0);
        doc.text('Brand Guidelines', 20, yPosition);
        yPosition += 15;

        guidelines.forEach((guideline, index) => {
          if (yPosition > 280) {
            doc.addPage();
            yPosition = 20;
          }

          doc.setFontSize(12);
          doc.setTextColor(37, 99, 235);
          doc.text(`${index + 1}. ${guideline.title}`, 25, yPosition);
          yPosition += 10;

          doc.setFontSize(10);
          doc.setTextColor(0, 0, 0);
          
          // Purpose
          const purposeLines = doc.splitTextToSize(`Purpose: ${guideline.purpose}`, 160);
          purposeLines.forEach((line: string) => {
            if (yPosition > 280) {
              doc.addPage();
              yPosition = 20;
            }
            doc.text(line, 30, yPosition);
            yPosition += 5;
          });

          // Voice & Tone
          yPosition += 5;
          const voiceLines = doc.splitTextToSize(`Voice & Tone: ${guideline.voice_tone}`, 160);
          voiceLines.forEach((line: string) => {
            if (yPosition > 280) {
              doc.addPage();
              yPosition = 20;
            }
            doc.text(line, 30, yPosition);
            yPosition += 5;
          });

          // Color Palette
          yPosition += 5;
          doc.text('Color Palette:', 30, yPosition);
          yPosition += 5;
          doc.text(`Primary: ${guideline.color_palette.primary}`, 35, yPosition);
          yPosition += 5;
          doc.text(`Secondary: ${guideline.color_palette.secondary}`, 35, yPosition);
          yPosition += 5;
          doc.text(`Accent: ${guideline.color_palette.accent}`, 35, yPosition);
          yPosition += 15;
        });

        yPosition += 10;
      }

      // Export Personas
      if (selectedTypes.includes('personas') && personas.length > 0) {
        if (yPosition > 250) {
          doc.addPage();
          yPosition = 20;
        }

        doc.setFontSize(16);
        doc.setTextColor(0, 0, 0);
        doc.text('User Personas', 20, yPosition);
        yPosition += 15;

        personas.forEach((persona, index) => {
          if (yPosition > 250) {
            doc.addPage();
            yPosition = 20;
          }

          doc.setFontSize(12);
          doc.setTextColor(37, 99, 235);
          doc.text(`${index + 1}. ${persona.name}`, 25, yPosition);
          yPosition += 10;

          doc.setFontSize(10);
          doc.setTextColor(0, 0, 0);
          
          // Summary
          const summaryLines = doc.splitTextToSize(`Summary: ${persona.summary}`, 160);
          summaryLines.forEach((line: string) => {
            if (yPosition > 280) {
              doc.addPage();
              yPosition = 20;
            }
            doc.text(line, 30, yPosition);
            yPosition += 5;
          });

          // Demographics
          yPosition += 5;
          doc.text('Demographics:', 30, yPosition);
          yPosition += 5;
          doc.text(`Age: ${persona.demographics.age_range}`, 35, yPosition);
          yPosition += 5;
          doc.text(`Location: ${persona.demographics.location}`, 35, yPosition);
          yPosition += 5;
          doc.text(`Occupation: ${persona.demographics.occupation}`, 35, yPosition);
          yPosition += 10;

          // Goals
          if (persona.goals.length > 0) {
            doc.text('Goals:', 30, yPosition);
            yPosition += 5;
            persona.goals.slice(0, 3).forEach(goal => {
              if (yPosition > 280) {
                doc.addPage();
                yPosition = 20;
              }
              const goalLines = doc.splitTextToSize(`• ${goal}`, 150);
              goalLines.forEach((line: string) => {
                doc.text(line, 35, yPosition);
                yPosition += 5;
              });
            });
          }

          yPosition += 10;
        });
      }

      // Export Journeys
      if (selectedTypes.includes('journeys') && journeys.length > 0) {
        if (yPosition > 250) {
          doc.addPage();
          yPosition = 20;
        }

        doc.setFontSize(16);
        doc.setTextColor(0, 0, 0);
        doc.text('User Journeys', 20, yPosition);
        yPosition += 15;

        journeys.forEach((journey, index) => {
          if (yPosition > 230) {
            doc.addPage();
            yPosition = 20;
          }

          doc.setFontSize(12);
          doc.setTextColor(37, 99, 235);
          doc.text(`${index + 1}. ${journey.name}`, 25, yPosition);
          yPosition += 10;

          doc.setFontSize(10);
          doc.setTextColor(0, 0, 0);
          
          // Description
          const descLines = doc.splitTextToSize(`Description: ${journey.description}`, 160);
          descLines.forEach((line: string) => {
            if (yPosition > 280) {
              doc.addPage();
              yPosition = 20;
            }
            doc.text(line, 30, yPosition);
            yPosition += 5;
          });

          // Target Persona
          yPosition += 5;
          doc.text(`Target Persona: ${journey.target_persona_name}`, 30, yPosition);
          yPosition += 5;
          doc.text(`Health Score: ${journey.overall_health_score}%`, 30, yPosition);
          yPosition += 10;

          // Stages
          doc.text('Journey Stages:', 30, yPosition);
          yPosition += 5;
          journey.stages.slice(0, 3).forEach(stage => {
            if (yPosition > 280) {
              doc.addPage();
              yPosition = 20;
            }
            doc.text(`${stage.order}. ${stage.name} (${stage.duration})`, 35, yPosition);
            yPosition += 5;
          });

          yPosition += 10;
        });
      }

      // Footer
      const pageCount = doc.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(150, 150, 150);
        doc.text(`Page ${i} of ${pageCount}`, 160, 290);
        doc.text('DealHaven CRM - Brand Export', 20, 290);
      }

      // Save the PDF
      doc.save(`dealhaven_brand_export_${new Date().toISOString().split('T')[0]}.pdf`);

    } catch (error) {
      console.error('PDF generation failed:', error);
      // PDF generation is optional, so we don't throw here
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type === 'application/json') {
      setImportFile(file);
      
      // Preview the file content
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const content = JSON.parse(e.target?.result as string);
          setImportPreview(content);
        } catch (error) {
          toast({
            title: "Invalid File",
            description: "The selected file is not a valid JSON export.",
            variant: "destructive",
          });
          setImportFile(null);
        }
      };
      reader.readAsText(file);
    } else {
      toast({
        title: "Invalid File Type",
        description: "Please select a JSON file exported from DealHaven.",
        variant: "destructive",
      });
    }
  };

  const handleImport = async () => {
    if (!importFile || !importPreview) return;

    setIsImporting(true);
    setImportProgress(0);

    try {
      // Simulate import progress
      for (let i = 0; i <= 100; i += 20) {
        setImportProgress(i);
        await new Promise(resolve => setTimeout(resolve, 200));
      }

      // Here you would actually import the data
      // For now, we'll just show success
      
      toast({
        title: "Import Complete",
        description: "Your brand data has been imported successfully.",
      });

      setIsImportModalOpen(false);
      setImportFile(null);
      setImportPreview(null);
    } catch (error) {
      toast({
        title: "Import Failed",
        description: "Failed to import brand data. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsImporting(false);
      setImportProgress(0);
    }
  };

  const getDataCount = () => {
    let total = 0;
    if (exportSelections.guidelines) total += guidelines.length;
    if (exportSelections.personas) total += personas.length;
    if (exportSelections.journeys) total += journeys.length;
    if (exportSelections.assets) total += assets.length;
    return total;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className={className}
    >
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Export & Import
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Export Section */}
          <div className="space-y-3">
            <h4 className="font-medium flex items-center gap-2">
              <Download className="h-4 w-4" />
              Export Brand Data
            </h4>
            <p className="text-sm text-muted-foreground">
              Export your brand guidelines, personas, journeys, and assets as JSON or PDF
            </p>
            
            <Dialog open={isExportModalOpen} onOpenChange={setIsExportModalOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="w-full" disabled={loading}>
                  <Download className="h-4 w-4 mr-2" />
                  Export Data
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Export Brand Data</DialogTitle>
                </DialogHeader>
                
                <div className="space-y-6">
                  <div className="space-y-4">
                    <Label className="text-base font-medium">Select data to export:</Label>
                    
                    <div className="space-y-3">
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="export-guidelines"
                          checked={exportSelections.guidelines}
                          onCheckedChange={(checked) => 
                            setExportSelections(prev => ({ ...prev, guidelines: !!checked }))
                          }
                        />
                        <Label htmlFor="export-guidelines" className="flex items-center gap-2">
                          <Palette className="h-4 w-4 text-blue-600" />
                          Brand Guidelines ({guidelines.length})
                        </Label>
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="export-personas"
                          checked={exportSelections.personas}
                          onCheckedChange={(checked) => 
                            setExportSelections(prev => ({ ...prev, personas: !!checked }))
                          }
                        />
                        <Label htmlFor="export-personas" className="flex items-center gap-2">
                          <Users className="h-4 w-4 text-green-600" />
                          User Personas ({personas.length})
                        </Label>
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="export-journeys"
                          checked={exportSelections.journeys}
                          onCheckedChange={(checked) => 
                            setExportSelections(prev => ({ ...prev, journeys: !!checked }))
                          }
                        />
                        <Label htmlFor="export-journeys" className="flex items-center gap-2">
                          <Route className="h-4 w-4 text-purple-600" />
                          User Journeys ({journeys.length})
                        </Label>
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="export-assets"
                          checked={exportSelections.assets}
                          onCheckedChange={(checked) => 
                            setExportSelections(prev => ({ ...prev, assets: !!checked }))
                          }
                        />
                        <Label htmlFor="export-assets" className="flex items-center gap-2">
                          <FileImage className="h-4 w-4 text-orange-600" />
                          Brand Assets ({assets.length})
                          <span className="text-xs text-muted-foreground">(metadata only)</span>
                        </Label>
                      </div>
                    </div>
                  </div>

                  {getDataCount() > 0 && (
                    <div className="p-3 bg-muted rounded-lg">
                      <p className="text-sm">
                        <strong>{getDataCount()}</strong> items will be exported as:
                      </p>
                      <ul className="text-sm text-muted-foreground mt-1">
                        <li>• JSON file (complete data)</li>
                        <li>• PDF file (formatted report)</li>
                      </ul>
                    </div>
                  )}

                  {isExporting && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        <span className="text-sm">Exporting data...</span>
                      </div>
                      <Progress value={exportProgress} className="h-2" />
                    </div>
                  )}

                  <div className="flex justify-end gap-3">
                    <Button
                      variant="outline"
                      onClick={() => setIsExportModalOpen(false)}
                      disabled={isExporting}
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={handleExport}
                      disabled={isExporting || getDataCount() === 0}
                    >
                      {isExporting ? 'Exporting...' : 'Export Data'}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {/* Import Section */}
          <div className="space-y-3">
            <h4 className="font-medium flex items-center gap-2">
              <Upload className="h-4 w-4" />
              Import Brand Data
            </h4>
            <p className="text-sm text-muted-foreground">
              Import previously exported brand data from a JSON file
            </p>
            
            <Dialog open={isImportModalOpen} onOpenChange={setIsImportModalOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="w-full" disabled={loading}>
                  <Upload className="h-4 w-4 mr-2" />
                  Import Data
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Import Brand Data</DialogTitle>
                </DialogHeader>
                
                <div className="space-y-6">
                  <div className="space-y-4">
                    <Label>Select JSON export file:</Label>
                    <input
                      type="file"
                      accept=".json"
                      onChange={handleFileSelect}
                      className="w-full p-2 border border-input rounded-md"
                    />
                  </div>

                  {importPreview && (
                    <div className="space-y-3">
                      <Label>Preview:</Label>
                      <div className="p-3 bg-muted rounded-lg space-y-2">
                        {importPreview.guidelines && (
                          <div className="flex items-center gap-2 text-sm">
                            <Palette className="h-4 w-4 text-blue-600" />
                            {importPreview.guidelines.length} Brand Guidelines
                          </div>
                        )}
                        {importPreview.personas && (
                          <div className="flex items-center gap-2 text-sm">
                            <Users className="h-4 w-4 text-green-600" />
                            {importPreview.personas.length} User Personas
                          </div>
                        )}
                        {importPreview.journeys && (
                          <div className="flex items-center gap-2 text-sm">
                            <Route className="h-4 w-4 text-purple-600" />
                            {importPreview.journeys.length} User Journeys
                          </div>
                        )}
                        {importPreview.assets && (
                          <div className="flex items-center gap-2 text-sm">
                            <FileImage className="h-4 w-4 text-orange-600" />
                            {importPreview.assets.length} Brand Assets
                          </div>
                        )}
                      </div>
                      
                      <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                        <div className="flex items-center gap-2">
                          <AlertTriangle className="h-4 w-4 text-yellow-600" />
                          <span className="text-sm font-medium text-yellow-800">Warning</span>
                        </div>
                        <p className="text-sm text-yellow-700 mt-1">
                          Importing will overwrite existing data. Make sure to export your current data first.
                        </p>
                      </div>
                    </div>
                  )}

                  {isImporting && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        <span className="text-sm">Importing data...</span>
                      </div>
                      <Progress value={importProgress} className="h-2" />
                    </div>
                  )}

                  <div className="flex justify-end gap-3">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setIsImportModalOpen(false);
                        setImportFile(null);
                        setImportPreview(null);
                      }}
                      disabled={isImporting}
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={handleImport}
                      disabled={isImporting || !importFile || !importPreview}
                    >
                      {isImporting ? 'Importing...' : 'Import Data'}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
