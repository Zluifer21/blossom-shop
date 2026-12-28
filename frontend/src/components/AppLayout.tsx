import ReceiptLongIcon from '@mui/icons-material/ReceiptLong'
import ShoppingBagIcon from '@mui/icons-material/ShoppingBagOutlined'
import { AppBar, Badge, Box, Button, Container, IconButton, Stack, Toolbar, Typography } from '@mui/material'
import { Link as RouterLink, Outlet, useNavigate } from 'react-router'
import { useAuth } from '../providers/AuthProvider'
import { useCart } from '../providers/CartProvider'
import { MARIGOLD } from '../theme'
import { ServerWakingNotice } from './ServerWakingNotice'

export function AppLayout() {
  const { user, isAuthenticated, signOut } = useAuth()
  const { count, clear } = useCart()
  const navigate = useNavigate()

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <AppBar position="sticky" color="inherit" elevation={0} sx={{ bgcolor: 'rgba(255,255,255,.92)', backdropFilter: 'blur(8px)' }}>
        <Container maxWidth="lg">
          <Toolbar disableGutters sx={{ gap: { xs: 0.5, sm: 1.5 } }}>
            <Stack direction="row" spacing={1} component={RouterLink} to="/"
              sx={{ alignItems: 'center', color: 'inherit', textDecoration: 'none', mr: 'auto' }}>
              <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
                <rect width="28" height="28" rx="8" fill="#2f45c5" />
                <circle cx="14" cy="14" r="6" fill={MARIGOLD} />
              </svg>
              <Typography variant="h6" component="span">Shop</Typography>
            </Stack>
            {isAuthenticated && (
              <>
                <Button color="inherit" component={RouterLink} to="/orders" sx={{ display: { xs: 'none', sm: 'inline-flex' } }}>My orders</Button>
                <IconButton color="inherit" component={RouterLink} to="/orders" aria-label="My orders" sx={{ display: { sm: 'none' } }}>
                  <ReceiptLongIcon />
                </IconButton>
              </>
            )}
            <IconButton color="inherit" component={RouterLink} to="/cart" aria-label={`Cart, ${count} items`}>
              <Badge badgeContent={count} color="secondary">
                <ShoppingBagIcon />
              </Badge>
            </IconButton>
            {isAuthenticated ? (
              <>
                <Typography variant="body2" color="text.secondary" sx={{ display: { xs: 'none', md: 'block' } }}>{user?.fullName}</Typography>
                <Button color="inherit" variant="outlined" onClick={() => { signOut(); clear(); navigate('/') }}>Log out</Button>
              </>
            ) : (
              <Button variant="contained" component={RouterLink} to="/login">Log in</Button>
            )}
          </Toolbar>
        </Container>
      </AppBar>
      <Container component="main" maxWidth="lg" sx={{ py: { xs: 2.5, md: 4 }, flexGrow: 1 }}>
        <ServerWakingNotice />
        <Outlet />
      </Container>
      <Box component="footer" sx={{ borderTop: 1, borderColor: 'divider', py: 3 }}>
        <Container maxWidth="lg">
          <Typography variant="body2" color="text.secondary">A demo store built with React and Spring Boot. No real purchases.</Typography>
        </Container>
      </Box>
    </Box>
  )
}
