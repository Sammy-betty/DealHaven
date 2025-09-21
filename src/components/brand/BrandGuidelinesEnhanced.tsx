import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { BrandGuideline, useBrand } from "@/hooks/useBrand";
import { useToast } from "@/hooks/use-toast";
import {
  Palette,
  Plus,
  Search,
  Filter,
  MoreVertical,
  Edit,
  Trash2,
  Eye,
  Download,
  Share2,
  Copy,
  FileText,
  Type,
  RefreshCw,
  CheckCircle,
  AlertTriangle,
  Clock,
  User,
  Calendar,
  Tag,
  Paperclip,
  X,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { z } from "zod";

interface BrandGuidelinesEnhancedProps {
  className?: string;
}

const createGuidelineSchema = z.object({
  title: z.string().min(1, "Title is required").max(100, "Title too long"),
  purpose: z.string().min(1, "Purpose is required").max(500, "Purpose too long"),
  voice_tone: z.string().min(1, "Voice & tone is required"),
  category: z.enum(["visual", "voice", "digital", "print", "comprehensive"]),
  status: z.enum(["draft", "review", "approved", "archived"]),
});

type CreateGuidelineForm = z.infer<typeof createGuidelineSchema>;

export function BrandGuidelinesEnhanced({ className }: BrandGuidelinesEnhancedProps) {
  const {
    filteredGuidelines,
    filters,
    updateFilters,
    createGuideline,
    updateGuideline,
    deleteGuideline,
    loading,
  } = useBrand();

  const [selectedGuideline, setSelectedGuideline] = useState<BrandGuideline | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  
  const [formData, setFormData] = useState<CreateGuidelineForm>({
    title: "",
    purpose: "",
    voice_tone: "",
    category: "comprehensive",
    status: "draft",
  });
  
  const [colorPalette, setColorPalette] = useState({
    primary: "#2563eb",
    secondary: "#7c3aed", 
    accent: "#059669",
    neutral: ["#f8fafc", "#e2e8f0", "#64748b", "#1e293b"],
  });

  const [typography, setTypography] = useState({
    primary_font: "Inter",
    secondary_font: "Roboto Mono",
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const { toast } = useToast();

  const handleCreateGuideline = async () => {
    try {
      const validatedData = createGuidelineSchema.parse(formData);
      
      await createGuideline({
        ...validatedData,
        typography: {
          primary_font: typography.primary_font,
          secondary_font: typography.secondary_font,
          font_sizes: {
            "heading-1": "2.5rem",
            "heading-2": "2rem", 
            "heading-3": "1.5rem",
            "body": "1rem",
            "caption": "0.875rem",
          },
        },
        color_palette: {
          ...colorPalette,
          semantic: {
            "success": "#059669",
            "warning": "#d97706",
            "error": "#dc2626",
            "info": "#2563eb",
          },
        },
        logo_usage: {
          variations: ["horizontal", "vertical", "icon-only"],
          minimum_size: "24px",
          clear_space: "Equal to logo height",
          do_not_use: [],
        },
        dos_donts: {
          dos: [],
          donts: [],
        },
        attachments: [],
        owner: "current-user",
        owner_name: "Current User",
        version: "1.0",
      });

      toast({
        title: "Guidelines Created",
        description: `${validatedData.title} has been created successfully.`,
      });

      setIsCreateModalOpen(false);
      setFormData({
        title: "",
        purpose: "",
        voice_tone: "",
        category: "comprehensive",
        status: "draft",
      });
      setFormErrors({});
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors: Record<string, string> = {};
        error.errors.forEach((err) => {
          if (err.path[0]) {
            errors[err.path[0] as string] = err.message;
          }
        });
        setFormErrors(errors);
      } else {
        toast({
          title: "Error",
          description: "Failed to create guidelines.",
          variant: "destructive",
        });
      }
    }
  };

  const handleEditGuideline = async () => {
    if (!selectedGuideline) return;

    try {
      const validatedData = createGuidelineSchema.parse(formData);
      
      await updateGuideline(selectedGuideline.id, {
        ...validatedData,
        typography: {
          ...selectedGuideline.typography,
          primary_font: typography.primary_font,
          secondary_font: typography.secondary_font,
        },
        color_palette: {
          ...selectedGuideline.color_palette,
          ...colorPalette,
        },
      });

      toast({
        title: "Guidelines Updated",
        description: `${validatedData.title} has been updated successfully.`,
      });

      setIsEditModalOpen(false);
      setSelectedGuideline(null);
      setFormErrors({});
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors: Record<string, string> = {};
        error.errors.forEach((err) => {
          if (err.path[0]) {
            errors[err.path[0] as string] = err.message;
          }
        });
        setFormErrors(errors);
      } else {
        toast({
          title: "Error",
          description: "Failed to update guidelines.",
          variant: "destructive",
        });
      }
    }
  };

  const handleDeleteGuideline = async () => {
    if (!selectedGuideline) return;

    try {
      await deleteGuideline(selectedGuideline.id);

      toast({
        title: "Guidelines Deleted",
        description: `${selectedGuideline.title} has been deleted.`,
      });

      setIsDeleteConfirmOpen(false);
      setSelectedGuideline(null);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete guidelines.",
        variant: "destructive",
      });
    }
  };

  const openEditModal = (guideline: BrandGuideline) => {
    setSelectedGuideline(guideline);
    setFormData({
      title: guideline.title,
      purpose: guideline.purpose,
      voice_tone: guideline.voice_tone,
      category: guideline.category,
      status: guideline.status,
    });
    setColorPalette({
      primary: guideline.color_palette.primary,
      secondary: guideline.color_palette.secondary,
      accent: guideline.color_palette.accent,
      neutral: guideline.color_palette.neutral,
    });
    setTypography({
      primary_font: guideline.typography.primary_font,
      secondary_font: guideline.typography.secondary_font,
    });
    setFormErrors({});
    setIsEditModalOpen(true);
  };

  const getCategoryIcon = (category: BrandGuideline['category']) => {
    switch (category) {
      case 'visual': return Palette;
      case 'voice': return Type;
      case 'digital': return RefreshCw;
      case 'print': return FileText;
      default: return Palette;
    }
  };

  const getCategoryColor = (category: BrandGuideline['category']) => {
    switch (category) {
      case 'visual': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'voice': return 'bg-green-100 text-green-700 border-green-200';
      case 'digital': return 'bg-purple-100 text-purple-700 border-purple-200';
      case 'print': return 'bg-orange-100 text-orange-700 border-orange-200';
      default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const getStatusIcon = (status: BrandGuideline['status']) => {
    switch (status) {
      case 'approved': return CheckCircle;
      case 'review': return AlertTriangle;
      case 'draft': return Clock;
      default: return FileText;
    }
  };

  const getStatusColor = (status: BrandGuideline['status']) => {
    switch (status) {
      case 'approved': return 'text-green-600 bg-green-100';
      case 'review': return 'text-yellow-600 bg-yellow-100';
      case 'draft': return 'text-gray-600 bg-gray-100';
      case 'archived': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <TooltipProvider>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className={className}
      >
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Palette className="h-5 w-5" />
                  Brand Guidelines
                </CardTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  Manage your brand identity and visual guidelines
                </p>
              </div>

              <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
                <DialogTrigger asChild>
                  <Button className="flex items-center gap-2">
                    <Plus className="h-4 w-4" />
                    Create Guidelines
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Create Brand Guidelines</DialogTitle>
                  </DialogHeader>

                  <div className="space-y-6">
                    {/* Basic Information */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="title">Title *</Label>
                        <Input
                          id="title"
                          value={formData.title}
                          onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                          placeholder="e.g., Primary Brand Guidelines"
                          className={formErrors.title ? "border-red-500" : ""}
                        />
                        {formErrors.title && (
                          <p className="text-sm text-red-500">{formErrors.title}</p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="category">Category *</Label>
                        <Select
                          value={formData.category}
                          onValueChange={(value: any) => setFormData(prev => ({ ...prev, category: value }))}
                        >
                          <SelectTrigger className={formErrors.category ? "border-red-500" : ""}>
                            <SelectValue placeholder="Select category" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="visual">Visual Identity</SelectItem>
                            <SelectItem value="voice">Voice & Tone</SelectItem>
                            <SelectItem value="digital">Digital Guidelines</SelectItem>
                            <SelectItem value="print">Print Guidelines</SelectItem>
                            <SelectItem value="comprehensive">Comprehensive</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="purpose">Purpose *</Label>
                      <Textarea
                        id="purpose"
                        value={formData.purpose}
                        onChange={(e) => setFormData(prev => ({ ...prev, purpose: e.target.value }))}
                        placeholder="Describe the purpose and scope of these guidelines..."
                        rows={3}
                        className={formErrors.purpose ? "border-red-500" : ""}
                      />
                      {formErrors.purpose && (
                        <p className="text-sm text-red-500">{formErrors.purpose}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="voice-tone">Voice & Tone *</Label>
                      <Textarea
                        id="voice-tone"
                        value={formData.voice_tone}
                        onChange={(e) => setFormData(prev => ({ ...prev, voice_tone: e.target.value }))}
                        placeholder="Define your brand's voice and tone..."
                        rows={3}
                        className={formErrors.voice_tone ? "border-red-500" : ""}
                      />
                      {formErrors.voice_tone && (
                        <p className="text-sm text-red-500">{formErrors.voice_tone}</p>
                      )}
                    </div>

                    {/* Color Palette */}
                    <div className="space-y-4">
                      <Label className="text-base font-medium">Color Palette</Label>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="primary-color">Primary</Label>
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              id="primary-color"
                              value={colorPalette.primary}
                              onChange={(e) => setColorPalette(prev => ({ ...prev, primary: e.target.value }))}
                              className="w-12 h-10 border rounded cursor-pointer"
                            />
                            <Input
                              value={colorPalette.primary}
                              onChange={(e) => setColorPalette(prev => ({ ...prev, primary: e.target.value }))}
                              className="flex-1"
                            />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="secondary-color">Secondary</Label>
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              id="secondary-color"
                              value={colorPalette.secondary}
                              onChange={(e) => setColorPalette(prev => ({ ...prev, secondary: e.target.value }))}
                              className="w-12 h-10 border rounded cursor-pointer"
                            />
                            <Input
                              value={colorPalette.secondary}
                              onChange={(e) => setColorPalette(prev => ({ ...prev, secondary: e.target.value }))}
                              className="flex-1"
                            />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="accent-color">Accent</Label>
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              id="accent-color"
                              value={colorPalette.accent}
                              onChange={(e) => setColorPalette(prev => ({ ...prev, accent: e.target.value }))}
                              className="w-12 h-10 border rounded cursor-pointer"
                            />
                            <Input
                              value={colorPalette.accent}
                              onChange={(e) => setColorPalette(prev => ({ ...prev, accent: e.target.value }))}
                              className="flex-1"
                            />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label>Status</Label>
                          <Select
                            value={formData.status}
                            onValueChange={(value: any) => setFormData(prev => ({ ...prev, status: value }))}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="draft">Draft</SelectItem>
                              <SelectItem value="review">Under Review</SelectItem>
                              <SelectItem value="approved">Approved</SelectItem>
                              <SelectItem value="archived">Archived</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      {/* Color Preview */}
                      <div className="p-4 border rounded-lg bg-gray-50">
                        <Label className="text-sm font-medium mb-2 block">Color Preview</Label>
                        <div className="flex gap-2">
                          <div
                            className="w-16 h-16 rounded-lg border-2 border-white shadow-sm"
                            style={{ backgroundColor: colorPalette.primary }}
                          />
                          <div
                            className="w-16 h-16 rounded-lg border-2 border-white shadow-sm"
                            style={{ backgroundColor: colorPalette.secondary }}
                          />
                          <div
                            className="w-16 h-16 rounded-lg border-2 border-white shadow-sm"
                            style={{ backgroundColor: colorPalette.accent }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Typography */}
                    <div className="space-y-4">
                      <Label className="text-base font-medium">Typography</Label>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="primary-font">Primary Font</Label>
                          <Input
                            id="primary-font"
                            value={typography.primary_font}
                            onChange={(e) => setTypography(prev => ({ ...prev, primary_font: e.target.value }))}
                            placeholder="e.g., Inter"
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="secondary-font">Secondary Font</Label>
                          <Input
                            id="secondary-font"
                            value={typography.secondary_font}
                            onChange={(e) => setTypography(prev => ({ ...prev, secondary_font: e.target.value }))}
                            placeholder="e.g., Roboto Mono"
                          />
                        </div>
                      </div>

                      {/* Typography Preview */}
                      <div className="p-4 border rounded-lg bg-gray-50">
                        <Label className="text-sm font-medium mb-2 block">Typography Preview</Label>
                        <div className="space-y-2">
                          <div style={{ fontFamily: typography.primary_font }} className="text-2xl font-bold">
                            Heading - {typography.primary_font}
                          </div>
                          <div style={{ fontFamily: typography.secondary_font }} className="text-sm text-muted-foreground">
                            Body text - {typography.secondary_font}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-end gap-3">
                      <Button
                        variant="outline"
                        onClick={() => {
                          setIsCreateModalOpen(false);
                          setFormData({
                            title: "",
                            purpose: "",
                            voice_tone: "",
                            category: "comprehensive",
                            status: "draft",
                          });
                          setFormErrors({});
                        }}
                      >
                        Cancel
                      </Button>
                      <Button onClick={handleCreateGuideline}>
                        Create Guidelines
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </CardHeader>

          <CardContent>
            {/* Search and Filters */}
            <div className="flex flex-col md:flex-row gap-4 mb-6">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search guidelines..."
                  value={filters.guidelineSearch}
                  onChange={(e) => updateFilters({ guidelineSearch: e.target.value })}
                  className="pl-10"
                />
              </div>

              <Select
                value={filters.guidelineStatus}
                onValueChange={(value) => updateFilters({ guidelineStatus: value })}
              >
                <SelectTrigger className="w-full md:w-48">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="review">Under Review</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="archived">Archived</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={filters.guidelineCategory}
                onValueChange={(value) => updateFilters({ guidelineCategory: value })}
              >
                <SelectTrigger className="w-full md:w-48">
                  <Tag className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="visual">Visual Identity</SelectItem>
                  <SelectItem value="voice">Voice & Tone</SelectItem>
                  <SelectItem value="digital">Digital Guidelines</SelectItem>
                  <SelectItem value="print">Print Guidelines</SelectItem>
                  <SelectItem value="comprehensive">Comprehensive</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Results Summary */}
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm text-muted-foreground">
                {filteredGuidelines.length} guideline{filteredGuidelines.length !== 1 ? 's' : ''} found
              </p>
            </div>

            {/* Guidelines Grid */}
            {filteredGuidelines.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3 }}
                className="text-center py-12"
              >
                <Palette className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No brand guidelines found
                </h3>
                <p className="text-muted-foreground mb-4">
                  {filters.guidelineSearch || filters.guidelineStatus !== "all" || filters.guidelineCategory !== "all"
                    ? 'Try adjusting your filters to find guidelines.'
                    : 'Create your first brand guidelines to establish your visual identity.'
                  }
                </p>
                {(!filters.guidelineSearch && filters.guidelineStatus === "all" && filters.guidelineCategory === "all") && (
                  <Button
                    onClick={() => setIsCreateModalOpen(true)}
                    className="flex items-center gap-2"
                  >
                    <Plus className="h-4 w-4" />
                    Create First Guidelines
                  </Button>
                )}
              </motion.div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <AnimatePresence>
                  {filteredGuidelines.map((guideline, index) => {
                    const CategoryIcon = getCategoryIcon(guideline.category);
                    const StatusIcon = getStatusIcon(guideline.status);
                    
                    return (
                      <motion.div
                        key={guideline.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        transition={{ duration: 0.3, delay: index * 0.05 }}
                        whileHover={{ scale: 1.02 }}
                        className="transition-transform duration-200"
                      >
                        <Card className="h-full">
                          <CardContent className="p-4">
                            <div className="flex items-start justify-between mb-3">
                              <div className="flex items-center gap-3">
                                <div className={`p-2 rounded-lg ${getCategoryColor(guideline.category)}`}>
                                  <CategoryIcon className="h-4 w-4" />
                                </div>
                                <div>
                                  <h4 className="font-medium">{guideline.title}</h4>
                                  <div className="flex items-center gap-2 mt-1">
                                    <Badge
                                      variant="outline"
                                      className={`text-xs ${getCategoryColor(guideline.category)}`}
                                    >
                                      {guideline.category}
                                    </Badge>
                                    <div className={`p-1 rounded-full ${getStatusColor(guideline.status)}`}>
                                      <StatusIcon className="h-3 w-3" />
                                    </div>
                                  </div>
                                </div>
                              </div>

                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                    <MoreVertical className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem onClick={() => {
                                    setSelectedGuideline(guideline);
                                    setIsDetailsModalOpen(true);
                                  }}>
                                    <Eye className="h-4 w-4 mr-2" />
                                    View Details
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => openEditModal(guideline)}>
                                    <Edit className="h-4 w-4 mr-2" />
                                    Edit Guidelines
                                  </DropdownMenuItem>
                                  <DropdownMenuItem>
                                    <Share2 className="h-4 w-4 mr-2" />
                                    Share
                                  </DropdownMenuItem>
                                  <DropdownMenuItem>
                                    <Download className="h-4 w-4 mr-2" />
                                    Export PDF
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => {
                                      setSelectedGuideline(guideline);
                                      setIsDeleteConfirmOpen(true);
                                    }}
                                    className="text-red-600"
                                  >
                                    <Trash2 className="h-4 w-4 mr-2" />
                                    Delete
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>

                            <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                              {guideline.purpose}
                            </p>

                            {/* Color Palette Preview */}
                            <div className="mb-4">
                              <Label className="text-xs text-muted-foreground mb-2 block">Color Palette</Label>
                              <div className="flex gap-1">
                                <div
                                  className="w-6 h-6 rounded border"
                                  style={{ backgroundColor: guideline.color_palette.primary }}
                                />
                                <div
                                  className="w-6 h-6 rounded border"
                                  style={{ backgroundColor: guideline.color_palette.secondary }}
                                />
                                <div
                                  className="w-6 h-6 rounded border"
                                  style={{ backgroundColor: guideline.color_palette.accent }}
                                />
                              </div>
                            </div>

                            <div className="space-y-3">
                              <div className="flex items-center justify-between text-sm">
                                <span className="text-muted-foreground">Version:</span>
                                <span className="font-medium">{guideline.version}</span>
                              </div>
                              
                              <div className="flex items-center justify-between text-sm">
                                <span className="text-muted-foreground">Owner:</span>
                                <span className="font-medium">{guideline.owner_name}</span>
                              </div>

                              <div className="flex items-center justify-between text-sm">
                                <span className="text-muted-foreground">Updated:</span>
                                <span className="font-medium">
                                  {formatDistanceToNow(new Date(guideline.last_updated), { addSuffix: true })}
                                </span>
                              </div>

                              {guideline.attachments.length > 0 && (
                                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                                  <Paperclip className="h-3 w-3" />
                                  <span>{guideline.attachments.length} attachment{guideline.attachments.length !== 1 ? 's' : ''}</span>
                                </div>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Edit Guidelines Modal - Similar structure to create modal */}
        <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Guidelines: {selectedGuideline?.title}</DialogTitle>
            </DialogHeader>
            {/* Same form content as create modal but with pre-filled data */}
            <div className="flex justify-end gap-3 mt-6">
              <Button
                variant="outline"
                onClick={() => {
                  setIsEditModalOpen(false);
                  setSelectedGuideline(null);
                  setFormErrors({});
                }}
              >
                Cancel
              </Button>
              <Button onClick={handleEditGuideline}>
                Update Guidelines
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Details Modal */}
        <Dialog open={isDetailsModalOpen} onOpenChange={setIsDetailsModalOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{selectedGuideline?.title}</DialogTitle>
            </DialogHeader>
            {selectedGuideline && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium">Category</Label>
                    <Badge className={`mt-1 ${getCategoryColor(selectedGuideline.category)}`}>
                      {selectedGuideline.category}
                    </Badge>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Status</Label>
                    <div className={`flex items-center gap-1 mt-1 ${getStatusColor(selectedGuideline.status)}`}>
                      {(() => {
                        const StatusIcon = getStatusIcon(selectedGuideline.status);
                        return <StatusIcon className="h-4 w-4" />;
                      })()}
                      <span className="capitalize">{selectedGuideline.status}</span>
                    </div>
                  </div>
                </div>
                
                <div>
                  <Label className="text-sm font-medium">Purpose</Label>
                  <p className="mt-1 text-sm text-muted-foreground">{selectedGuideline.purpose}</p>
                </div>

                <div>
                  <Label className="text-sm font-medium">Voice & Tone</Label>
                  <p className="mt-1 text-sm text-muted-foreground">{selectedGuideline.voice_tone}</p>
                </div>

                {/* Color Palette Display */}
                <div>
                  <Label className="text-sm font-medium mb-3 block">Color Palette</Label>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center">
                      <div
                        className="w-16 h-16 rounded-lg border mx-auto mb-2"
                        style={{ backgroundColor: selectedGuideline.color_palette.primary }}
                      />
                      <div className="text-xs font-medium">Primary</div>
                      <div className="text-xs text-muted-foreground">{selectedGuideline.color_palette.primary}</div>
                    </div>
                    <div className="text-center">
                      <div
                        className="w-16 h-16 rounded-lg border mx-auto mb-2"
                        style={{ backgroundColor: selectedGuideline.color_palette.secondary }}
                      />
                      <div className="text-xs font-medium">Secondary</div>
                      <div className="text-xs text-muted-foreground">{selectedGuideline.color_palette.secondary}</div>
                    </div>
                    <div className="text-center">
                      <div
                        className="w-16 h-16 rounded-lg border mx-auto mb-2"
                        style={{ backgroundColor: selectedGuideline.color_palette.accent }}
                      />
                      <div className="text-xs font-medium">Accent</div>
                      <div className="text-xs text-muted-foreground">{selectedGuideline.color_palette.accent}</div>
                    </div>
                  </div>
                </div>

                {/* Typography Display */}
                <div>
                  <Label className="text-sm font-medium mb-3 block">Typography</Label>
                  <div className="space-y-4 p-4 border rounded-lg">
                    <div>
                      <div className="text-lg font-bold" style={{ fontFamily: selectedGuideline.typography.primary_font }}>
                        {selectedGuideline.typography.primary_font} - Primary Font
                      </div>
                      <div className="text-sm text-muted-foreground">Used for headings and main content</div>
                    </div>
                    <div>
                      <div className="text-sm" style={{ fontFamily: selectedGuideline.typography.secondary_font }}>
                        {selectedGuideline.typography.secondary_font} - Secondary Font
                      </div>
                      <div className="text-xs text-muted-foreground">Used for code and monospace content</div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Modal */}
        <Dialog open={isDeleteConfirmOpen} onOpenChange={setIsDeleteConfirmOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-red-500" />
                Delete Guidelines
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4">
              <p>
                Are you sure you want to delete <strong>{selectedGuideline?.title}</strong>?
              </p>
              
              <p className="text-sm text-muted-foreground">
                This action cannot be undone. All associated data will be permanently removed.
              </p>
            </div>

            <div className="flex justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  setIsDeleteConfirmOpen(false);
                  setSelectedGuideline(null);
                }}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleDeleteGuideline}
              >
                Delete Guidelines
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </motion.div>
    </TooltipProvider>
  );
}
