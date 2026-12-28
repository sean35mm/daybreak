import React, { useEffect, useRef } from 'react'
import { X } from 'lucide-react'

export function Sheet({ title, close, children }) {
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    dialog.focus()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      onCancel={close}
      aria-labelledby="sheet-title"
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="sheet">
        <div className="between">
          <h2 id="sheet-title">{title}</h2>
          <button className="round" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
        <button className="primary" onClick={close}>
          Done
        </button>
      </div>
    </dialog>
  )
}
