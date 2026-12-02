import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'

function SlideOver({ open, title, description, onClose, children, className = '' }) {
  const dialogRef = useRef(null)
  const titleId = 'slide-over-title'
  const descriptionId = description ? 'slide-over-description' : undefined

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return undefined

    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()

    return undefined
  }, [open])

  return (
    <dialog
      ref={dialogRef}
      className={`slide-over ${className}`}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close()
      }}
    >
      <header className="slide-over-header">
        <div>
          <h2 id={titleId}>{title}</h2>
          {description && <p id={descriptionId}>{description}</p>}
        </div>
        <button
          type="button"
          className="slide-over-close"
          aria-label="Đóng bảng thao tác"
          onClick={() => dialogRef.current?.close()}
        >
          <X size={20} aria-hidden="true" />
        </button>
      </header>
      <div className="slide-over-content">{children}</div>
    </dialog>
  )
}

export default SlideOver
