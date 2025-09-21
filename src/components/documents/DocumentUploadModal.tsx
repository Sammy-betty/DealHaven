// Document Upload Modal Component
import React, { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Document } from '@/hooks/useDocuments';
import { 
  Upload, 
  FileText, 
  X,
  Loader2,
  CheckCircle,
  AlertCircle,
  File,
  Image
} from 'lucide-react';

// Form validation schema
const documentUploadSchema = z.object({
  name: z.string().min(1, 'Document name is required'),
  description: z.string().optional(),
  type: z.enum(['contract', 'listing', 'disclosure', 'inspection', 'financial', 'legal', 'marketing', 'other'], {
    required_error: 'Please select a document type',
  }),
  related_module: z.enum(['deal', 'client', 'lead', 'finance', 'property']).optional(),
  related_id: z.string().optional(),
  tags: z.string().optional(),
});

type DocumentUploadFormData = z.infer<typeof documentUploadSchema>;

interface DocumentUploadModalProps {
  onUpload: (documentData: Omit<Document, 'id' | 'created_at' | 'updated_at'>) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
}

const DOCUMENT_TYPES = [
  { value: 'contract', label: 'Contract', description: 'Purchase agreements, sales contracts' },
  { value: 'listing', label: 'Listing', description: 'Listing agreements, property documents' },
  { value: 'disclosure', label: 'Disclosure', description: 'Property disclosures, statements' },
  { value: 'inspection', label: 'Inspection', description: 'Inspection reports, assessments' },
  { value: 'financial', label: 'Financial', description: 'Financial documents, statements' },
  { value: 'legal', label: 'Legal', description: 'Legal documents, agreements' },
  { value: 'marketing', label: 'Marketing', description: 'Marketing materials, brochures' },
  { value: 'other', label: 'Other', description: 'Other document types' },
];

const RELATED_MODULES = [
  { value: 'deal', label: 'Deal', description: 'Associate with a specific deal' },
  { value: 'client', label: 'Client', description: 'Associate with a client' },
  { value: 'lead', label: 'Lead', description: 'Associate with a lead' },
  { value: 'finance', label: 'Finance', description: 'Associate with financial record' },
  { value: 'property', label: 'Property', description: 'Associate with a property' },
];

