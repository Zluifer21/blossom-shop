import { Box, Button, Stack, Typography } from '@mui/material'
import { useEffect, useState } from 'react'
import { ProductImage } from '../../components/ProductImage'

const MAX_BYTES = 2 * 1024 * 1024
const TYPES = ['image/jpeg', 'image/png', 'image/webp']

/** A new file to upload, 'remove' to take the current photo away, or null to leave it as it is. */
export type PhotoChange = File | 'remove' | null

interface Props {
  name: string
  current?: string | null
  value: PhotoChange
  onChange: (value: PhotoChange) => void
}

export function PhotoField({ name, current, value, onChange }: Props) {
  const [problem, setProblem] = useState<string | null>(null)
  const [preview, setPreview] = useState<string | null>(null)

  // The preview address holds the file in memory until it is revoked.
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])

  const choose = (file: File | undefined) => {
    if (!file) return
    const error = !TYPES.includes(file.type) ? 'Choose a JPEG, PNG or WebP image'
      : file.size > MAX_BYTES ? 'Choose an image of 2 MB or less' : null
    setProblem(error)
    if (error) return
    setPreview(URL.createObjectURL(file))
    onChange(file)
  }

  const hasPhoto = value instanceof File || (value === null && !!current)

  return (
    <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
      {value instanceof File && preview
        ? <Box component="img" src={preview} alt="New photo" sx={{ width: 88, height: 88, objectFit: 'cover', borderRadius: 1.5 }} />
        : <ProductImage name={name} src={value === 'remove' ? null : current} width={200} sx={{ width: 88, aspectRatio: '1', borderRadius: 1.5 }} />}
      <Box>
        <Stack direction="row" spacing={1}>
          <Button component="label" variant="outlined" size="small">
            {hasPhoto ? 'Change photo' : 'Upload photo'}
            <input hidden type="file" aria-label="Photo" accept={TYPES.join(',')}
              onChange={(event) => { choose(event.target.files?.[0]); event.target.value = '' }} />
          </Button>
          {hasPhoto && (
            <Button size="small" color="inherit" onClick={() => { setProblem(null); onChange(current ? 'remove' : null) }}>
              Remove photo
            </Button>
          )}
        </Stack>
        <Typography variant="body2" color={problem ? 'error' : 'text.secondary'} sx={{ mt: 0.5 }}>
          {problem ?? 'JPEG, PNG or WebP, up to 2 MB.'}
        </Typography>
      </Box>
    </Stack>
  )
}
