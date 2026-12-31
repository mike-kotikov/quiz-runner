import { HashRouter, Route, Routes } from 'react-router'
import { HomeRoute } from '@/app/routes/HomeRoute'
import { QuizEndRoute } from '@/app/routes/QuizEndRoute'
import { QuizRoute } from '@/app/routes/QuizRoute'
import { SettingsRoute } from '@/app/routes/SettingsRoute'

export function AppRouter() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<HomeRoute />} />
        <Route path="/settings" element={<SettingsRoute />} />
        <Route path="/quiz/:quizId" element={<QuizRoute />} />
        <Route path="/quiz/:quizId/end" element={<QuizEndRoute />} />
        <Route path="/quiz/:quizId/q/:questionNumber" element={<QuizRoute />} />
        <Route path="/quiz/:quizId/q/:questionNumber/answer" element={<QuizRoute />} />
        <Route path="/quiz/:quizId/r/:roundNumber" element={<QuizRoute />} />
        <Route path="/quiz/:quizId/r/:roundNumber/answers" element={<QuizRoute />} />
        <Route path="/quiz/:quizId/*" element={<QuizRoute />} />
      </Routes>
    </HashRouter>
  )
}
