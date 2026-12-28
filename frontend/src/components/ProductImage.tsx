import ImageIcon from '@mui/icons-material/ImageOutlined'
import { Box, type SxProps, type Theme } from '@mui/material'
import { useState } from 'react'
import { assetUrl } from '../lib/api'

// Until a product has its own photo, the demo catalog is matched to one by name.
// Photos from Unsplash (https://unsplash.com/license), loaded from their CDN.
const PHOTOS: Record<string, string> = {
  'Wireless Headphones': 'photo-1505740420928-5e560c06d30e',
  'Mechanical Keyboard': 'photo-1618384887929-16ec33fab9ef',
  'USB-C Hub': 'photo-1616578273577-5d54546f4dec',
  '27" Monitor': 'photo-1587831990711-23ca6441447b',
  'Clean Code': 'photo-1628258334105-2a0b3d6efee1',
  'Designing Data-Intensive Applications': 'photo-1672309558498-cfcc89afff25',
  'Clean Code (eBook)': 'photo-1592685855723-11ec58598a6d',
  'Ceramic Coffee Mug': 'photo-1495100497150-fe209c585f50',
  'Desk Lamp': 'photo-1570974802254-4b0ad1a755f5',
  'IDE Ultimate - 1 year': 'photo-1515879218367-8466d910aaa4',
  'Photo Editor Pro': 'photo-1620674156044-52b714665d46',
  'Password Manager Family': 'photo-1615985250204-b48c0936d4fc',
}

function photoUrl(name: string, width: number): string | null {
  const id = PHOTOS[name]
  return id ? `https://images.unsplash.com/${id}?w=${width}&h=${Math.round(width * 0.75)}&fit=crop&auto=format&q=75` : null
}

/** Decorative: the product name is always written next to it. */
interface Props {
  name: string
  /** The uploaded photo, which wins over the demo one. */
  src?: string | null
  width?: number
  sx?: SxProps<Theme>
  /** Use 'eager' when the image must be there right away, such as on something to be printed. */
  loading?: 'lazy' | 'eager'
}

export function ProductImage({ name, src, width = 600, sx, loading = 'lazy' }: Props) {
  const url = src ? assetUrl(src) : photoUrl(name, width)
  const [failed, setFailed] = useState<string | null>(null)

  return (
    <Box
      sx={[{ bgcolor: 'grey.100', aspectRatio: '4 / 3', display: 'grid', placeItems: 'center', overflow: 'hidden' },
        ...(Array.isArray(sx) ? sx : [sx])]}
    >
      {url && url !== failed
        ? <Box component="img" src={url} alt="" loading={loading} onError={() => setFailed(url)}
            sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        : <ImageIcon sx={{ color: 'grey.400' }} />}
    </Box>
  )
}
