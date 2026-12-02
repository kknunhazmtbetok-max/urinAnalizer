import { Navigate, Route, Routes } from 'react-router-dom'
import AppShell from './components/AppShell.tsx'
import OnboardingScreen from './screens/OnboardingScreen.tsx'
import HomeScreen from './screens/HomeScreen.tsx'
import PickStripScreen from './screens/PickStripScreen.tsx'
import PrepareScreen from './screens/PrepareScreen.tsx'
import TimerScreen from './screens/TimerScreen.tsx'
import CameraScreen from './screens/CameraScreen.tsx'
import ResultScreen from './screens/ResultScreen.tsx'
import HistoryScreen from './screens/HistoryScreen.tsx'
import HistoryDetailScreen from './screens/HistoryDetailScreen.tsx'
import SettingsScreen from './screens/SettingsScreen.tsx'
import ResearchScreen from './screens/ResearchScreen.tsx'

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<HomeScreen />} />
        <Route path="/periksa" element={<HomeScreen />} />
        <Route path="/pilih-strip" element={<PickStripScreen />} />
        <Route path="/persiapan" element={<PrepareScreen />} />
        <Route path="/timer" element={<TimerScreen />} />
        <Route path="/kamera" element={<CameraScreen />} />
        <Route path="/hasil" element={<ResultScreen />} />
        <Route path="/riwayat" element={<HistoryScreen />} />
        <Route path="/riwayat/:id" element={<HistoryDetailScreen />} />
        <Route path="/pengaturan" element={<SettingsScreen />} />
        <Route path="/penelitian" element={<ResearchScreen />} />
        <Route path="/selamat-datang" element={<OnboardingScreen />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
