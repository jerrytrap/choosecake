import { Route, Routes } from 'react-router-dom'
import CreatePollPage from './pages/CreatePollPage'
import DashboardPage from './pages/DashboardPage'
import LandingPage from './pages/LandingPage'
import ParticipatePage from './pages/ParticipatePage'
import ScreenPage from './pages/ScreenPage'

function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/new" element={<CreatePollPage />} />
      <Route path="/:code" element={<ParticipatePage />} />
      <Route path="/:code/dashboard" element={<DashboardPage />} />
      <Route path="/:code/screen" element={<ScreenPage />} />
    </Routes>
  )
}

export default App
