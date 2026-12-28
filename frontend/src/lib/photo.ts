/** Asks the image host for the photo at the size it is shown, instead of the original. */
export function sizedPhoto(url: string, width: number): string {
  const height = Math.round(width * 0.75)
  if (url.startsWith('https://res.cloudinary.com/')) {
    return url.replace('/image/upload/', `/image/upload/c_fill,w_${width},h_${height},f_auto,q_auto/`)
  }
  if (url.startsWith('https://images.unsplash.com/')) {
    const sized = new URL(url)
    sized.searchParams.set('w', String(width))
    sized.searchParams.set('h', String(height))
    return sized.toString()
  }
  return url
}
