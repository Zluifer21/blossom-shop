import { Box, type SxProps, type Theme } from '@mui/material'
import type { ReactNode } from 'react'
import { COBALT, INK, MARIGOLD } from '../theme'

// The catalog has no photos, so each product has its own drawing, on a tile colored by category.

const TILES: Record<string, string> = {
  Electronics: '#dde5ff', Books: '#ffebc4', Home: '#d8f1e2', Software: '#eee0fb',
}
/** Cart and order lines only carry the name, so the drawing's category is looked up from it. */
const CATEGORY_OF: Record<string, string> = {
  'Wireless Headphones': 'Electronics', 'Mechanical Keyboard': 'Electronics', 'USB-C Hub': 'Electronics',
  '27" Monitor': 'Electronics', 'Clean Code': 'Books', 'Designing Data-Intensive Applications': 'Books',
  'Clean Code (eBook)': 'Books', 'Ceramic Coffee Mug': 'Home', 'Desk Lamp': 'Home',
  'IDE Ultimate - 1 year': 'Software', 'Photo Editor Pro': 'Software', 'Password Manager Family': 'Software',
}
const CORAL = '#f26b5b'
const MINT = '#2fa57a'
const PAPER = '#ffffff'

const book = (cover: string, detail: ReactNode) => (
  <>
    <path d="M62 30h70a8 8 0 0 1 8 8v92H70a8 8 0 0 1-8-8z" fill={cover} />
    <path d="M70 130h70v10H70a5 5 0 0 1 0-10z" fill={PAPER} stroke={cover} strokeWidth="3" />
    <path d="M74 30v92" stroke={PAPER} strokeOpacity=".35" strokeWidth="3" />
    {detail}
  </>
)

