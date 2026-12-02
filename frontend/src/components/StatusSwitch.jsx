function StatusSwitch({ checked, label, disabled = false, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      className={`status-switch ${checked ? 'is-checked' : ''}`}
      onClick={() => onChange(!checked)}
    >
      <span className="status-switch-track" aria-hidden="true">
        <span className="status-switch-thumb" />
      </span>
      <span className="status-switch-label">{checked ? 'Đang bật' : 'Đang tắt'}</span>
    </button>
  )
}

export default StatusSwitch
