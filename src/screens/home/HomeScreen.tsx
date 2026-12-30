import { Link } from 'react-router'
import { loadQuizCatalog } from '@/content/loadQuizCatalog'
import { QuizCard } from '@/screens/home/QuizCard'
import './HomeScreen.css'

export function HomeScreen() {
  const catalog = loadQuizCatalog()

  return (
    <main className="home-screen">
      <header className="home-header">
        <div>
          <p className="home-kicker">Новогодние квизы</p>
          <h1>Выберите квиз</h1>
        </div>
        <Link className="home-settings" to="/settings">
          Настройки
        </Link>
      </header>
      <section className="home-grid">
        {catalog.map((card) => (
          <QuizCard key={card.fileName} card={card} />
        ))}
      </section>
    </main>
  )
}
