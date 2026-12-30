import { Button } from '@/ui/Button'
import './ConfirmLeaveDialog.css'

type ConfirmLeaveDialogProps = {
  onCancel: () => void
  onConfirm: () => void
}

export function ConfirmLeaveDialog({ onCancel, onConfirm }: ConfirmLeaveDialogProps) {
  return (
    <div className="confirm-leave" role="dialog" aria-modal="true" aria-labelledby="leave-title">
      <div className="confirm-leave-card">
        <h2 id="leave-title">Прервать квиз?</h2>
        <p>Квиз будет прерван и сброшен.</p>
        <div className="confirm-leave-actions">
          <Button tone="ghost" onClick={onCancel}>
            Остаться
          </Button>
          <Button onClick={onConfirm}>На главную</Button>
        </div>
      </div>
    </div>
  )
}
