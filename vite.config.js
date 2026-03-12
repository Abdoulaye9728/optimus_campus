import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  // 1. Définition des plugins (React + PWA)
  plugins: [
    react(),
    VitePWA({ 
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'mask-icon.svg'],
      manifest: {
        name: 'Optimus Campus — ERP Universitaire',
        short_name: 'Optimus',
        description: 'Système de gestion universitaire SaaS',
        theme_color: '#0a0f1e',
        background_color: '#0a0f1e',
        display: 'standalone', // Pour qu'il ressemble à une vraie appli sur mobile
        icons: [
          {
            src: '/icon-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: '/icon-512x512.png',
            sizes: '512x512',
            type: 'image/png'
          },
          {
            src: '/icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable' // Très important pour les icônes Android
          }
        ],
         // Ajout des screenshots pour supprimer les alertes "Richer UI"
        screenshots: [
          {
            src: 'screenshot-desktop.png', // Image de votre dashboard sur PC
            sizes: '1280x720',
            type: 'image/png',
            form_factor: 'wide'
          },
          {
            src: 'screenshot-mobile.jpeg', // Image de votre dashboard sur Mobile
            sizes: '390x844',
            type: 'image/png'
          }
        ]
      },
      devOptions: {
        enabled: true // Permet de tester la PWA même en mode développement (localhost)
      }
    })
  ],

  // 2. Serveur de développement
  server: {
    port: 3000,
    open: true,
    strictPort: false,
  },

  // 3. Configuration du Build de production
  build: {
    outDir: 'dist',
    sourcemap: false,
    minify: 'terser', // Utilise Terser pour une compression maximale
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          router: ['react-router-dom'],
          charts: ['recharts'],
          supabase: ['@supabase/supabase-js'] // Optimisation pour Supabase
        }
      }
    }
  },

  // 4. URL de base
  base: '/',

  // 5. Preview (pour tester le build localement)
  preview: {
    port: 4173,
    open: true,
  }
})