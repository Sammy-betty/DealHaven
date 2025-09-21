import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src')
    }
  },
  define: {
    'process.env': {}
  },
  server: {
    host: "::",
    port: 8087,
    cors: true,
    open: true,
  },
  build: {
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks: {
          // Vendor chunks
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-ui': ['@radix-ui/react-dialog', '@radix-ui/react-dropdown-menu', '@radix-ui/react-select', '@radix-ui/react-tabs'],
          'vendor-utils': ['date-fns', 'zustand', 'framer-motion'],
          
          // Chart libraries
          'charts': ['recharts'],
          
          // PDF generation
          'pdf-tools': ['jspdf', 'html2canvas'],
          
          // Large pages as separate chunks
          'page-messages': ['./src/pages/app/Messages'],
          'page-reports': ['./src/pages/app/Reports'],
          'page-documents': ['./src/pages/app/Documents'],
          'page-properties': ['./src/pages/app/Properties'],
          'page-brand': ['./src/pages/app/BrandUX'],
          'page-settings': ['./src/pages/app/Settings'],
          'page-permissions': ['./src/pages/app/Permissions']
        }
      }
    }
  }
});