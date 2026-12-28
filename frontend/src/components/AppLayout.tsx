import { AppBar, Badge, Box, Button, Container, IconButton, Toolbar, Typography } from '@mui/material'
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart'
import { Link as RouterLink, Outlet, useNavigate } from 'react-router'
import { useAuth } from '../providers/AuthProvider'
import { useCart } from '../providers/CartProvider'
import { ServerWakingNotice } from './ServerWakingNotice'

export function AppLayout() {
  const { user, isAuthenticated, signOut } = useAuth()
  const { count, clear } = useCart()
  const navigate = useNavigate()

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'grey.50' }}>
      <AppBar position="sticky" elevation={1}>
        <Toolbar sx={{ gap: 1 }}>
          <Typography variant="h6" component={RouterLink} to="/" sx={{ color: 'inherit', textDecoration: 'none', flexGrow: 1 }}>
            Shop
          </Typography>
          {isAuthenticated && (
            <Button color="inherit" component={RouterLink} to="/orders">My orders</Button>
          )}
          <IconButton color="inherit" component={RouterLink} to="/cart" aria-label={`Cart, ${count} items`}>
            <Badge badgeContent={count} color="secondary">
              <ShoppingCartIcon />
            </Badge>
          </IconButton>
          {isAuthenticated ? (
            <>
              <Typography variant="body2" sx={{ display: { xs: 'none', sm: 'block' } }}>{user?.fullName}</Typography>
              <Button color="inherit" onClick={() => { signOut(); clear(); navigate('/') }}>Log out</Button>
            </>
          ) : (
            <Button color="inherit" component={RouterLink} to="/login">Log in</Button>
          )}
        </Toolbar>
      </AppBar>
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <ServerWakingNotice />
        <Outlet />
      </Container>
    </Box>
  )
}
