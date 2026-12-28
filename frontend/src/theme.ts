import { createTheme } from '@mui/material'

const INK = '#16181d'
const GREEN = '#1c6b45'
const LINE = '#dfe1e6'
const font = "'Figtree Variable', system-ui, sans-serif"

export const theme = createTheme({
  palette: {
    primary: { main: GREEN, dark: '#134d31' },
    secondary: { main: '#c8102e', contrastText: '#ffffff' },
    text: { primary: INK, secondary: '#5a5f6b' },
    background: { default: '#f3f4f6', paper: '#ffffff' },
    divider: LINE,
  },
  shape: { borderRadius: 6 },
  typography: {
    fontFamily: font,
    h4: { fontWeight: 700 },
    h5: { fontWeight: 700 },
    h6: { fontWeight: 700 },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        // Printing a receipt leaves only that block on the page.
        '@media print': {
          'body:has(.printing) *': { visibility: 'hidden' },
          '.printing, .printing *': { visibility: 'visible !important' },
          '.printing': { position: 'absolute', inset: 0, height: 'max-content' },
          '.printing .no-print': { display: 'none' },
        },
        '@media (prefers-reduced-motion: reduce)': {
          '*, *::before, *::after': { transition: 'none !important', animationDuration: '0.01ms !important' },
        },
      },
    },
    MuiButton: { defaultProps: { disableElevation: true }, styleOverrides: { root: { minHeight: 40 }, sizeLarge: { minHeight: 48 } } },
    MuiPaper: { defaultProps: { elevation: 0 }, styleOverrides: { root: { border: `1px solid ${LINE}` } } },
    MuiAppBar: { styleOverrides: { root: { border: 0, borderBottom: `1px solid ${LINE}` } } },
    // The default row line is too faint to tell one product from the next.
    MuiTableCell: { styleOverrides: { root: { borderBottom: '1px solid #cfd2da', paddingTop: 12, paddingBottom: 12 }, head: { fontWeight: 700 } } },
    MuiMenu: { defaultProps: { elevation: 4 } },
    MuiOutlinedInput: { styleOverrides: { root: { backgroundColor: '#ffffff' } } },
  },
})
