import { CssBaseline, ThemeProvider, createTheme } from '@mui/material'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { AuthProvider } from './providers/AuthProvider'
import { CartProvider } from './providers/CartProvider'
import { reloadOnStaleChunk } from './lib/reloadOnStaleChunk'

reloadOnStaleChunk()

const theme = createTheme({
  palette: { primary: { main: '#1f4f8b' }, secondary: { main: '#e07a2f' } },
  shape: { borderRadius: 10 },
})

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
