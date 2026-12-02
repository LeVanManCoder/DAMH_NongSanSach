const variants = {
  primary: 'bg-green-700 text-white hover:bg-green-800 focus-visible:ring-green-700',
  secondary:
    'border border-green-700 text-green-800 hover:bg-green-50 focus-visible:ring-green-700',
  danger: 'bg-red-700 text-white hover:bg-red-800 focus-visible:ring-red-700',
}

function Button({
  children,
  variant = 'primary',
  className = '',
  type = 'button',
  loading = false,
  disabled = false,
  ...props
}) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-[background-color,color,box-shadow,opacity] duration-150 active:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant] ?? variants.primary} ${className}`}
      disabled={loading || disabled}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && (
        <span
          aria-hidden="true"
          className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent"
        />
      )}
      {children}
    </button>
  )
}

export default Button
