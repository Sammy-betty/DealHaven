import { useState, useRef } from "react";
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
import { Switch } from "@/components/ui/switch";
import { BrandAsset, useBrand } from "@/hooks/useBrand";
import { useToast } from "@/hooks/use-toast";
import {
  FileText,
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
  Upload,
  Image,
  File,
  FileImage,
  Palette,
  Type,
  Folder,
  Link,
  Clock,
  User,
  Calendar,
  Tag,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  Globe,
  Lock,
  X,
  CloudUpload,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { z } from "zod";

interface BrandAssetsManagerProps {
  className?: string;
}

const uploadAssetSchema = z.object({
  name: z.string().min(1, "Name is required").max(100, "Name too long"),
  description: z.string().optional(),
  asset_type: z.enum(["logo", "color_tokens", "typography", "imagery", "icons", "templates", "other"]),
  is_public: z.boolean(),
});

type UploadAssetForm = z.infer<typeof uploadAssetSchema>;

export function BrandAssetsManager({ className }: BrandAssetsManagerProps) {
  const {
    filteredAssets,
    filters,
    updateFilters,
    uploadAsset,
    deleteAsset,
    loading,
  } = useBrand();

  const [selectedAsset, setSelectedAsset] = useState<BrandAsset | null>(null);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  
  const [formData, setFormData] = useState<UploadAssetForm>({
    name: "",
    description: "",
    asset_type: "other",
    is_public: false,
  });

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [tags, setTags] = useState<string[]>([]);
  const [newTagInput, setNewTagInput] = useState("");
  const [previewUrl, setPreviewUrl] = useState<string>("");

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      asset_type: "other",
      is_public: false,
    });
    setSelectedFile(null);
    setTags([]);
    setPreviewUrl("");
    setFormErrors({});
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (file: File) => {
    setSelectedFile(file);
    if (!formData.name) {
      setFormData(prev => ({ ...prev, name: file.name.split('.')[0] }));
    }

    // Create preview for images
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setPreviewUrl(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      setPreviewUrl("");
    }

    // Auto-detect asset type
    const extension = file.name.split('.').pop()?.toLowerCase();
    if (file.type.startsWith('image/')) {
      if (file.name.toLowerCase().includes('logo')) {
        setFormData(prev => ({ ...prev, asset_type: 'logo' }));
      } else {
        setFormData(prev => ({ ...prev, asset_type: 'imagery' }));
      }
    } else if (extension === 'json' && file.name.toLowerCase().includes('color')) {
      setFormData(prev => ({ ...prev, asset_type: 'color_tokens' }));
    } else if (['pdf', 'doc', 'docx'].includes(extension || '')) {
      setFormData(prev => ({ ...prev, asset_type: 'templates' }));
    }
  };

  const handleUploadAsset = async () => {
    if (!selectedFile) {
      toast({
        title: "Error",
        description: "Please select a file to upload.",
        variant: "destructive",
      });
      return;
    }

    try {
      const validatedData = uploadAssetSchema.parse(formData);
      
      // Mock file upload - in real app, would upload to storage service
      const mockFileUrl = `/assets/${selectedFile.name}`;
      const mockThumbnailUrl = selectedFile.type.startsWith('image/') ? mockFileUrl : undefined;
      
      await uploadAsset({
        ...validatedData,
        file_url: mockFileUrl,
        file_type: selectedFile.type,
        file_size: selectedFile.size,
        thumbnail_url: mockThumbnailUrl,
        version: "1.0",
        tags,
        metadata: {
          original_name: selectedFile.name,
          uploaded_at: new Date().toISOString(),
          file_extension: selectedFile.name.split('.').pop(),
        },
        uploaded_by: "current-user",
        uploaded_by_name: "Current User",
      });

      toast({
        title: "Asset Uploaded",
        description: `${validatedData.name} has been uploaded successfully.`,
      });

      setIsUploadModalOpen(false);
      resetForm();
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
          description: "Failed to upload asset.",
          variant: "destructive",
        });
      }
    }
  };

  const handleDeleteAsset = async () => {
    if (!selectedAsset) return;

    try {
      await deleteAsset(selectedAsset.id);

      toast({
        title: "Asset Deleted",
        description: `${selectedAsset.name} has been deleted.`,
      });

      setIsDeleteConfirmOpen(false);
      setSelectedAsset(null);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete asset.",
        variant: "destructive",
      });
    }
  };

  const addTag = () => {
    if (newTagInput.trim() && !tags.includes(newTagInput.trim())) {
      setTags(prev => [...prev, newTagInput.trim()]);
      setNewTagInput("");
    }
  };

  const removeTag = (index: number) => {
    setTags(prev => prev.filter((_, i) => i !== index));
  };

  const getAssetTypeIcon = (type: BrandAsset['asset_type']) => {
    switch (type) {
      case 'logo': return Image;
      case 'color_tokens': return Palette;
      case 'typography': return Type;
      case 'imagery': return FileImage;
      case 'icons': return Folder;
      case 'templates': return File;
      default: return FileText;
    }
  };

  const getAssetTypeColor = (type: BrandAsset['asset_type']) => {
    switch (type) {
      case 'logo': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'color_tokens': return 'bg-purple-100 text-purple-700 border-purple-200';
      case 'typography': return 'bg-green-100 text-green-700 border-green-200';
      case 'imagery': return 'bg-orange-100 text-orange-700 border-orange-200';
      case 'icons': return 'bg-yellow-100 text-yellow-700 border-yellow-200';
      case 'templates': return 'bg-red-100 text-red-700 border-red-200';
      default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const copyShareUrl = (asset: BrandAsset) => {
    if (asset.share_url) {
      navigator.clipboard.writeText(asset.share_url);
      toast({
        title: "Link Copied",
        description: "Share link has been copied to clipboard.",
      });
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
                  <FileText className="h-5 w-5" />
                  Brand Assets
                </CardTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  Manage and organize your brand assets and resources
                </p>
              </div>

              <Dialog open={isUploadModalOpen} onOpenChange={setIsUploadModalOpen}>
                <DialogTrigger asChild>
                  <Button className="flex items-center gap-2">
                    <Upload className="h-4 w-4" />
                    Upload Asset
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>Upload Brand Asset</DialogTitle>
                  </DialogHeader>

                  <div className="space-y-6">
                    {/* File Upload Area */}
                    <div
                      className={`relative border-2 border-dashed rounded-lg p-8 transition-colors ${
                        dragActive
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-300 hover:border-gray-400'
                      }`}
                      onDragEnter={handleDrag}
                      onDragLeave={handleDrag}
                      onDragOver={handleDrag}
                      onDrop={handleDrop}
                    >
                      <input
                        ref={fileInputRef}
                        type="file"
                        className="hidden"
                        onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
                        accept="image/*,.pdf,.doc,.docx,.json,.svg,.eps,.ai,.psd,.sketch,.fig"
                      />
                      
                      {selectedFile ? (
                        <div className="text-center">
                          {previewUrl ? (
                            <div className="mb-4">
                              <img
                                src={previewUrl}
                                alt="Preview"
                                className="max-h-32 mx-auto rounded border"
                              />
                            </div>
                          ) : (
                            <FileText className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                          )}
                          <p className="font-medium">{selectedFile.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {formatFileSize(selectedFile.size)}
                          </p>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelectedFile(null);
                              setPreviewUrl("");
                            }}
                            className="mt-2"
                          >
                            Remove
                          </Button>
                        </div>
                      ) : (
                        <div className="text-center">
                          <CloudUpload className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                          <p className="text-lg font-medium mb-2">
                            Drop files here or click to upload
                          </p>
                          <p className="text-sm text-muted-foreground mb-4">
                            Supports images, documents, design files, and more
                          </p>
                          <Button
                            variant="outline"
                            onClick={() => fileInputRef.current?.click()}
                          >
                            Choose Files
                          </Button>
                        </div>
                      )}
                    </div>

                    {/* Asset Information */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="asset-name">Asset Name *</Label>
                        <Input
                          id="asset-name"
                          value={formData.name}
                          onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                          placeholder="e.g., Primary Logo"
                          className={formErrors.name ? "border-red-500" : ""}
                        />
                        {formErrors.name && (
                          <p className="text-sm text-red-500">{formErrors.name}</p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="asset-type">Asset Type *</Label>
                        <Select
                          value={formData.asset_type}
                          onValueChange={(value: any) => setFormData(prev => ({ ...prev, asset_type: value }))}
                        >
                          <SelectTrigger className={formErrors.asset_type ? "border-red-500" : ""}>
                            <SelectValue placeholder="Select asset type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="logo">Logo</SelectItem>
                            <SelectItem value="color_tokens">Color Tokens</SelectItem>
                            <SelectItem value="typography">Typography</SelectItem>
                            <SelectItem value="imagery">Imagery</SelectItem>
                            <SelectItem value="icons">Icons</SelectItem>
                            <SelectItem value="templates">Templates</SelectItem>
                            <SelectItem value="other">Other</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="description">Description</Label>
                      <Textarea
                        id="description"
                        value={formData.description}
                        onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                        placeholder="Brief description of this asset..."
                        rows={3}
                      />
                    </div>

                    {/* Tags */}
                    <div className="space-y-2">
                      <Label>Tags</Label>
                      <div className="flex flex-wrap gap-2 mb-2">
                        {tags.map((tag, index) => (
                          <Badge key={index} variant="secondary" className="flex items-center gap-1">
                            {tag}
                            <X
                              className="h-3 w-3 cursor-pointer hover:text-red-500"
                              onClick={() => removeTag(index)}
                            />
                          </Badge>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <Input
                          value={newTagInput}
                          onChange={(e) => setNewTagInput(e.target.value)}
                          placeholder="Add a tag..."
                          onKeyPress={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              addTag();
                            }
                          }}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          onClick={addTag}
                        >
                          Add
                        </Button>
                      </div>
                    </div>

                    {/* Visibility */}
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label>Public Access</Label>
                        <p className="text-sm text-muted-foreground">
                          Allow public access via share link
                        </p>
                      </div>
                      <Switch
                        checked={formData.is_public}
                        onCheckedChange={(checked) => setFormData(prev => ({ ...prev, is_public: checked }))}
                      />
                    </div>

                    <div className="flex justify-end gap-3">
                      <Button
                        variant="outline"
                        onClick={() => {
                          setIsUploadModalOpen(false);
                          resetForm();
                        }}
                      >
                        Cancel
                      </Button>
                      <Button onClick={handleUploadAsset}>
                        Upload Asset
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
                  placeholder="Search assets..."
                  value={filters.assetSearch}
                  onChange={(e) => updateFilters({ assetSearch: e.target.value })}
                  className="pl-10"
                />
              </div>

              <Select
                value={filters.assetType}
                onValueChange={(value) => updateFilters({ assetType: value })}
              >
                <SelectTrigger className="w-full md:w-48">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="All Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="logo">Logo</SelectItem>
                  <SelectItem value="color_tokens">Color Tokens</SelectItem>
                  <SelectItem value="typography">Typography</SelectItem>
                  <SelectItem value="imagery">Imagery</SelectItem>
                  <SelectItem value="icons">Icons</SelectItem>
                  <SelectItem value="templates">Templates</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Results Summary */}
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm text-muted-foreground">
                {filteredAssets.length} asset{filteredAssets.length !== 1 ? 's' : ''} found
              </p>
            </div>

            {/* Assets Grid */}
            {filteredAssets.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3 }}
                className="text-center py-12"
              >
                <FileText className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No brand assets found
                </h3>
                <p className="text-muted-foreground mb-4">
                  {filters.assetSearch || filters.assetType !== "all"
                    ? 'Try adjusting your filters to find assets.'
                    : 'Upload your first brand asset to get started.'
                  }
                </p>
                {(!filters.assetSearch && filters.assetType === "all") && (
                  <Button
                    onClick={() => setIsUploadModalOpen(true)}
                    className="flex items-center gap-2"
                  >
                    <Upload className="h-4 w-4" />
                    Upload First Asset
                  </Button>
                )}
              </motion.div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                <AnimatePresence>
                  {filteredAssets.map((asset, index) => {
                    const AssetIcon = getAssetTypeIcon(asset.asset_type);
                    
                    return (
                      <motion.div
                        key={asset.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        transition={{ duration: 0.3, delay: index * 0.05 }}
                        whileHover={{ scale: 1.02 }}
                        className="transition-transform duration-200"
                      >
                        <Card className="h-full">
                          <CardContent className="p-4">
                            {/* Asset Preview */}
                            <div className="aspect-square bg-gray-50 rounded-lg mb-4 overflow-hidden">
                              {asset.thumbnail_url ? (
                                <img
                                  src={asset.thumbnail_url}
                                  alt={asset.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center">
                                  <AssetIcon className="h-12 w-12 text-muted-foreground" />
                                </div>
                              )}
                            </div>

                            {/* Asset Info */}
                            <div className="space-y-3">
                              <div className="flex items-start justify-between">
                                <div className="flex-1 min-w-0">
                                  <h4 className="font-medium truncate">{asset.name}</h4>
                                  <div className="flex items-center gap-2 mt-1">
                                    <Badge
                                      variant="outline"
                                      className={`text-xs ${getAssetTypeColor(asset.asset_type)}`}
                                    >
                                      {asset.asset_type.replace('_', ' ')}
                                    </Badge>
                                    <span className="text-xs text-muted-foreground">
                                      v{asset.version}
                                    </span>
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
                                      setSelectedAsset(asset);
                                      setIsDetailsModalOpen(true);
                                    }}>
                                      <Eye className="h-4 w-4 mr-2" />
                                      View Details
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => window.open(asset.file_url, '_blank')}>
                                      <Download className="h-4 w-4 mr-2" />
                                      Download
                                    </DropdownMenuItem>
                                    {asset.is_public && asset.share_url && (
                                      <DropdownMenuItem onClick={() => copyShareUrl(asset)}>
                                        <Copy className="h-4 w-4 mr-2" />
                                        Copy Link
                                      </DropdownMenuItem>
                                    )}
                                    <DropdownMenuItem>
                                      <Share2 className="h-4 w-4 mr-2" />
                                      Share
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => {
                                        setSelectedAsset(asset);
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

                              {asset.description && (
                                <p className="text-sm text-muted-foreground line-clamp-2">
                                  {asset.description}
                                </p>
                              )}

                              <div className="flex items-center justify-between text-sm">
                                <span className="text-muted-foreground">Size:</span>
                                <span className="font-medium">{formatFileSize(asset.file_size)}</span>
                              </div>

                              {/* Tags */}
                              {asset.tags.length > 0 && (
                                <div>
                                  <div className="flex flex-wrap gap-1">
                                    {asset.tags.slice(0, 2).map((tag, idx) => (
                                      <Badge key={idx} variant="outline" className="text-xs">
                                        {tag}
                                      </Badge>
                                    ))}
                                    {asset.tags.length > 2 && (
                                      <Badge variant="outline" className="text-xs">
                                        +{asset.tags.length - 2}
                                      </Badge>
                                    )}
                                  </div>
                                </div>
                              )}

                              {/* Visibility */}
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1">
                                  {asset.is_public ? (
                                    <>
                                      <Globe className="h-3 w-3 text-green-600" />
                                      <span className="text-xs text-green-600">Public</span>
                                    </>
                                  ) : (
                                    <>
                                      <Lock className="h-3 w-3 text-gray-600" />
                                      <span className="text-xs text-gray-600">Private</span>
                                    </>
                                  )}
                                </div>
                                <span className="text-xs text-muted-foreground">
                                  {formatDistanceToNow(new Date(asset.last_updated), { addSuffix: true })}
                                </span>
                              </div>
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

        {/* Details Modal */}
        <Dialog open={isDetailsModalOpen} onOpenChange={setIsDetailsModalOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{selectedAsset?.name}</DialogTitle>
            </DialogHeader>
            {selectedAsset && (
              <div className="space-y-6">
                {/* Asset Preview */}
                <div className="aspect-video bg-gray-50 rounded-lg overflow-hidden">
                  {selectedAsset.thumbnail_url ? (
                    <img
                      src={selectedAsset.thumbnail_url}
                      alt={selectedAsset.name}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      {(() => {
                        const AssetIcon = getAssetTypeIcon(selectedAsset.asset_type);
                        return <AssetIcon className="h-16 w-16 text-muted-foreground" />;
                      })()}
                    </div>
                  )}
                </div>

                {/* Asset Details */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium">Type</Label>
                    <Badge className={`mt-1 ${getAssetTypeColor(selectedAsset.asset_type)}`}>
                      {selectedAsset.asset_type.replace('_', ' ')}
                    </Badge>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Version</Label>
                    <p className="text-sm text-muted-foreground mt-1">v{selectedAsset.version}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Size</Label>
                    <p className="text-sm text-muted-foreground mt-1">{formatFileSize(selectedAsset.file_size)}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Visibility</Label>
                    <div className="flex items-center gap-1 mt-1">
                      {selectedAsset.is_public ? (
                        <>
                          <Globe className="h-3 w-3 text-green-600" />
                          <span className="text-sm text-green-600">Public</span>
                        </>
                      ) : (
                        <>
                          <Lock className="h-3 w-3 text-gray-600" />
                          <span className="text-sm text-gray-600">Private</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {selectedAsset.description && (
                  <div>
                    <Label className="text-sm font-medium">Description</Label>
                    <p className="text-sm text-muted-foreground mt-1">{selectedAsset.description}</p>
                  </div>
                )}

                {selectedAsset.tags.length > 0 && (
                  <div>
                    <Label className="text-sm font-medium mb-2 block">Tags</Label>
                    <div className="flex flex-wrap gap-2">
                      {selectedAsset.tags.map((tag, idx) => (
                        <Badge key={idx} variant="outline">{tag}</Badge>
                      ))}
                    </div>
                  </div>
                )}

                {selectedAsset.is_public && selectedAsset.share_url && (
                  <div>
                    <Label className="text-sm font-medium">Share URL</Label>
                    <div className="flex items-center gap-2 mt-1">
                      <Input value={selectedAsset.share_url} readOnly className="text-sm" />
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => copyShareUrl(selectedAsset)}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}

                <div className="flex justify-between items-center pt-4 border-t text-sm text-muted-foreground">
                  <span>Uploaded by {selectedAsset.uploaded_by_name}</span>
                  <span>{formatDistanceToNow(new Date(selectedAsset.created_at), { addSuffix: true })}</span>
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
                Delete Asset
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4">
              <p>
                Are you sure you want to delete <strong>{selectedAsset?.name}</strong>?
              </p>
              
              <p className="text-sm text-muted-foreground">
                This action cannot be undone. The asset file and all associated data will be permanently removed.
              </p>
            </div>

            <div className="flex justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  setIsDeleteConfirmOpen(false);
                  setSelectedAsset(null);
                }}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleDeleteAsset}
              >
                Delete Asset
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </motion.div>
    </TooltipProvider>
  );
}
