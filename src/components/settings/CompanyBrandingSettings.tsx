// Company branding settings component with live preview

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Palette, 
  Upload, 
  Eye, 
  Save, 
  RotateCcw,
  Loader2,
  Image as ImageIcon,
  Type,
  Smartphone,
  Monitor,
  Tablet,
} from 'lucide-react';
import { useCompanyBranding } from '@/hooks/useSettings';
import { useToast } from '@/hooks/use-toast';
import { FONT_FAMILIES, COLOR_PRESETS } from '@/lib/settings/settings-system';
import { cn } from '@/lib/utils';

export const CompanyBrandingSettings: React.FC = () => {
  const { branding, loading, saving, updateBranding, uploadLogo } = useCompanyBranding();
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    company_name: branding?.company_name || '',
    logo_url: branding?.logo_url || '',
    primary_color: branding?.primary_color || '#3b82f6',
    secondary_color: branding?.secondary_color || '#1e40af',
    accent_color: branding?.accent_color || '#06b6d4',
    background_color: branding?.background_color || '#ffffff',
    text_color: branding?.text_color || '#1f2937',
    font_family: branding?.font_family || 'Inter',
    font_size: branding?.font_size || 'medium',
    border_radius: branding?.border_radius || 'medium',
  });

  const [previewMode, setPreviewMode] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);

  // Update form data when branding loads
  useEffect(() => {
    if (branding) {
      setFormData({
        company_name: branding.company_name || '',
        logo_url: branding.logo_url || '',
        primary_color: branding.primary_color || '#3b82f6',
        secondary_color: branding.secondary_color || '#1e40af',
        accent_color: branding.accent_color || '#06b6d4',
        background_color: branding.background_color || '#ffffff',
        text_color: branding.text_color || '#1f2937',
        font_family: branding.font_family || 'Inter',
        font_size: branding.font_size || 'medium',
        border_radius: branding.border_radius || 'medium',
      });
    }
  }, [branding]);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleLogoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setLogoFile(file);
    const previewUrl = URL.createObjectURL(file);
    setLogoPreview(previewUrl);
  };

  const handleSaveBranding = async () => {
    try {
      // Upload logo first if there's a new one
      if (logoFile) {
        const uploadResult = await uploadLogo(logoFile);
        if (uploadResult.success && uploadResult.url) {
          formData.logo_url = uploadResult.url;
        }
      }

      const result = await updateBranding(formData);
      
      if (result.success) {
        toast({
          title: 'Success',
          description: 'Branding updated successfully',
        });
        setLogoFile(null);
        setLogoPreview(null);
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to update branding',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'An unexpected error occurred',
        variant: 'destructive',
      });
    }
  };

  const applyColorPreset = (preset: typeof COLOR_PRESETS[0]) => {
    setFormData(prev => ({
      ...prev,
      primary_color: preset.primary,
      secondary_color: preset.secondary,
      accent_color: preset.accent,
      background_color: preset.background,
      text_color: preset.text,
    }));
  };

  const resetToDefaults = () => {
    setFormData({
      company_name: 'DealHaven',
      logo_url: '',
      primary_color: '#3b82f6',
      secondary_color: '#1e40af',
      accent_color: '#06b6d4',
      background_color: '#ffffff',
      text_color: '#1f2937',
      font_family: 'Inter',
      font_size: 'medium',
      border_radius: 'medium',
    });
    setLogoFile(null);
    setLogoPreview(null);
  };

  const getPreviewStyles = () => ({
    '--primary': formData.primary_color,
    '--secondary': formData.secondary_color,
    '--accent': formData.accent_color,
    '--background': formData.background_color,
    '--foreground': formData.text_color,
    '--font-family': formData.font_family,
    '--font-size': formData.font_size === 'small' ? '14px' : formData.font_size === 'large' ? '18px' : '16px',
    '--border-radius': formData.border_radius === 'none' ? '0px' : formData.border_radius === 'small' ? '4px' : formData.border_radius === 'large' ? '12px' : '8px',
  } as React.CSSProperties);

  const getPreviewWidth = () => {
    switch (previewMode) {
      case 'mobile': return 'max-w-sm';
      case 'tablet': return 'max-w-2xl';
      default: return 'max-w-4xl';
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Branding Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Palette className="h-5 w-5" />
            Brand Identity
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Company Information */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="company-name">Company Name</Label>
              <Input
                id="company-name"
                value={formData.company_name}
                onChange={(e) => handleInputChange('company_name', e.target.value)}
                placeholder="Enter your company name"
              />
            </div>

            {/* Logo Upload */}
            <div className="space-y-2">
              <Label>Company Logo</Label>
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <div className="border-2 border-dashed rounded-lg p-4 text-center">
                    {logoPreview || formData.logo_url ? (
                      <div className="space-y-2">
                        <img
                          src={logoPreview || formData.logo_url}
                          alt="Logo preview"
                          className="h-16 mx-auto object-contain"
                        />
                        <p className="text-sm text-muted-foreground">
                          {logoFile ? 'New logo selected' : 'Current logo'}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <ImageIcon className="h-8 w-8 mx-auto text-muted-foreground" />
                        <p className="text-sm text-muted-foreground">
                          No logo uploaded
                        </p>
                      </div>
                    )}
                  </div>
                </div>
                <div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="hidden"
                    id="logo-upload"
                  />
                  <Button
                    variant="outline"
                    onClick={() => document.getElementById('logo-upload')?.click()}
                    className="gap-2"
                  >
                    <Upload className="h-4 w-4" />
                    Upload Logo
                  </Button>
                </div>
              </div>
            </div>
          </div>

          {/* Color Palette */}
          <div className="space-y-4">
            <Label>Color Palette</Label>
            
            {/* Color Presets */}
            <div className="space-y-2">
              <Label className="text-sm">Quick Presets</Label>
              <div className="flex flex-wrap gap-2">
                {COLOR_PRESETS.map((preset) => (
                  <Button
                    key={preset.name}
                    variant="outline"
                    size="sm"
                    onClick={() => applyColorPreset(preset)}
                    className="gap-2"
                  >
                    <div className="flex gap-1">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: preset.primary }} />
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: preset.secondary }} />
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: preset.accent }} />
                    </div>
                    {preset.name}
                  </Button>
                ))}
              </div>
            </div>

            {/* Individual Colors */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="primary-color">Primary Color</Label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    id="primary-color"
                    value={formData.primary_color}
                    onChange={(e) => handleInputChange('primary_color', e.target.value)}
                    className="w-12 h-10 rounded border cursor-pointer"
                  />
                  <Input
                    value={formData.primary_color}
                    onChange={(e) => handleInputChange('primary_color', e.target.value)}
                    placeholder="#3b82f6"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="secondary-color">Secondary Color</Label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    id="secondary-color"
                    value={formData.secondary_color}
                    onChange={(e) => handleInputChange('secondary_color', e.target.value)}
                    className="w-12 h-10 rounded border cursor-pointer"
                  />
                  <Input
                    value={formData.secondary_color}
                    onChange={(e) => handleInputChange('secondary_color', e.target.value)}
                    placeholder="#1e40af"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="accent-color">Accent Color</Label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    id="accent-color"
                    value={formData.accent_color}
                    onChange={(e) => handleInputChange('accent_color', e.target.value)}
                    className="w-12 h-10 rounded border cursor-pointer"
                  />
                  <Input
                    value={formData.accent_color}
                    onChange={(e) => handleInputChange('accent_color', e.target.value)}
                    placeholder="#06b6d4"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="background-color">Background Color</Label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    id="background-color"
                    value={formData.background_color}
                    onChange={(e) => handleInputChange('background_color', e.target.value)}
                    className="w-12 h-10 rounded border cursor-pointer"
                  />
                  <Input
                    value={formData.background_color}
                    onChange={(e) => handleInputChange('background_color', e.target.value)}
                    placeholder="#ffffff"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="text-color">Text Color</Label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    id="text-color"
                    value={formData.text_color}
                    onChange={(e) => handleInputChange('text_color', e.target.value)}
                    className="w-12 h-10 rounded border cursor-pointer"
                  />
                  <Input
                    value={formData.text_color}
                    onChange={(e) => handleInputChange('text_color', e.target.value)}
                    placeholder="#1f2937"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Typography */}
          <div className="space-y-4">
            <Label className="flex items-center gap-2">
              <Type className="h-4 w-4" />
              Typography
            </Label>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="font-family">Font Family</Label>
                <Select value={formData.font_family} onValueChange={(value) => handleInputChange('font_family', value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {FONT_FAMILIES.map((font) => (
                      <SelectItem key={font.value} value={font.value}>
                        <span style={{ fontFamily: font.value }}>{font.label}</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="font-size">Font Size</Label>
                <Select value={formData.font_size} onValueChange={(value) => handleInputChange('font_size', value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="small">Small</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="large">Large</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="border-radius">Border Radius</Label>
                <Select value={formData.border_radius} onValueChange={(value) => handleInputChange('border_radius', value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    <SelectItem value="small">Small</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="large">Large</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-between">
            <Button variant="outline" onClick={resetToDefaults} className="gap-2">
              <RotateCcw className="h-4 w-4" />
              Reset to Defaults
            </Button>
            
            <Button onClick={handleSaveBranding} disabled={saving} className="gap-2">
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Live Preview */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Eye className="h-5 w-5" />
              Live Preview
            </CardTitle>
            
            <div className="flex gap-2">
              <Button
                variant={previewMode === 'desktop' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setPreviewMode('desktop')}
              >
                <Monitor className="h-4 w-4" />
              </Button>
              <Button
                variant={previewMode === 'tablet' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setPreviewMode('tablet')}
              >
                <Tablet className="h-4 w-4" />
              </Button>
              <Button
                variant={previewMode === 'mobile' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setPreviewMode('mobile')}
              >
                <Smartphone className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex justify-center">
            <div 
              className={cn(
                'border rounded-lg overflow-hidden transition-all duration-300',
                getPreviewWidth()
              )}
              style={getPreviewStyles()}
            >
              {/* Preview Content */}
              <div 
                className="p-6 space-y-4"
                style={{ 
                  backgroundColor: formData.background_color, 
                  color: formData.text_color,
                  fontFamily: formData.font_family 
                }}
              >
                {/* Header */}
                <div className="flex items-center justify-between pb-4 border-b">
                  <div className="flex items-center gap-3">
                    {(logoPreview || formData.logo_url) && (
                      <img
                        src={logoPreview || formData.logo_url}
                        alt="Logo"
                        className="h-8 object-contain"
                      />
                    )}
                    <h1 className="text-xl font-bold">
                      {formData.company_name || 'Company Name'}
                    </h1>
                  </div>
                </div>

                {/* Sample Content */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div 
                    className="p-4 rounded-lg"
                    style={{ 
                      backgroundColor: formData.primary_color + '10',
                      borderRadius: `var(--border-radius)`
                    }}
                  >
                    <h3 className="font-semibold mb-2" style={{ color: formData.primary_color }}>
                      Primary Card
                    </h3>
                    <p className="text-sm">This is how your primary color will look in cards and components.</p>
                  </div>

                  <div 
                    className="p-4 rounded-lg"
                    style={{ 
                      backgroundColor: formData.secondary_color + '10',
                      borderRadius: `var(--border-radius)`
                    }}
                  >
                    <h3 className="font-semibold mb-2" style={{ color: formData.secondary_color }}>
                      Secondary Card
                    </h3>
                    <p className="text-sm">This is how your secondary color will appear.</p>
                  </div>
                </div>

                {/* Buttons Preview */}
                <div className="flex gap-2">
                  <button
                    className="px-4 py-2 rounded text-white font-medium"
                    style={{ 
                      backgroundColor: formData.primary_color,
                      borderRadius: `var(--border-radius)`
                    }}
                  >
                    Primary Button
                  </button>
                  <button
                    className="px-4 py-2 rounded border font-medium"
                    style={{ 
                      borderColor: formData.primary_color,
                      color: formData.primary_color,
                      borderRadius: `var(--border-radius)`
                    }}
                  >
                    Secondary Button
                  </button>
                  <button
                    className="px-4 py-2 rounded text-white font-medium"
                    style={{ 
                      backgroundColor: formData.accent_color,
                      borderRadius: `var(--border-radius)`
                    }}
                  >
                    Accent Button
                  </button>
                </div>

                {/* Sample Text */}
                <div>
                  <h2 className="text-lg font-semibold mb-2">Sample Typography</h2>
                  <p className="mb-2">
                    This is how your text will appear with the selected font family and size.
                  </p>
                  <p className="text-sm opacity-75">
                    Secondary text will have reduced opacity for hierarchy.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
