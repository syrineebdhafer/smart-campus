import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { Dashboard } from './pages/Dashboard'
import { Services, ServiceDetails } from './pages/Services'
import { Simulator } from './pages/Simulator'
import { CampusMap } from './pages/CampusMap'
import {
  Recommendations,
  Notifications,
  Profile,
  NotFound,
} from './pages/StudentPages'
import { Journal } from './pages/Journal'
export function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="services" element={<Services />} />
        <Route path="services/:id" element={<ServiceDetails />} />
        <Route path="carte" element={<CampusMap />} />
        <Route path="recommandations" element={<Recommendations />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="profil" element={<Profile />} />
        <Route path="simulateur" element={<Simulator />} />
        <Route path="journal" element={<Journal />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AppRoutes />
    </BrowserRouter>
  )
}