const DRAWINGS: Record<string, ReactNode> = {
  'Wireless Headphones': (
    <>
      <path d="M55 95V80a45 45 0 0 1 90 0v15" fill="none" stroke={INK} strokeWidth="11" strokeLinecap="round" />
      <rect x="42" y="84" width="32" height="50" rx="15" fill={COBALT} />
      <rect x="126" y="84" width="32" height="50" rx="15" fill={COBALT} />
      <rect x="68" y="92" width="9" height="34" rx="4" fill={INK} />
      <rect x="123" y="92" width="9" height="34" rx="4" fill={INK} />
    </>
  ),
  'Mechanical Keyboard': (
    <>
      <rect x="22" y="52" width="156" height="66" rx="12" fill={INK} />
      {[62, 80].map((y) => [30, 48, 66, 84, 102, 120, 138, 156].map((x) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="14" height="14" rx="3" fill={x === 30 && y === 62 ? CORAL : PAPER} />
      )))}
      <rect x="30" y="98" width="32" height="13" rx="3" fill={PAPER} />
      <rect x="66" y="98" width="68" height="13" rx="3" fill={MARIGOLD} />
      <rect x="138" y="98" width="32" height="13" rx="3" fill={PAPER} />
    </>
  ),
  'USB-C Hub': (
    <>
      <path d="M58 78C30 78 22 60 34 40" fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" />
      <rect x="25" y="24" width="18" height="24" rx="6" transform="rotate(28 34 36)" fill={COBALT} />
      <rect x="54" y="66" width="122" height="40" rx="12" fill={INK} />
      {[68, 94, 120].map((x) => <rect key={x} x={x} y="80" width="18" height="10" rx="3" fill={PAPER} />)}
      <circle cx="156" cy="85" r="5" fill={MARIGOLD} />
    </>
  ),
  '27" Monitor': (
    <>
      <rect x="28" y="24" width="144" height="92" rx="10" fill={INK} />
      <rect x="36" y="32" width="128" height="76" rx="4" fill={COBALT} />
      <circle cx="134" cy="56" r="14" fill={MARIGOLD} />
      <path d="M36 108l38-40 26 26 18-14 32 28z" fill="#8fa2ff" />
      <path d="M90 116h20l5 22H85z" fill={INK} />
      <rect x="66" y="136" width="68" height="8" rx="4" fill={INK} />
    </>
  ),
  'Clean Code': book(COBALT, (
    <path d="M94 66l-12 14 12 14M112 66l12 14-12 14" fill="none" stroke={MARIGOLD} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
  )),
  'Designing Data-Intensive Applications': book(INK, (
    <>
      <path d="M90 62h30M90 62l15 34M120 62l-15 34" stroke={PAPER} strokeWidth="3" />
      <circle cx="90" cy="62" r="9" fill={CORAL} />
      <circle cx="120" cy="62" r="9" fill={MARIGOLD} />
      <circle cx="105" cy="96" r="9" fill={MINT} />
    </>
  )),
  'Clean Code (eBook)': (
    <>
      <rect x="62" y="18" width="80" height="124" rx="12" fill={INK} />
      <rect x="70" y="30" width="64" height="96" rx="4" fill={PAPER} />
      {[44, 56, 68, 80, 92].map((y, i) => <rect key={y} x="79" y={y} width={i % 2 ? 36 : 46} height="5" rx="2.5" fill={i === 0 ? MARIGOLD : '#c5c9dc'} />)}
      <circle cx="102" cy="134" r="3.5" fill={PAPER} />
    </>
  ),
  'Ceramic Coffee Mug': (
    <>
      <path d="M128 76h8a20 20 0 0 1 0 40h-10" fill="none" stroke={CORAL} strokeWidth="10" />
      <path d="M60 64h72v56a20 20 0 0 1-20 20H80a20 20 0 0 1-20-20z" fill={CORAL} />
      <ellipse cx="96" cy="64" rx="36" ry="7" fill={INK} />
      <path d="M82 50c-8-12 8-14 0-28M108 50c-8-12 8-14 0-28" fill="none" stroke={MINT} strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  'Desk Lamp': (
    <>
      <path d="M110 52L58 120h104z" fill={MARIGOLD} opacity=".35" />
      <path d="M68 136V92l42-42" fill="none" stroke={INK} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M96 38l34 34 18-10a30 30 0 0 0-42-42z" fill={MINT} />
      <rect x="44" y="132" width="50" height="10" rx="5" fill={INK} />
      <circle cx="68" cy="92" r="7" fill={MARIGOLD} />
    </>
  ),
  'IDE Ultimate - 1 year': (
    <>
      <rect x="30" y="30" width="140" height="102" rx="12" fill={INK} />
      {[44, 56, 68].map((x, i) => <circle key={x} cx={x} cy="44" r="4" fill={[CORAL, MARIGOLD, MINT][i]} />)}
      {[[44, 62, 40, '#8fa2ff'], [90, 62, 30, MARIGOLD], [56, 78, 56, PAPER], [56, 94, 30, MINT], [92, 94, 48, '#8fa2ff'], [44, 110, 24, CORAL]].map(([x, y, w, fill]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={w} height="7" rx="3.5" fill={String(fill)} />
      ))}
    </>
  ),
  'Photo Editor Pro': (
    <>
      <rect x="40" y="28" width="108" height="92" rx="8" fill={PAPER} stroke={INK} strokeWidth="6" />
      <circle cx="118" cy="56" r="12" fill={MARIGOLD} />
      <path d="M44 116l34-42 24 28 14-14 28 28z" fill={MINT} />
      <path d="M168 58l-40 56-12 8 2-14 40-56z" fill={CORAL} />
      <path d="M116 122l2-14 10 6z" fill={INK} />
    </>
  ),
  'Password Manager Family': (
    <>
      <path d="M100 20l52 20v38c0 34-22 55-52 66-30-11-52-32-52-66V40z" fill={COBALT} />
      <rect x="78" y="74" width="44" height="34" rx="7" fill={MARIGOLD} />
      <path d="M86 74v-9a14 14 0 0 1 28 0v9" fill="none" stroke={MARIGOLD} strokeWidth="7" />
      <circle cx="100" cy="89" r="5" fill={INK} />
      <rect x="97.5" y="91" width="5" height="9" rx="2" fill={INK} />
    </>
  ),
}

/** Used for products an admin creates later. */
const PARCEL = (
  <>
    <path d="M100 34l52 24-52 24-52-24z" fill={MARIGOLD} />
    <path d="M48 58l52 24v56l-52-24z" fill={COBALT} />
    <path d="M152 58l-52 24v56l52-24z" fill={INK} />
  </>
)

/** Decorative: the product name is always written next to it. */
export function ProductArt({ name, category, sx }: { name: string; category?: string; sx?: SxProps<Theme> }) {
  return (
    <Box
      sx={[{ bgcolor: TILES[category ?? CATEGORY_OF[name] ?? ''] ?? '#eceef6', borderRadius: 1.5, aspectRatio: '5 / 4', display: 'grid', placeItems: 'center' },
        ...(Array.isArray(sx) ? sx : [sx])]}
    >
      <svg viewBox="0 0 200 160" width="86%" height="86%" aria-hidden="true" focusable="false">
        {DRAWINGS[name] ?? PARCEL}
      </svg>
    </Box>
  )
}
