import { sizedPhoto } from './photo'

describe('sizedPhoto', () => {
  it('asks Cloudinary for a resized and compressed copy', () => {
    expect(sizedPhoto('https://res.cloudinary.com/demo/image/upload/v1/shop/products/7.jpg', 600))
      .toBe('https://res.cloudinary.com/demo/image/upload/c_fill,w_600,h_450,f_auto,q_auto/v1/shop/products/7.jpg')
  })

  it('changes the size of an Unsplash address', () => {
    expect(sizedPhoto('https://images.unsplash.com/photo-1?w=1200&h=900&fit=crop', 120))
      .toBe('https://images.unsplash.com/photo-1?w=120&h=90&fit=crop')
  })

  it('leaves other addresses alone', () => {
    expect(sizedPhoto('http://localhost:8080/api/products/7/image?v=1', 600))
      .toBe('http://localhost:8080/api/products/7/image?v=1')
  })
})
