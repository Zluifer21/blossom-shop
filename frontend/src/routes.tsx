import { AppLayout } from './components/AppLayout'
import { ProtectedRoute } from './components/ProtectedRoute'
import { EmptyState } from './components/EmptyState'
import { Loader } from './components/Loader'
import { RouteError } from './components/RouteError'

// Each page is its own chunk, downloaded the first time it's visited.
export const routes = [
  {
    element: <AppLayout />,
    hydrateFallbackElement: <Loader />,
    errorElement: <RouteError />,
    children: [
      { path: '/', lazy: async () => ({ Component: (await import('./features/products/ProductsPage')).ProductsPage }) },
      { path: '/products/:id', lazy: async () => ({ Component: (await import('./features/products/ProductDetailPage')).ProductDetailPage }) },
      { path: '/login', lazy: async () => ({ Component: (await import('./features/auth/LoginPage')).LoginPage }) },
      { path: '/register', lazy: async () => ({ Component: (await import('./features/auth/RegisterPage')).RegisterPage }) },
      { path: '/cart', lazy: async () => ({ Component: (await import('./features/cart/CartPage')).CartPage }) },
      {
        path: '/orders',
        lazy: async () => {
          const { OrdersPage } = await import('./features/orders/OrdersPage')
          return { element: <ProtectedRoute><OrdersPage /></ProtectedRoute> }
        },
      },
      {
        path: '/admin/products',
        lazy: async () => {
          const { AdminProductsPage } = await import('./features/admin/AdminProductsPage')
          return { element: <ProtectedRoute role="ADMIN"><AdminProductsPage /></ProtectedRoute> }
        },
      },
      { path: '*', element: <EmptyState title="Page not found" /> },
    ],
  },
]
