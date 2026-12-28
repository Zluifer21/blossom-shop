import { Box, Typography } from '@mui/material'
import { ProductArt } from '../../components/ProductArt'
import { INK } from '../../theme'

export function Hero() {
  return (
    <Box sx={{ bgcolor: INK, color: '#fff', borderRadius: 2, px: { xs: 3, md: 6 }, py: { xs: 3, md: 4 }, mb: 4, display: 'grid',
      gridTemplateColumns: { md: '1.1fr 1fr' }, gap: { xs: 3, md: 5 }, alignItems: 'center' }}>
      <Box>
        <Typography variant="h2" component="h1" sx={{ fontSize: { xs: '2.25rem', md: '3.5rem' } }}>
          Everything for a better desk
        </Typography>
        <Typography sx={{ mt: 2, opacity: 0.8, maxWidth: '42ch', fontSize: '1.1rem' }}>
          Gear, books and software for people who build things.
        </Typography>
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1.5 }}>
        <ProductArt name="27&quot; Monitor" category="Electronics" sx={{ gridColumn: 'span 2', gridRow: 'span 2', aspectRatio: 'auto' }} />
        <ProductArt name="Desk Lamp" category="Home" />
        <ProductArt name="Ceramic Coffee Mug" category="Software" />
        <ProductArt name="Mechanical Keyboard" category="Books" sx={{ display: { xs: 'none', sm: 'grid' } }} />
        <ProductArt name="Wireless Headphones" category="Home" sx={{ display: { xs: 'none', sm: 'grid' } }} />
        <ProductArt name="Clean Code" category="Electronics" sx={{ display: { xs: 'none', sm: 'grid' } }} />
      </Box>
    </Box>
  )
}
