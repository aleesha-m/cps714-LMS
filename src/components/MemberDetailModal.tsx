import { useState } from 'react'
import { Trash2, X } from 'lucide-react'
import type { ApiMember } from '../api'
import BookCover from './BookCover'
import { useModal } from './useModal'

export interface MemberLoanRow {
  loanId: string
  title: string
  author: string
  cover: string
  borrowed: string
  due: string
  returned: string | null
  overdue: boolean
}

interface MemberDetailModalProps {
  member: ApiMember
  loans: MemberLoanRow[]
  working: boolean
  message: string
  onClose: () => void
  onReturn: (loanId: string) => void
  onDelete: () => void
}

function MemberDetailModal({ member, loans, working, message, onClose, onReturn, onDelete }: MemberDetailModalProps) {
  const dialogRef = useModal(onClose)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const current = loans.filter((loan) => loan.returned === null)
  const past = loans.filter((loan) => loan.returned !== null)
  const overdueCount = current.filter((loan) => loan.overdue).length
  const bookWord = current.length === 1 ? 'book' : 'books'

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <div className="modal modal-member" role="dialog" aria-modal="true" aria-labelledby="member-modal-title" ref={dialogRef}>
        <button className="icon-button modal-close" aria-label="Close member details" onClick={onClose} data-autofocus><X size={18} /></button>
        <h2 id="member-modal-title">{member.name}</h2>
        <p className="modal-subtitle">{member.email} · {member.phone_num || 'No phone number'} · ID {member.user_id}</p>

        <dl className="member-stats">
          <div><dt>Checked out now</dt><dd>{current.length}</dd></div>
          <div><dt>Overdue</dt><dd className={overdueCount > 0 ? 'member-stat-alert' : ''}>{overdueCount}</dd></div>
          <div><dt>Borrowed in total</dt><dd>{loans.length}</dd></div>
        </dl>

        {message && <p className="notice" role="status">{message}</p>}

        <h3 className="member-loans-heading">Checked out now</h3>
        {current.length === 0 ? (
          <p className="member-loans-empty">This member has no books checked out.</p>
        ) : (
          <ul className="member-loan-list">
            {current.map((loan) => (
              <li className="member-loan" key={loan.loanId}>
                <BookCover title={loan.title} cover={loan.cover} size="sm" />
                <div className="member-loan-info">
                  <strong>{loan.title}</strong>
                  <span>{loan.author ? `${loan.author} · ` : ''}Borrowed {loan.borrowed}</span>
                  <span className={loan.overdue ? 'member-loan-overdue' : ''}>{loan.overdue ? `Overdue, was due ${loan.due}` : `Due ${loan.due}`}</span>
                </div>
                <button className="button button-secondary" disabled={working} onClick={() => onReturn(loan.loanId)}>Mark returned</button>
              </li>
            ))}
          </ul>
        )}

        {past.length > 0 && (
          <>
            <h3 className="member-loans-heading">Previously borrowed</h3>
            <ul className="member-loan-list">
              {past.map((loan) => (
                <li className="member-loan" key={loan.loanId}>
                  <BookCover title={loan.title} cover={loan.cover} size="sm" />
                  <div className="member-loan-info">
                    <strong>{loan.title}</strong>
                    <span>{loan.author ? `${loan.author} · ` : ''}Borrowed {loan.borrowed}</span>
                    <span>Returned {loan.returned}</span>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}

        {confirmingDelete ? (
          <div className="delete-confirm" role="alertdialog" aria-label="Confirm delete account">
            <p>
              Delete <strong>{member.name}</strong>’s account? They will no longer be able to sign in.{' '}
              {current.length > 0 && `The ${current.length} ${bookWord} they have checked out will go back to the catalog. `}
              Their wishlist, reservations, and notifications will also be removed. This cannot be undone.
            </p>
            <div className="modal-actions">
              <button className="button button-danger" disabled={working} onClick={onDelete}><Trash2 size={15} /> Delete account</button>
              <button className="button button-secondary" disabled={working} onClick={() => setConfirmingDelete(false)}>Keep account</button>
            </div>
          </div>
        ) : (
          <div className="modal-actions">
            <button className="button button-secondary button-danger-outline" disabled={working} onClick={() => setConfirmingDelete(true)}><Trash2 size={15} /> Delete account</button>
          </div>
        )}
      </div>
    </div>
  )
}

export default MemberDetailModal
