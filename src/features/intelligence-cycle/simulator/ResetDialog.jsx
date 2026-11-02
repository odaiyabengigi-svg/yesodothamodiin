import { useEffect, useRef } from 'react'
import { simUi } from '../data/simulator'

/* חלון אישור לפני איפוס התרגול — <dialog> אמיתי (showModal): הפוקוס נלכד
   בתוכו, Escape סוגר, והפוקוס הראשון על "ביטול" — הבחירה הבטוחה. */
export default function ResetDialog({ open, onConfirm, onClose }) {
  const ref = useRef(null)
  const cancelRef = useRef(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
      cancelRef.current?.focus()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  return (
    <dialog
      ref={ref}
      className="icy-sim-dialog"
      aria-labelledby="icy-sim-reset-title"
      aria-describedby="icy-sim-reset-body"
      onClose={onClose}
    >
      <h3 className="icy-sim-dialog__title" id="icy-sim-reset-title">
        {simUi.resetTitle}
      </h3>
      <p className="icy-sim-dialog__body" id="icy-sim-reset-body">
        {simUi.resetBody}
      </p>
      <div className="icy-sim-dialog__actions">
        <button type="button" className="btn" onClick={onConfirm}>
          {simUi.resetConfirm}
        </button>
        <button type="button" className="btn btn--ghost" ref={cancelRef} onClick={onClose}>
          {simUi.resetCancel}
        </button>
      </div>
    </dialog>
  )
}
