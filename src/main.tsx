import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@/app/App'
import { hasGoogleClientId, hasSpotifyClientId, hasYoutubeApiKey } from '@/config/env'
import { completeSpotifyCallbackIfPresent } from '@/media/spotifyAuth'
import '@/styles/global.css'

if (import.meta.env.DEV) {
  console.info('Media keys', {
    youtube: hasYoutubeApiKey(),
    spotify: hasSpotifyClientId(),
    google: hasGoogleClientId(),
  })
}

const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error('Не найден корневой элемент #root')
}

const root = createRoot(rootElement)

void completeSpotifyCallbackIfPresent().finally(() => {
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})
