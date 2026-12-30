import { Button } from '@/ui/Button'
import './AuthReconnectPrompt.css'

type AuthReconnectPromptProps = {
  message: string
  actionLabel: string
  error?: string | null
  disabled?: boolean
  onAction: () => void
}

export function AuthReconnectPrompt({
  message,
  actionLabel,
  error,
  disabled = false,
  onAction,
}: AuthReconnectPromptProps) {
  return (
    <div className="auth-reconnect">
      <p>{message}</p>
      {error ? <p className="auth-reconnect-error">{error}</p> : null}
      <Button onClick={onAction} disabled={disabled}>
        {actionLabel}
      </Button>
    </div>
  )
}
