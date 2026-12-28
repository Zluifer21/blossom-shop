import ReceiptLongIcon from '@mui/icons-material/ReceiptLong'
import ShoppingBagIcon from '@mui/icons-material/ShoppingBagOutlined'
import { AppBar, Badge, Box, Button, Container, IconButton, Stack, Toolbar, Typography } from '@mui/material'
import { Link as RouterLink, Outlet, useNavigate } from 'react-router'
import { useAuth } from '../providers/AuthProvider'
import { useCart } from '../providers/CartProvider'
import { ServerWakingNotice } from './ServerWakingNotice'

export function AppLayout() {
  const { user, isAuthenticated, signOut } = useAuth()
  const { count, clear } = useCart()
  const navigate = useNavigate()

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <AppBar position="sticky" color="inherit" elevation={0} sx={{ bgcolor: 'background.paper' }}>
        <Container maxWidth="lg">
          <Toolbar disableGutters sx={{ gap: { xs: 0.5, sm: 1.5 } }}>
            <Stack direction="row" spacing={1} component={RouterLink} to="/"
              sx={{ alignItems: 'center', color: 'inherit', textDecoration: 'none', mr: 'auto' }}>
              <Typography component="span" sx={{ fontSize: '1.5rem', fontWeight: 800, letterSpacing: '-0.03em' }}>Shop</Typography>
            </Stack>
            {user?.role === 'ADMIN' && (
              <Button color="inherit" component={RouterLink} to="/admin/products">Admin</Button>
            )}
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
