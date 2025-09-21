import { useState, useRef } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useSettings, CompanyBranding } from "@/hooks/useSettings";
import { useToast } from "@/hooks/use-toast";
import {
  Palette,
  Upload,
  Eye,
  RefreshCw,
  Save,
  RotateCcw,
  Image,
  Type,
  Radius,
  Paintbrush,
  Monitor,
  Camera,
} from "lucide-react";

interface BrandingSettingsProps {
  className?: string;
}

export function BrandingSettings({ className }: BrandingSettingsProps) {
  const { branding, colorPresets, updateBranding, loading, hasUnsavedChanges } = useSettings();
  const [isUploading, setIsUploading] = useState(false);
  const [previewLogo, setPreviewLogo] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const [formData, setFormData] = useState<Partial<CompanyBranding>>({
    companyName: branding?.companyName || "",
    colorPalette: branding?.colorPalette || {
      preset: "blue-ocean",
      primary: "#2563eb",
      secondary: "#7c3aed",
      accent: "#059669",
      background: "#ffffff",
      text: "#1e293b",
    },
    typography: branding?.typography || {
      fontFamily: "Inter",
      fontSize: "medium",
    },
    borderRadius: branding?.borderRadius || "medium",
  });

  const handleInputChange = (field: keyof CompanyBranding, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleColorChange = (colorKey: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      colorPalette: {
        ...prev.colorPalette!,
        [colorKey]: value,
        preset: "custom",
      },
    }));
  };

  const applyColorPreset = (presetKey: keyof typeof colorPresets) => {
    const preset = colorPresets[presetKey];
    setFormData(prev => ({
      ...prev,
      colorPalette: {
        ...preset,
        preset: presetKey,
      },
    }));
  };

  const handleLogoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid File Type",
        description: "Please select an image file.",
        variant: "destructive",
      });
      return;
    }

    if (file.size > 2 * 1024 * 1024) { // 2MB limit
      toast({
        title: "File Too Large",
        description: "Please select an image smaller than 2MB.",
        variant: "destructive",
      });
      return;
    }

    setIsUploading(true);

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      setPreviewLogo(result);
      setIsUploading(false);
      
      setFormData(prev => ({ ...prev, companyLogo: result }));
      
      toast({
        title: "Logo Updated",
        description: "Company logo has been updated successfully.",
      });
    };
    
    reader.readAsDataURL(file);
  };

  const handleSaveBranding = async () => {
    try {
      await updateBranding(formData);
      
      toast({
        title: "Branding Updated",
        description: "Your branding settings have been saved successfully.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update branding. Please try again.",
        variant: "destructive",
      });
    }
  };

  const resetToDefaults = () => {
    const defaultBranding = {
      companyName: "DealHaven CRM",
      colorPalette: colorPresets["blue-ocean"],
      typography: {
        fontFamily: "Inter",
        fontSize: "medium" as const,
      },
      borderRadius: "medium" as const,
    };
    
    setFormData(defaultBranding);
    applyColorPreset("blue-ocean");
  };

  const fontFamilies = [
    { value: "Inter", label: "Inter (Recommended)" },
    { value: "system-ui", label: "System UI" },
    { value: "Roboto", label: "Roboto" },
    { value: "Open Sans", label: "Open Sans" },
    { value: "Lato", label: "Lato" },
    { value: "Montserrat", label: "Montserrat" },
    { value: "Poppins", label: "Poppins" },
    { value: "Source Sans Pro", label: "Source Sans Pro" },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className={className}
    >
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Settings Panel */}
        <div className="lg:col-span-2 space-y-6">
          {/* Company Identity */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Palette className="h-5 w-5" />
                Company Identity
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Company Name */}
              <div className="space-y-2">
                <Label htmlFor="companyName">Company Name</Label>
                <Input
                  id="companyName"
                  value={formData.companyName}
                  onChange={(e) => handleInputChange('companyName', e.target.value)}
                  placeholder="Enter your company name"
                />
              </div>

              {/* Logo Upload */}
              <div className="space-y-4">
                <Label>Company Logo</Label>
                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 border-2 border-dashed border-muted-foreground/25 rounded-lg flex items-center justify-center bg-muted/50">
                    {previewLogo || branding?.companyLogo ? (
                      <img
                        src={previewLogo || branding?.companyLogo}
                        alt="Company Logo"
                        className="w-full h-full object-contain rounded-lg"
                      />
                    ) : (
                      <Image className="h-8 w-8 text-muted-foreground" />
                    )}
                  </div>
                  
                  <div className="flex flex-col gap-2">
                    <Button
                      variant="outline"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploading}
                      className="flex items-center gap-2"
                    >
                      {isUploading ? (
                        <RefreshCw className="h-4 w-4 animate-spin" />
                      ) : (
                        <Upload className="h-4 w-4" />
                      )}
                      Upload Logo
                    </Button>
                    <p className="text-xs text-muted-foreground">
                      Recommended: 400x400px, PNG or SVG
                    </p>
                  </div>
                  
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Color Palette */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Paintbrush className="h-5 w-5" />
                Color Palette
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Color Presets */}
              <div className="space-y-3">
                <Label>Presets</Label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {Object.entries(colorPresets).map(([key, preset]) => (
                    <motion.button
                      key={key}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => applyColorPreset(key as keyof typeof colorPresets)}
                      className={`p-3 rounded-lg border-2 transition-all ${
                        formData.colorPalette?.preset === key
                          ? "border-primary bg-primary/5"
                          : "border-muted hover:border-primary/50"
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <div
                          className="w-4 h-4 rounded-full"
                          style={{ backgroundColor: preset.primary }}
                        />
                        <div
                          className="w-4 h-4 rounded-full"
                          style={{ backgroundColor: preset.secondary }}
                        />
                        <div
                          className="w-4 h-4 rounded-full"
                          style={{ backgroundColor: preset.accent }}
                        />
                      </div>
                      <div className="text-sm font-medium">{preset.name}</div>
                    </motion.button>
                  ))}
                </div>
              </div>

              {/* Custom Colors */}
              <div className="space-y-4">
                <Label>Custom Colors</Label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {[
                    { key: "primary", label: "Primary", description: "Main brand color" },
                    { key: "secondary", label: "Secondary", description: "Supporting color" },
                    { key: "accent", label: "Accent", description: "Highlight color" },
                    { key: "background", label: "Background", description: "Page background" },
                    { key: "text", label: "Text", description: "Main text color" },
                  ].map(({ key, label, description }) => (
                    <div key={key} className="space-y-2">
                      <Label className="text-sm">{label}</Label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={formData.colorPalette?.[key as keyof typeof formData.colorPalette] || "#000000"}
                          onChange={(e) => handleColorChange(key, e.target.value)}
                          className="w-10 h-8 border rounded cursor-pointer"
                        />
                        <Input
                          value={formData.colorPalette?.[key as keyof typeof formData.colorPalette] || ""}
                          onChange={(e) => handleColorChange(key, e.target.value)}
                          placeholder="#000000"
                          className="font-mono text-sm"
                        />
                      </div>
                      <p className="text-xs text-muted-foreground">{description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Typography */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Type className="h-5 w-5" />
                Typography
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="fontFamily">Font Family</Label>
                  <Select
                    value={formData.typography?.fontFamily}
                    onValueChange={(value) => 
                      setFormData(prev => ({
                        ...prev,
                        typography: { ...prev.typography!, fontFamily: value },
                      }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select font" />
                    </SelectTrigger>
                    <SelectContent>
                      {fontFamilies.map((font) => (
                        <SelectItem key={font.value} value={font.value}>
                          <span style={{ fontFamily: font.value }}>{font.label}</span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="fontSize">Font Size</Label>
                  <Select
                    value={formData.typography?.fontSize}
                    onValueChange={(value: "small" | "medium" | "large") => 
                      setFormData(prev => ({
                        ...prev,
                        typography: { ...prev.typography!, fontSize: value },
                      }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select size" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="small">Small</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="large">Large</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Border Radius */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Radius className="h-5 w-5" />
                Border Radius
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  {["small", "medium", "large"].map((size) => (
                    <motion.button
                      key={size}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => handleInputChange('borderRadius', size)}
                      className={`p-4 border-2 rounded-lg transition-all ${
                        formData.borderRadius === size
                          ? "border-primary bg-primary/5"
                          : "border-muted hover:border-primary/50"
                      } ${
                        size === "small" ? "rounded-sm" :
                        size === "medium" ? "rounded-lg" : "rounded-xl"
                      }`}
                    >
                      <div className="text-sm font-medium capitalize">{size}</div>
                      <div className="text-xs text-muted-foreground mt-1">
                        {size === "small" ? "2px" : size === "medium" ? "8px" : "12px"}
                      </div>
                    </motion.button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex items-center justify-between">
            <Button
              variant="outline"
              onClick={resetToDefaults}
              className="flex items-center gap-2"
            >
              <RotateCcw className="h-4 w-4" />
              Reset to Defaults
            </Button>
            
            <Button
              onClick={handleSaveBranding}
              disabled={!hasUnsavedChanges}
              className="flex items-center gap-2"
            >
              <Save className="h-4 w-4" />
              Save Changes
            </Button>
          </div>
        </div>

        {/* Live Preview Panel */}
        <div className="lg:col-span-1">
          <Card className="sticky top-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Monitor className="h-5 w-5" />
                Live Preview
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Preview Components */}
              <div
                className="p-4 rounded-lg border"
                style={{
                  backgroundColor: formData.colorPalette?.background,
                  color: formData.colorPalette?.text,
                  fontFamily: formData.typography?.fontFamily,
                  borderRadius: formData.borderRadius === "small" ? "4px" : 
                                formData.borderRadius === "medium" ? "8px" : "12px",
                }}
              >
                <div className="space-y-3">
                  {/* Logo Preview */}
                  {(previewLogo || branding?.companyLogo) && (
                    <div className="flex justify-center mb-4">
                      <img
                        src={previewLogo || branding?.companyLogo}
                        alt="Logo Preview"
                        className="h-8 object-contain"
                      />
                    </div>
                  )}

                  {/* Company Name */}
                  <h3 className="text-lg font-semibold text-center">
                    {formData.companyName || "Company Name"}
                  </h3>

                  {/* Sample Card */}
                  <div
                    className="p-3 rounded border"
                    style={{
                      borderColor: formData.colorPalette?.primary + "20",
                      borderRadius: formData.borderRadius === "small" ? "2px" : 
                                   formData.borderRadius === "medium" ? "6px" : "10px",
                    }}
                  >
                    <h4 className="font-medium mb-2">Sample Card</h4>
                    <p className="text-sm opacity-75 mb-3">
                      This is how your content will look with the selected branding.
                    </p>
                    
                    {/* Sample Buttons */}
                    <div className="flex gap-2">
                      <button
                        className="px-3 py-1 text-sm rounded text-white"
                        style={{
                          backgroundColor: formData.colorPalette?.primary,
                          borderRadius: formData.borderRadius === "small" ? "2px" : 
                                       formData.borderRadius === "medium" ? "4px" : "6px",
                        }}
                      >
                        Primary
                      </button>
                      <button
                        className="px-3 py-1 text-sm rounded text-white"
                        style={{
                          backgroundColor: formData.colorPalette?.secondary,
                          borderRadius: formData.borderRadius === "small" ? "2px" : 
                                       formData.borderRadius === "medium" ? "4px" : "6px",
                        }}
                      >
                        Secondary
                      </button>
                      <button
                        className="px-3 py-1 text-sm rounded text-white"
                        style={{
                          backgroundColor: formData.colorPalette?.accent,
                          borderRadius: formData.borderRadius === "small" ? "2px" : 
                                       formData.borderRadius === "medium" ? "4px" : "6px",
                        }}
                      >
                        Accent
                      </button>
                    </div>
                  </div>

                  {/* Sample Badge */}
                  <div className="flex justify-center">
                    <span
                      className="px-2 py-1 text-xs rounded-full"
                      style={{
                        backgroundColor: formData.colorPalette?.accent + "20",
                        color: formData.colorPalette?.accent,
                        borderRadius: formData.borderRadius === "small" ? "8px" : 
                                     formData.borderRadius === "medium" ? "12px" : "16px",
                      }}
                    >
                      Sample Badge
                    </span>
                  </div>
                </div>
              </div>

              {/* Preview Info */}
              <div className="text-xs text-muted-foreground space-y-1">
                <div>• Colors update instantly</div>
                <div>• Typography applies globally</div>
                <div>• Border radius affects all components</div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </motion.div>
  );
}
