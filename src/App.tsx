import { useEffect, useLayoutEffect } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigationType } from 'react-router-dom'
import { Layout } from './components/Layout'
import { useStatus } from './hooks/useBook'
import { useSettings } from './lib/settings'
import { applyTheme } from './lib/theme'
import { AddPage } from './pages/AddPage'
import { HomePage } from './pages/HomePage'
import { PaymentPage } from './pages/PaymentPage'
import { SettingsPage } from './pages/SettingsPage'
import { SortPage } from './pages/SortPage'
import { SupplierFormPage } from './pages/SupplierFormPage'
import { SupplierPage } from './pages/SupplierPage'
import { SuppliersPage } from './pages/SuppliersPage'

/** A new page opens at its top. Going back is left alone, so the browser can restore the old position. */
function useScrollToTop() {
  const { pathname } = useLocation()
  const type = useNavigationType()
  useLayoutEffect(() => {
    if (type !== 'POP') window.scrollTo(0, 0)
  }, [pathname, type])
}

export default function App() {
  useScrollToTop()
  const { theme, look } = useSettings()
  useEffect(applyTheme, [theme, look])
  // The records open in a few milliseconds. Showing the welcome page first would look as if it were empty.
  if (useStatus() === 'loading') return null
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/sort" element={<SortPage />} />
        <Route path="/add" element={<AddPage />} />
        <Route path="/suppliers" element={<SuppliersPage />} />
        <Route path="/suppliers/:supplierId" element={<SupplierPage />} />
        <Route path="/suppliers/:supplierId/edit" element={<SupplierFormPage />} />
        <Route path="/payments/new" element={<PaymentPage key="new" />} />
        <Route path="/payments/:paymentId" element={<PaymentPage key="edit" />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
