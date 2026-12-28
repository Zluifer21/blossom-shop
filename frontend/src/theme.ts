import { createTheme } from '@mui/material'

export const INK = '#1b1f3b'
export const COBALT = '#2f45c5'
export const MARIGOLD = '#ffb627'
export const LINE = '#e6e7f0'

const display = "'Bricolage Grotesque Variable', 'Figtree Variable', sans-serif"
const body = "'Figtree Variable', system-ui, sans-serif"

export const theme = createTheme({
  palette: {
    primary: { main: COBALT, dark: '#22339a' },
    secondary: { main: MARIGOLD, contrastText: INK },
    text: { primary: INK, secondary: '#585d7a' },
    background: { default: '#fafafc', paper: '#ffffff' },
    divider: LINE,
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: body,
    h2: { fontFamily: display, fontWeight: 750, letterSpacing: '-0.02em', lineHeight: 1.05 },
    h4: { fontFamily: display, fontWeight: 700, letterSpacing: '-0.015em' },
    h5: { fontFamily: display, fontWeight: 700 },
    h6: { fontFamily: display, fontWeight: 650 },
    button: { textTransform: 'none', fontWeight: 650 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        '@media (prefers-reduced-motion: reduce)': {
          '*, *::before, *::after': { transition: 'none !important', animationDuration: '0.01ms !important' },
        },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { borderRadius: 999, minHeight: 40, paddingInline: 20 }, sizeLarge: { minHeight: 48 } },
    },
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: { root: { border: `1px solid ${LINE}` } },
    },
    MuiAppBar: { styleOverrides: { root: { border: 0, borderBottom: `1px solid ${LINE}` } } },
    MuiMenu: { defaultProps: { elevation: 4 } },
  },
})
