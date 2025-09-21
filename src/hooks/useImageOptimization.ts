import { useState, useCallback, useRef, useEffect } from 'react';

interface ImageOptimizationOptions {
  quality?: number;
  maxWidth?: number;
  maxHeight?: number;
  format?: 'webp' | 'jpeg' | 'png';
  lazyLoad?: boolean;
  placeholder?: string;
}

export const useImageOptimization = (options: ImageOptimizationOptions = {}) => {
  const {
    quality = 0.8,
    maxWidth = 1920,
    maxHeight = 1080,
    format = 'webp',
    lazyLoad = true,
    placeholder = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjI0IiBoZWlnaHQ9IjI0IiBmaWxsPSIjZjNmNGY2Ii8+CjxwYXRoIGQ9Ik0xMiA4VjE2TTE2IDEySDgiIHN0cm9rZT0iIzlmYTJhOCIgc3Ryb2tlLXdpZHRoPSIyIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz4KPC9zdmc+'
  } = options;

  const [loadedImages, setLoadedImages] = useState<Set<string>>(new Set());
  const [failedImages, setFailedImages] = useState<Set<string>>(new Set());
  const observerRef = useRef<IntersectionObserver | null>(null);

  // Initialize Intersection Observer for lazy loading
  useEffect(() => {
    if (lazyLoad && 'IntersectionObserver' in window) {
      observerRef.current = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const img = entry.target as HTMLImageElement;
              const src = img.dataset.src;
              if (src && !loadedImages.has(src)) {
                loadImage(src, img);
                observerRef.current?.unobserve(img);
              }
            }
          });
        },
        {
          root: null,
          rootMargin: '50px',
          threshold: 0.1
        }
      );
    }

    return () => {
      observerRef.current?.disconnect();
    };
  }, [lazyLoad, loadedImages]);

  const loadImage = useCallback((src: string, imgElement?: HTMLImageElement) => {
    const img = new Image();
    
    img.onload = () => {
      setLoadedImages(prev => new Set([...prev, src]));
      if (imgElement) {
        imgElement.src = src;
        imgElement.classList.remove('loading');
        imgElement.classList.add('loaded');
      }
    };

    img.onerror = () => {
      setFailedImages(prev => new Set([...prev, src]));
      if (imgElement) {
        imgElement.src = placeholder;
        imgElement.classList.remove('loading');
        imgElement.classList.add('error');
      }
    };

    img.src = src;
  }, [placeholder]);

  const optimizeImageUrl = useCallback((src: string, width?: number, height?: number) => {
    if (!src) return placeholder;

    // If it's already a data URL or external URL, return as-is
    if (src.startsWith('data:') || src.startsWith('http')) {
      return src;
    }

    const params = new URLSearchParams();
    
    if (width || maxWidth) {
      params.set('w', String(width || maxWidth));
    }
    
    if (height || maxHeight) {
      params.set('h', String(height || maxHeight));
    }
    
    params.set('q', String(Math.floor(quality * 100)));
    params.set('f', format);

    return `/api/images/optimize?src=${encodeURIComponent(src)}&${params.toString()}`;
  }, [maxWidth, maxHeight, quality, format, placeholder]);

  const compressImage = useCallback(async (
    file: File, 
    options?: { maxWidth?: number; maxHeight?: number; quality?: number }
  ): Promise<Blob> => {
    const { maxWidth: w = maxWidth, maxHeight: h = maxHeight, quality: q = quality } = options || {};

    return new Promise((resolve, reject) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();

      img.onload = () => {
        // Calculate new dimensions
        let { width, height } = img;
        
        if (width > w || height > h) {
          const ratio = Math.min(w / width, h / height);
          width *= ratio;
          height *= ratio;
        }

        canvas.width = width;
        canvas.height = height;

        // Draw and compress
        ctx?.drawImage(img, 0, 0, width, height);
        
        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve(blob);
            } else {
              reject(new Error('Canvas compression failed'));
            }
          },
          `image/${format}`,
          q
        );
      };

      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = URL.createObjectURL(file);
    });
  }, [maxWidth, maxHeight, quality, format]);

  const createImageProps = useCallback((
    src: string,
    alt: string = '',
    width?: number,
    height?: number
  ) => {
    const optimizedSrc = optimizeImageUrl(src, width, height);
    const isLoaded = loadedImages.has(optimizedSrc);
    const hasFailed = failedImages.has(optimizedSrc);

    if (lazyLoad && !isLoaded && !hasFailed) {
      return {
        src: placeholder,
        'data-src': optimizedSrc,
        alt,
        className: 'loading',
        ref: (el: HTMLImageElement | null) => {
          if (el && observerRef.current) {
            observerRef.current.observe(el);
          }
        },
        loading: 'lazy' as const,
        decoding: 'async' as const
      };
    }

    return {
      src: hasFailed ? placeholder : optimizedSrc,
      alt,
      className: isLoaded ? 'loaded' : hasFailed ? 'error' : '',
      loading: 'lazy' as const,
      decoding: 'async' as const
    };
  }, [optimizeImageUrl, loadedImages, failedImages, lazyLoad, placeholder]);

  const preloadImage = useCallback((src: string) => {
    const optimizedSrc = optimizeImageUrl(src);
    if (!loadedImages.has(optimizedSrc)) {
      loadImage(optimizedSrc);
    }
  }, [optimizeImageUrl, loadedImages, loadImage]);

  return {
    optimizeImageUrl,
    compressImage,
    createImageProps,
    preloadImage,
    isLoaded: (src: string) => loadedImages.has(optimizeImageUrl(src)),
    hasFailed: (src: string) => failedImages.has(optimizeImageUrl(src))
  };
};

// Hook for responsive images
export const useResponsiveImage = (
  src: string,
  breakpoints: { [key: string]: { width: number; height?: number } } = {
    sm: { width: 640 },
    md: { width: 768 },
    lg: { width: 1024 },
    xl: { width: 1280 }
  }
) => {
  const { optimizeImageUrl } = useImageOptimization();
  
  const srcSet = Object.entries(breakpoints)
    .map(([key, { width, height }]) => 
      `${optimizeImageUrl(src, width, height)} ${width}w`
    )
    .join(', ');

  const sizes = Object.entries(breakpoints)
    .map(([key, { width }]) => `(max-width: ${width}px) ${width}px`)
    .join(', ');

  return {
    src: optimizeImageUrl(src),
    srcSet,
    sizes
  };
};
