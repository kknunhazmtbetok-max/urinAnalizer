import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.tsx'
import { Toaster } from './components/ui/sonner.tsx'
import { ThemeProvider } from './theme/ThemeProvider.tsx'
import './index.css'

// Di dev, buang service worker/cache dari build produksi lama agar browser
// tidak menyajikan versi usang. PWA hanya didaftarkan pada build produksi.
if (import.meta.env.DEV && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.getRegistrations().then((registrasi) => {
    for (const reg of registrasi) void reg.unregister()
  })
  if ('caches' in window) {
    void caches.keys().then((kunci) => Promise.all(kunci.map((k) => caches.delete(k))))
  }
}

const container = document.getElementById('root')
if (!container) {
  throw new Error('Elemen #root tidak ditemukan di index.html')
}

createRoot(container).render(
  <StrictMode>
    <ThemeProvider>
      <BrowserRouter>
        <App />
      </BrowserRouter>
      <Toaster position="top-center" richColors closeButton />
    </ThemeProvider>
  </StrictMode>,
)