export function DocumentUploadModal({ onUpload, open, onOpenChange, trigger }: DocumentUploadModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<DocumentUploadFormData>({
    resolver: zodResolver(documentUploadSchema),
    defaultValues: {
      name: '',
      description: '',
      type: 'other',
      tags: '',
    },
  });

  const watchedType = watch('type');
  const watchedRelatedModule = watch('related_module');

  // Handle external open state
  React.useEffect(() => {
    if (open !== undefined) {
      setIsOpen(open);
    }
  }, [open]);

  const handleOpenChange = (newOpen: boolean) => {
    setIsOpen(newOpen);
    onOpenChange?.(newOpen);
    if (!newOpen) {
      reset();
      setUploadedFiles([]);
    }
  };

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const files = Array.from(e.dataTransfer.files);
      setUploadedFiles(prev => [...prev, ...files]);
      
      // Auto-populate name if empty
      if (files.length > 0 && !watch('name')) {
        const fileName = files[0].name.replace(/\.[^/.]+$/, "");
        setValue('name', fileName);
      }
    }
  }, [setValue, watch]);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const files = Array.from(e.target.files);
      setUploadedFiles(prev => [...prev, ...files]);
      
      // Auto-populate name if empty
      if (files.length > 0 && !watch('name')) {
        const fileName = files[0].name.replace(/\.[^/.]+$/, "");
        setValue('name', fileName);
      }
    }
  };

  const removeFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const getFileIcon = (file: File) => {
    const extension = file.name.split('.').pop()?.toLowerCase();
    if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(extension || '')) {
      return <Image className="h-5 w-5" />;
    }
    return <File className="h-5 w-5" />;
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const onSubmit = async (data: DocumentUploadFormData) => {
    if (uploadedFiles.length === 0) {
      toast({
        title: "No File Selected",
        description: "Please select a file to upload.",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsUploading(true);

      // Simulate upload delay
      await new Promise(resolve => setTimeout(resolve, 1500));

      const file = uploadedFiles[0];
      const tags = data.tags ? data.tags.split(',').map(tag => tag.trim()) : [];

      const documentData = {
        name: data.name,
        description: data.description,
        type: data.type,
        status: "draft" as const,
        file_size: file.size,
        file_extension: file.name.split('.').pop()?.toLowerCase() || 'unknown',
        version: 1,
        uploaded_by: "Current User", // This should come from auth context
        uploaded_by_id: "current-user-id",
        related_module: data.related_module || null,
        related_id: data.related_id,
        tags,
      };

      onUpload(documentData);

      toast({
        title: "Document Uploaded",
        description: `${data.name} has been uploaded successfully.`,
      });

      handleOpenChange(false);
    } catch (error) {
      toast({
        title: "Upload Failed",
        description: "Something went wrong. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  };

  const modalContent = (
    <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <Upload className="h-5 w-5" />
          Upload Document
        </DialogTitle>
      </DialogHeader>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* File Upload Area */}
        <div className="space-y-4">
          <Label>File Upload</Label>
          <div
            className={`relative border-2 border-dashed rounded-lg p-6 transition-colors ${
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
              type="file"
              id="file-upload"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              onChange={handleFileInput}
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif"
              multiple
            />
            
            <div className="text-center">
              <Upload className="mx-auto h-12 w-12 text-gray-400" />
              <div className="mt-4">
                <Label htmlFor="file-upload" className="cursor-pointer">
                  <span className="mt-2 block text-sm font-medium text-gray-900">
                    Drop files here, or click to browse
                  </span>
                </Label>
                <p className="mt-2 block text-xs text-gray-500">
                  Supports: PDF, DOC, DOCX, JPG, PNG (Max 10MB)
                </p>
              </div>
            </div>
          </div>

          {/* Uploaded Files List */}
          {uploadedFiles.length > 0 && (
            <div className="space-y-2">
              <Label>Uploaded Files</Label>
              {uploadedFiles.map((file, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    {getFileIcon(file)}
                    <div>
                      <div className="text-sm font-medium">{file.name}</div>
                      <div className="text-xs text-gray-500">{formatFileSize(file.size)}</div>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeFile(index)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Document Information */}
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground">Document Information</h3>
          
          <div className="space-y-2">
            <Label htmlFor="name">Document Name *</Label>
            <Input
              id="name"
              {...register('name')}
              placeholder="Enter document name"
              className={errors.name ? 'border-red-500' : ''}
            />
            {errors.name && (
              <p className="text-sm text-red-500">{errors.name.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              {...register('description')}
              placeholder="Brief description of the document"
              rows={3}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Document Type *</Label>
              <Select
                value={watchedType}
                onValueChange={(value) => setValue('type', value as any)}
              >
                <SelectTrigger className={errors.type ? 'border-red-500' : ''}>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {DOCUMENT_TYPES.map(type => (
                    <SelectItem key={type.value} value={type.value}>
                      <div>
                        <div className="font-medium">{type.label}</div>
                        <div className="text-xs text-muted-foreground">{type.description}</div>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.type && (
                <p className="text-sm text-red-500">{errors.type.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label>Related Module</Label>
              <Select
                value={watchedRelatedModule || 'none'}
                onValueChange={(value) => setValue('related_module', value === 'none' ? undefined : value as any)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select module" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No association</SelectItem>
                  {RELATED_MODULES.map(module => (
                    <SelectItem key={module.value} value={module.value}>
                      <div>
                        <div className="font-medium">{module.label}</div>
                        <div className="text-xs text-muted-foreground">{module.description}</div>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {watchedRelatedModule && (
            <div className="space-y-2">
              <Label htmlFor="related_id">Related {watchedRelatedModule} ID</Label>
              <Input
                id="related_id"
                {...register('related_id')}
                placeholder={`Enter ${watchedRelatedModule} ID`}
              />
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="tags">Tags</Label>
            <Input
              id="tags"
              {...register('tags')}
              placeholder="Enter tags separated by commas"
            />
            <p className="text-xs text-muted-foreground">
              Use tags to organize and find documents easily
            </p>
          </div>
        </div>

        {/* Upload Preview */}
        {uploadedFiles.length > 0 && (
          <div className="p-4 bg-blue-50 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle className="h-4 w-4 text-blue-600" />
              <span className="font-medium text-blue-900">Ready to Upload</span>
            </div>
            <p className="text-sm text-blue-700">
              {uploadedFiles.length} file{uploadedFiles.length !== 1 ? 's' : ''} selected. 
              Click "Upload Document" to complete the upload.
            </p>
          </div>
        )}

        {/* Form Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t">
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={isUploading}
          >
            Cancel
          </Button>
          <motion.div
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <Button
              type="submit"
              disabled={isUploading || uploadedFiles.length === 0}
              className="min-w-[140px]"
            >
              {isUploading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4 mr-2" />
                  Upload Document
                </>
              )}
            </Button>
          </motion.div>
        </div>
      </form>
    </DialogContent>
  );

  if (trigger) {
    return (
      <Dialog open={isOpen} onOpenChange={handleOpenChange}>
        <DialogTrigger asChild>
          {trigger}
        </DialogTrigger>
        {modalContent}
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      {modalContent}
    </Dialog>
  );
}

// Default trigger component
export function UploadDocumentButton({ onUpload }: { onUpload: (documentData: Omit<Document, 'id' | 'created_at' | 'updated_at'>) => void }) {
  return (
    <DocumentUploadModal
      onUpload={onUpload}
      trigger={
        <motion.div
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          <Button variant="outline" className="transition-all duration-200">
            <Upload className="h-4 w-4 mr-2" />
            Upload Document
          </Button>
        </motion.div>
      }
    />
  );
}
