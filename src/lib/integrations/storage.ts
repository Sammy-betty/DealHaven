import { supabase } from '@/integrations/supabase/client';
import { integrationConfig } from './config';

export interface StorageFile {
  id: string;
  name: string;
  bucket: string;
  path: string;
  size: number;
  mime_type: string;
  url?: string;
  signed_url?: string;
  thumbnail_url?: string;
  metadata?: Record<string, any>;
  tenant_id: string;
  uploaded_by: string;
  created_at: string;
  updated_at: string;
}

export interface UploadOptions {
  bucket: string;
  path: string;
  file: File | Buffer;
  contentType?: string;
  metadata?: Record<string, any>;
  tenant_id: string;
  uploaded_by: string;
}

export interface SignedUrlOptions {
  expiresIn?: number; // seconds, default 3600 (1 hour)
  download?: boolean; // force download instead of display
  filename?: string; // custom filename for download
}

export interface ThumbnailOptions {
  width?: number;
  height?: number;
  quality?: number;
  format?: 'webp' | 'jpeg' | 'png';
}

class StorageService {
  // File Upload
  async uploadFile(options: UploadOptions): Promise<StorageFile> {
    try {
      const { bucket, path, file, contentType, metadata, tenant_id, uploaded_by } = options;

      // Generate unique file path
      const timestamp = Date.now();
      const randomId = Math.random().toString(36).substring(2);
      const extension = file instanceof File ? file.name.split('.').pop() : '';
      const fileName = file instanceof File ? file.name : `file_${timestamp}`;
      const uniquePath = `${tenant_id}/${path}/${timestamp}_${randomId}${extension ? `.${extension}` : ''}`;

      // Upload to Supabase Storage
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(uniquePath, file, {
          contentType: contentType || (file instanceof File ? file.type : 'application/octet-stream'),
          metadata: metadata || {},
          upsert: false,
        });

      if (uploadError) {
        throw new Error(`Upload failed: ${uploadError.message}`);
      }

      // Get file size
      const fileSize = file instanceof File ? file.size : Buffer.byteLength(file);

      // Store file metadata in database
      const { data: fileRecord, error: dbError } = await supabase
        .from('storage_files')
        .insert({
          name: fileName,
          bucket,
          path: uniquePath,
          size: fileSize,
          mime_type: contentType || (file instanceof File ? file.type : 'application/octet-stream'),
          metadata: metadata || {},
          tenant_id,
          uploaded_by,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (dbError) {
        // Clean up uploaded file if database insert fails
        await supabase.storage.from(bucket).remove([uniquePath]);
        throw new Error(`Database error: ${dbError.message}`);
      }

      // Generate thumbnail for images
      if (this.isImageFile(contentType || (file instanceof File ? file.type : ''))) {
        this.generateThumbnail(fileRecord.id, bucket, uniquePath).catch(error => {
          console.warn('Thumbnail generation failed:', error);
        });
      }

      return {
        ...fileRecord,
        url: this.getPublicUrl(bucket, uniquePath),
      };
    } catch (error) {
      console.error('Error uploading file:', error);
      throw new Error('Failed to upload file');
    }
  }

  // File Retrieval
  async getFile(fileId: string): Promise<StorageFile | null> {
    try {
      const { data: file, error } = await supabase
        .from('storage_files')
        .select('*')
        .eq('id', fileId)
        .single();

      if (error || !file) {
        return null;
      }

      return {
        ...file,
        url: this.getPublicUrl(file.bucket, file.path),
        signed_url: await this.getSignedUrl(file.bucket, file.path),
        thumbnail_url: file.thumbnail_path ? this.getPublicUrl(file.bucket, file.thumbnail_path) : undefined,
      };
    } catch (error) {
      console.error('Error getting file:', error);
      return null;
    }
  }

  async getFilesByPath(bucket: string, path: string, tenantId: string): Promise<StorageFile[]> {
    try {
      const { data: files, error } = await supabase
        .from('storage_files')
        .select('*')
        .eq('bucket', bucket)
        .eq('tenant_id', tenantId)
        .ilike('path', `${path}%`)
        .order('created_at', { ascending: false });

      if (error) throw error;

      return files.map(file => ({
        ...file,
        url: this.getPublicUrl(file.bucket, file.path),
        thumbnail_url: file.thumbnail_path ? this.getPublicUrl(file.bucket, file.thumbnail_path) : undefined,
      }));
    } catch (error) {
      console.error('Error getting files by path:', error);
      return [];
    }
  }

  // Signed URLs for private files
  async getSignedUrl(bucket: string, path: string, options: SignedUrlOptions = {}): Promise<string> {
    try {
      const { expiresIn = 3600, download = false, filename } = options;

      const { data, error } = await supabase.storage
        .from(bucket)
        .createSignedUrl(path, expiresIn, {
          download: download ? (filename || 'download') : undefined,
        });

      if (error) {
        throw new Error(`Failed to create signed URL: ${error.message}`);
      }

      return data.signedUrl;
    } catch (error) {
      console.error('Error creating signed URL:', error);
      throw new Error('Failed to create signed URL');
    }
  }

  getPublicUrl(bucket: string, path: string): string {
    const { data } = supabase.storage.from(bucket).getPublicUrl(path);
    return data.publicUrl;
  }

  // File Management
  async deleteFile(fileId: string): Promise<boolean> {
    try {
      // Get file info
      const { data: file, error } = await supabase
        .from('storage_files')
        .select('*')
        .eq('id', fileId)
        .single();

      if (error || !file) {
        throw new Error('File not found');
      }

      // Delete from storage
      const { error: storageError } = await supabase.storage
        .from(file.bucket)
        .remove([file.path]);

      if (storageError) {
        console.warn('Failed to delete from storage:', storageError);
      }

      // Delete thumbnail if exists
      if (file.thumbnail_path) {
        await supabase.storage
          .from(file.bucket)
          .remove([file.thumbnail_path]);
      }

      // Delete from database
      const { error: dbError } = await supabase
        .from('storage_files')
        .delete()
        .eq('id', fileId);

      if (dbError) {
        throw new Error(`Database error: ${dbError.message}`);
      }

      return true;
    } catch (error) {
      console.error('Error deleting file:', error);
      return false;
    }
  }

  async moveFile(fileId: string, newPath: string): Promise<StorageFile | null> {
    try {
      // Get file info
      const { data: file, error } = await supabase
        .from('storage_files')
        .select('*')
        .eq('id', fileId)
        .single();

      if (error || !file) {
        throw new Error('File not found');
      }

      const newFullPath = `${file.tenant_id}/${newPath}/${file.name}`;

      // Move in storage
      const { data: moveData, error: moveError } = await supabase.storage
        .from(file.bucket)
        .move(file.path, newFullPath);

      if (moveError) {
        throw new Error(`Move failed: ${moveError.message}`);
      }

      // Update database
      const { data: updatedFile, error: dbError } = await supabase
        .from('storage_files')
        .update({
          path: newFullPath,
          updated_at: new Date().toISOString(),
        })
        .eq('id', fileId)
        .select()
        .single();

      if (dbError) {
        throw new Error(`Database error: ${dbError.message}`);
      }

      return {
        ...updatedFile,
        url: this.getPublicUrl(updatedFile.bucket, updatedFile.path),
      };
    } catch (error) {
      console.error('Error moving file:', error);
      return null;
    }
  }

  // Thumbnail Generation (via Edge Function)
  private async generateThumbnail(
    fileId: string,
    bucket: string,
    path: string,
    options: ThumbnailOptions = {}
  ): Promise<string | null> {
    try {
      const { width = 300, height = 300, quality = 80, format = 'webp' } = options;

      // Call edge function to generate thumbnail
      const { data, error } = await supabase.functions.invoke('generate-thumbnail', {
        body: {
          bucket,
          path,
          width,
          height,
          quality,
          format,
        },
      });

      if (error) {
        throw new Error(`Thumbnail generation failed: ${error.message}`);
      }

      const thumbnailPath = data.thumbnailPath;

      // Update file record with thumbnail path
      await supabase
        .from('storage_files')
        .update({
          thumbnail_path: thumbnailPath,
          updated_at: new Date().toISOString(),
        })
        .eq('id', fileId);

      return thumbnailPath;
    } catch (error) {
      console.error('Error generating thumbnail:', error);
      return null;
    }
  }

  // File Type Utilities
  private isImageFile(mimeType: string): boolean {
    return mimeType.startsWith('image/') && !mimeType.includes('svg');
  }

  isVideoFile(mimeType: string): boolean {
    return mimeType.startsWith('video/');
  }

  isDocumentFile(mimeType: string): boolean {
    const documentTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'text/plain',
      'text/csv',
    ];
    return documentTypes.includes(mimeType);
  }

  // Batch Operations
  async uploadMultipleFiles(files: UploadOptions[]): Promise<StorageFile[]> {
    const results: StorageFile[] = [];
    const errors: string[] = [];

    for (const fileOptions of files) {
      try {
        const result = await this.uploadFile(fileOptions);
        results.push(result);
      } catch (error) {
        errors.push(`Failed to upload ${fileOptions.path}: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }

    if (errors.length > 0) {
      console.warn('Some files failed to upload:', errors);
    }

    return results;
  }

  async deleteMultipleFiles(fileIds: string[]): Promise<{ deleted: number; errors: string[] }> {
    let deleted = 0;
    const errors: string[] = [];

    for (const fileId of fileIds) {
      try {
        const success = await this.deleteFile(fileId);
        if (success) {
          deleted++;
        } else {
          errors.push(`Failed to delete file ${fileId}`);
        }
      } catch (error) {
        errors.push(`Error deleting file ${fileId}: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }

    return { deleted, errors };
  }

  // Storage Analytics
  async getStorageUsage(tenantId: string): Promise<{
    totalFiles: number;
    totalSize: number;
    byBucket: Record<string, { files: number; size: number }>;
    byType: Record<string, { files: number; size: number }>;
  }> {
    try {
      const { data: files, error } = await supabase
        .from('storage_files')
        .select('bucket, size, mime_type')
        .eq('tenant_id', tenantId);

      if (error) throw error;

      const totalFiles = files.length;
      const totalSize = files.reduce((sum, file) => sum + file.size, 0);

      const byBucket: Record<string, { files: number; size: number }> = {};
      const byType: Record<string, { files: number; size: number }> = {};

      for (const file of files) {
        // By bucket
        if (!byBucket[file.bucket]) {
          byBucket[file.bucket] = { files: 0, size: 0 };
        }
        byBucket[file.bucket].files++;
        byBucket[file.bucket].size += file.size;

        // By type
        const type = file.mime_type.split('/')[0]; // 'image', 'video', 'application', etc.
        if (!byType[type]) {
          byType[type] = { files: 0, size: 0 };
        }
        byType[type].files++;
        byType[type].size += file.size;
      }

      return {
        totalFiles,
        totalSize,
        byBucket,
        byType,
      };
    } catch (error) {
      console.error('Error getting storage usage:', error);
      return {
        totalFiles: 0,
        totalSize: 0,
        byBucket: {},
        byType: {},
      };
    }
  }

  // Specialized uploads for different content types
  async uploadPropertyImage(
    file: File,
    propertyId: string,
    tenantId: string,
    uploadedBy: string
  ): Promise<StorageFile> {
    return this.uploadFile({
      bucket: integrationConfig.storage.buckets.images,
      path: `properties/${propertyId}`,
      file,
      contentType: file.type,
      metadata: {
        property_id: propertyId,
        content_type: 'property_image',
      },
      tenant_id: tenantId,
      uploaded_by: uploadedBy,
    });
  }

  async uploadDocument(
    file: File,
    dealId: string,
    tenantId: string,
    uploadedBy: string
  ): Promise<StorageFile> {
    return this.uploadFile({
      bucket: integrationConfig.storage.buckets.documents,
      path: `deals/${dealId}`,
      file,
      contentType: file.type,
      metadata: {
        deal_id: dealId,
        content_type: 'deal_document',
      },
      tenant_id: tenantId,
      uploaded_by: uploadedBy,
    });
  }

  async uploadAvatar(
    file: File,
    userId: string,
    tenantId: string
  ): Promise<StorageFile> {
    return this.uploadFile({
      bucket: integrationConfig.storage.buckets.avatars,
      path: `users/${userId}`,
      file,
      contentType: file.type,
      metadata: {
        user_id: userId,
        content_type: 'avatar',
      },
      tenant_id: tenantId,
      uploaded_by: userId,
    });
  }

  // File processing utilities
  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  getFileIcon(mimeType: string): string {
    if (this.isImageFile(mimeType)) return '🖼️';
    if (this.isVideoFile(mimeType)) return '🎥';
    if (mimeType.includes('pdf')) return '📄';
    if (mimeType.includes('word')) return '📝';
    if (mimeType.includes('excel') || mimeType.includes('spreadsheet')) return '📊';
    if (mimeType.includes('zip') || mimeType.includes('archive')) return '🗜️';
    return '📁';
  }
}

export const storageService = new StorageService();
