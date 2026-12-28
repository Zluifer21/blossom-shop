import '@fontsource-variable/bricolage-grotesque'
import '@fontsource-variable/figtree'
import { CssBaseline, ThemeProvider } from '@mui/material'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { AuthProvider } from './providers/AuthProvider'
import { CartProvider } from './providers/CartProvider'
import { theme } from './theme'
import { reloadOnStaleChunk } from './lib/reloadOnStaleChunk'

reloadOnStaleChunk()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AuthProvider>
        <CartProvider>
          <App />
        </CartProvider>
      </AuthProvider>
    </ThemeProvider>
  </StrictMode>,
)
