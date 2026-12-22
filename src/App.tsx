import { Route, Routes } from 'react-router-dom'
import CreatePollPage from './pages/CreatePollPage'
import ParticipatePage from './pages/ParticipatePage'
import ResultsPage from './pages/ResultsPage'

function App() {
  return (
    <Routes>
      <Route path="/" element={<CreatePollPage />} />
      <Route path="/:code" element={<ParticipatePage />} />
      <Route path="/:code/results" element={<ResultsPage />} />
    </Routes>
  )
}

export default App
