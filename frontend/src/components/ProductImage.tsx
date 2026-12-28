import ImageIcon from '@mui/icons-material/ImageOutlined'
import { Box, type SxProps, type Theme } from '@mui/material'
import { useState } from 'react'
import { assetUrl } from '../lib/api'
import { sizedPhoto } from '../lib/photo'

/** Decorative: the product name is always written next to it. */
interface Props {
  name: string
  src?: string | null
  width?: number
  sx?: SxProps<Theme>
  /** Use 'eager' when the image must be there right away, such as on something to be printed. */
  loading?: 'lazy' | 'eager'
}

export function ProductImage({ src, width = 600, sx, loading = 'lazy' }: Props) {
  const url = src ? sizedPhoto(assetUrl(src), width) : null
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
