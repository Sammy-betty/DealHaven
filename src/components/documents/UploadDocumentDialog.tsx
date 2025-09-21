import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Upload, FileText, X, CheckCircle } from "lucide-react";
import { Document } from "@/hooks/useDocuments";

interface UploadDocumentDialogProps {
  onUploadDocument: (documentData: Omit<Document, "id" | "created_at" | "updated_at">) => Promise<void>;
}

interface FileWithPreview {
  file: File;
  preview: string;
  progress: number;
  status: "pending" | "uploading" | "completed" | "error";
}

export function UploadDocumentDialog({ onUploadDocument }: UploadDocumentDialogProps) {
  const [open, setOpen] = useState(false);
  const [files, setFiles] = useState<FileWithPreview[]>([]);
  const [type, setType] = useState<Document["type"]>("contract");
  const [clientId, setClientId] = useState("");
  const [propertyId, setPropertyId] = useState("");
  const [dealId, setDealId] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (selectedFiles: FileList | null) => {
    if (!selectedFiles) return;

    const newFiles: FileWithPreview[] = Array.from(selectedFiles).map(file => ({
      file,
      preview: file.name,
      progress: 0,
      status: "pending"
    }));

    setFiles(prev => [...prev, ...newFiles]);
  };

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const simulateUpload = (fileIndex: number): Promise<void> => {
    return new Promise((resolve) => {
      setFiles(prev => prev.map((f, i) => 
        i === fileIndex ? { ...f, status: "uploading" } : f
      ));

      let progress = 0;
      const interval = setInterval(() => {
        progress += Math.random() * 20;
        if (progress >= 100) {
          progress = 100;
          clearInterval(interval);
          setFiles(prev => prev.map((f, i) => 
            i === fileIndex ? { ...f, progress: 100, status: "completed" } : f
          ));
          resolve();
        } else {
          setFiles(prev => prev.map((f, i) => 
            i === fileIndex ? { ...f, progress } : f
          ));
        }
      }, 200);
    });
  };

  const handleUpload = async () => {
    if (files.length === 0) return;

    setUploading(true);
    try {
      for (let i = 0; i < files.length; i++) {
        const fileData = files[i];
        await simulateUpload(i);

        // Create document record
        await onUploadDocument({
          name: fileData.file.name.replace(/\.[^/.]+$/, ""), // Remove file extension
          type,
          file_path: `/documents/${fileData.file.name}`,
          file_size: fileData.file.size,
          file_extension: fileData.file.name.split('.').pop() || 'pdf',
          status: "draft",
          uploaded_by: "Current User",
          client_id: clientId || undefined,
          property_id: propertyId || undefined,
          deal_id: dealId || undefined,
          tags: [type],
          description: `Uploaded file: ${fileData.file.name}`,
          version: 1,
        });
      }

      // Reset form after successful upload
      setTimeout(() => {
        setFiles([]);
        setClientId("");
        setPropertyId("");
        setDealId("");
        setOpen(false);
      }, 1000);
    } catch (error) {
      console.error("Upload failed:", error);
    } finally {
      setUploading(false);
    }
  };

  const getFileIcon = (fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase();
    return <FileText className="h-4 w-4" />;
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Upload className="h-4 w-4 mr-2" />
          Upload
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Upload Documents
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* File Upload Area */}
          <div className="space-y-4">
            <div
              className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-8 text-center hover:border-muted-foreground/50 transition-colors cursor-pointer"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-lg font-medium">Click to upload files</p>
              <p className="text-sm text-muted-foreground">
                or drag and drop files here
              </p>
              <p className="text-xs text-muted-foreground mt-2">
                Supports: PDF, DOC, DOCX, JPG, PNG (Max 10MB each)
              </p>
            </div>
            
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              onChange={(e) => handleFileSelect(e.target.files)}
            />
          </div>

          {/* Selected Files */}
          {files.length > 0 && (
            <div className="space-y-2">
              <Label>Selected Files ({files.length})</Label>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {files.map((fileData, index) => (
                  <div key={index} className="flex items-center gap-3 p-3 border rounded-lg">
                    {getFileIcon(fileData.file.name)}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium truncate">{fileData.file.name}</p>
                        {fileData.status === "completed" && (
                          <CheckCircle className="h-4 w-4 text-green-500" />
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {formatFileSize(fileData.file.size)}
                      </p>
                      {fileData.status === "uploading" && (
                        <Progress value={fileData.progress} className="h-1 mt-1" />
                      )}
                    </div>
                    {fileData.status === "pending" && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeFile(index)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Document Settings */}
          {files.length > 0 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Document Type</Label>
                <Select value={type} onValueChange={(value) => setType(value as Document["type"])}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="contract">Contract</SelectItem>
                    <SelectItem value="listing">Listing</SelectItem>
                    <SelectItem value="disclosure">Disclosure</SelectItem>
                    <SelectItem value="inspection">Inspection</SelectItem>
                    <SelectItem value="financial">Financial</SelectItem>
                    <SelectItem value="legal">Legal</SelectItem>
                    <SelectItem value="marketing">Marketing</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="client_id">Client ID</Label>
                  <Input
                    id="client_id"
                    value={clientId}
                    onChange={(e) => setClientId(e.target.value)}
                    placeholder="Optional"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="property_id">Property ID</Label>
                  <Input
                    id="property_id"
                    value={propertyId}
                    onChange={(e) => setPropertyId(e.target.value)}
                    placeholder="Optional"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="deal_id">Deal ID</Label>
                  <Input
                    id="deal_id"
                    value={dealId}
                    onChange={(e) => setDealId(e.target.value)}
                    placeholder="Optional"
                  />
                </div>
              </div>
            </div>
          )}
          
          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleUpload}
              disabled={files.length === 0 || uploading}
            >
              {uploading ? "Uploading..." : `Upload ${files.length} File${files.length !== 1 ? 's' : ''}`}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
