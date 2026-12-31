import { Navigate, Route, Routes } from "react-router-dom"
import { BadgesPage } from "./pages/BadgesPage"
import { HomePage } from "./pages/HomePage"
import { JournalPage } from "./pages/JournalPage"
import { MediaPage } from "./pages/MediaPage"
import { SettingsPage } from "./pages/SettingsPage"

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/journal" element={<JournalPage />} />
      <Route path="/badges" element={<BadgesPage />} />
      <Route path="/media" element={<MediaPage />} />
      <Route path="/settings" element={<SettingsPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}