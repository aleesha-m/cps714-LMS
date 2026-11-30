import { useState, type FormEvent } from 'react'
import { Trash2, X } from 'lucide-react'
import { useModal } from './useModal'

interface DeleteAccountModalProps {
  activeLoans: number
  onConfirm: (password: string) => Promise<void>
  onClose: () => void
}

function DeleteAccountModal({ activeLoans, onConfirm, onClose }: DeleteAccountModalProps) {
  const dialogRef = useModal(onClose)
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setDeleting(true)
    setError('')
    try {
      await onConfirm(password)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not delete your account')
      setDeleting(false)
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <div className="modal modal-form" role="alertdialog" aria-modal="true" aria-labelledby="delete-account-title" ref={dialogRef}>
        <button className="icon-button modal-close" aria-label="Close" onClick={onClose}><X size={18} /></button>
        <h2 id="delete-account-title">Delete your account?</h2>
        <p className="modal-subtitle">This cannot be undone.</p>
        <form className="member-form" onSubmit={(event) => void submit(event)}>
          <div className="delete-confirm">
            <p>
              You will be signed out and will no longer be able to sign in.{' '}
              {activeLoans > 0 && `The ${activeLoans} ${activeLoans === 1 ? 'book' : 'books'} you have checked out will be returned to the library. `}
              Your wishlist, reservations, notifications, and reading goal will be removed.
            </p>
          </div>
          <div className="book-form-fields">
            <label htmlFor="delete-password">Enter your password to confirm</label>
            <input id="delete-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required data-autofocus />
          </div>
          {error && <p className="auth-error book-form-error" role="alert">{error}</p>}
          <div className="modal-actions book-form-actions">
            <button className="button button-danger" type="submit" disabled={deleting || password === ''}><Trash2 size={15} /> {deleting ? 'Deleting…' : 'Delete my account'}</button>
            <button className="button button-secondary" type="button" onClick={onClose} disabled={deleting}>Keep my account</button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default DeleteAccountModal
