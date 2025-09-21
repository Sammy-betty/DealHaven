// Lazy File Upload with dynamic imports
import React, { useState, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { Upload, File, X, Loader2 } from 'lucide-react';

interface LazyFileUploadProps {
  onFileUpload: (files: File[]) => Promise<any>;
  maxFiles?: number;
  maxSize?: number; // in MB
  acceptedTypes?: string[];
  disabled?: boolean;
  children?: React.ReactNode;
}

export function LazyFileUpload({
  onFileUpload,
  maxFiles = 5,
  maxSize = 10,
  acceptedTypes = ['image/*', 'application/pdf', '.doc,.docx'],
  disabled = false,
  children
}: LazyFileUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const validateFile = useCallback(async (file: File): Promise<boolean> => {
    // Size check
    if (file.size > maxSize * 1024 * 1024) {
      toast({
        title: "File too large",
        description: `${file.name} exceeds ${maxSize}MB limit`,
        variant: "destructive",
      });
      return false;
    }

    // Type check (basic)
    const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase();
    const isAccepted = acceptedTypes.some(type => {
      if (type.includes('*')) {
        return file.type.startsWith(type.split('/')[0]);
      }
      return type.includes(fileExtension) || file.type === type;
    });

    if (!isAccepted) {
      toast({
        title: "Invalid file type",
        description: `${file.name} is not an accepted file type`,
        variant: "destructive",
      });
      return false;
    }

    return true;
  }, [maxSize, acceptedTypes, toast]);

  const handleFileSelect = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    
    if (files.length === 0) return;

    if (files.length > maxFiles) {
      toast({
        title: "Too many files",
        description: `Please select no more than ${maxFiles} files`,
        variant: "destructive",
      });
      return;
    }

    // Validate files
    const validFiles: File[] = [];
    for (const file of files) {
      if (await validateFile(file)) {
        validFiles.push(file);
      }
    }

    if (validFiles.length === 0) return;

    setSelectedFiles(validFiles);
  }, [maxFiles, validateFile, toast]);

  const handleUpload = useCallback(async () => {
    if (selectedFiles.length === 0) return;

    try {
      setUploading(true);
      setUploadProgress(0);

      // Simulate upload progress
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 200);

      await onFileUpload(selectedFiles);
      
      clearInterval(progressInterval);
      setUploadProgress(100);
      
      setTimeout(() => {
        setSelectedFiles([]);
        setUploadProgress(0);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }, 1000);

      toast({
        title: "Upload complete",
        description: `${selectedFiles.length} file(s) uploaded successfully`,
      });

    } catch (error) {
      console.error('Upload error:', error);
      toast({
        title: "Upload failed",
        description: "Could not upload files. Please try again.",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  }, [selectedFiles, onFileUpload, toast]);

  const removeFile = useCallback((index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  }, []);

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="space-y-4">
      {/* File Input */}
      <div className="flex gap-2">
        <input
          ref={fileInputRef}
          type="file"
          multiple={maxFiles > 1}
          accept={acceptedTypes.join(',')}
          onChange={handleFileSelect}
          disabled={disabled || uploading}
          className="hidden"
        />
        <Button
          variant="outline"
          onClick={() => fileInputRef.current?.click()}
          disabled={disabled || uploading}
        >
          <Upload className="h-4 w-4 mr-2" />
          {children || 'Select Files'}
        </Button>
        
        {selectedFiles.length > 0 && (
          <Button
            onClick={handleUpload}
            disabled={uploading}
          >
            {uploading ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Upload className="h-4 w-4 mr-2" />
            )}
            {uploading ? 'Uploading...' : 'Upload'}
          </Button>
        )}
      </div>

      {/* Upload Progress */}
      {uploading && (
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span>Uploading {selectedFiles.length} file(s)...</span>
            <span>{uploadProgress}%</span>
          </div>
          <Progress value={uploadProgress} className="w-full" />
        </div>
      )}

      {/* Selected Files */}
      {selectedFiles.length > 0 && !uploading && (
        <div className="space-y-2">
          <p className="text-sm font-medium">Selected Files:</p>
          <div className="space-y-2">
            {selectedFiles.map((file, index) => (
              <div
                key={`${file.name}-${index}`}
                className="flex items-center justify-between p-2 border rounded-md"
              >
                <div className="flex items-center gap-2">
                  <File className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">{file.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatFileSize(file.size)}
                    </p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => removeFile(index)}
                  disabled={uploading}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* File Constraints */}
      <div className="text-xs text-muted-foreground">
        <p>Max {maxFiles} files, {maxSize}MB each</p>
        <p>Accepted: {acceptedTypes.join(', ')}</p>
      </div>
    </div>
  );
}

// Hook for programmatic file processing
export function useLazyFileProcessor() {
  const { toast } = useToast();

  const processFiles = useCallback(async (files: File[], options: {
    onProgress?: (progress: number) => void;
    validateFile?: (file: File) => boolean;
  } = {}) => {
    try {
      const { onProgress, validateFile } = options;
      const results: any[] = [];

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        
        if (validateFile && !validateFile(file)) {
          continue;
        }

        // Simulate processing with lazy loading
        onProgress?.(((i + 1) / files.length) * 100);
        
        // Process file (placeholder)
        results.push({
          name: file.name,
          size: file.size,
          type: file.type,
          processed: true
        });
      }

      return { success: true, results };
    } catch (error) {
      console.error('File processing error:', error);
      toast({
        title: "Processing Failed",
        description: "Could not process files.",
        variant: "destructive",
      });
      return { success: false, error };
    }
  }, [toast]);

  return { processFiles };
}
