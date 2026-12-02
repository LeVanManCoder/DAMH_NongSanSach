import { useEffect, useRef } from 'react'
import { ArrowUpRight, CircleCheck, PackageSearch, X } from 'lucide-react'
import { Link } from 'react-router-dom'

const money = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
  maximumFractionDigits: 0,
})

function ProductQuickView({ product, onClose }) {
  const dialogRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!product || !dialog) return undefined

    if (!dialog.open) dialog.showModal()
    return undefined
  }, [product])

  if (!product) return null

  const batches = product.batches ?? []
  const available = batches.reduce(
    (total, batch) => total + Number(batch.so_luong_kha_dung ?? batch.so_luong_ton ?? 0),
    0,
  )

  return (
    <dialog
      ref={dialogRef}
      className="quick-view-dialog"
      aria-labelledby="quick-view-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close()
      }}
    >
      <header className="quick-view-header">
        <p className="section-kicker">Xem nhanh sản phẩm</p>
        <button
          type="button"
          className="slide-over-close"
          aria-label="Đóng xem nhanh"
          onClick={() => dialogRef.current?.close()}
        >
          <X size={20} aria-hidden="true" />
        </button>
      </header>
      <div className="quick-view-body">
        <div className="quick-view-image">
          {product.hinh_anh_dai_dien
            ? <img src={product.hinh_anh_dai_dien} alt={product.ten_san_pham} />
            : <PackageSearch size={48} aria-hidden="true" />}
        </div>
        <div className="quick-view-copy">
          <p className="text-sm font-semibold text-green-800">
            {product.category?.ten_danh_muc ?? 'Nông sản sạch'}
          </p>
          <h2 id="quick-view-title">{product.ten_san_pham}</h2>
          <p className="text-lg font-bold text-green-900">
            {money.format(Number(product.gia_ban_co_ban))}
            <span className="ml-1 text-sm font-medium text-slate-600">/ {product.don_vi_tinh}</span>
          </p>
          <p className="text-sm leading-6 text-slate-700">{product.mo_ta}</p>
          <p className={`inline-flex items-center gap-2 text-sm font-semibold ${available > 0 ? 'text-green-800' : 'text-red-800'}`}>
            <CircleCheck size={17} aria-hidden="true" />
            {available > 0 ? `Còn ${available} ${product.don_vi_tinh}` : 'Tạm hết hàng'}
          </p>
          <div className="quick-view-batches">
            <h3>Lô hàng theo hạn sử dụng (FEFO)</h3>
            {batches.length === 0 ? (
              <p>Chưa có lô hàng còn khả dụng.</p>
            ) : (
              <ul>
                {batches.map((batch) => (
                  <li key={batch.id ?? batch.ma_lo}>
                    <span><strong>{batch.ma_lo}</strong> · HSD {batch.ngay_het_han ?? '—'}</span>
                    <span>{batch.so_luong_kha_dung ?? batch.so_luong_ton} {product.don_vi_tinh}</span>
                    {batch.qr_code && (
                      <Link
                        to={`/trace/${encodeURIComponent(batch.qr_code)}`}
                        onClick={() => dialogRef.current?.close()}
                      >
                        Truy xuất QR <ArrowUpRight size={15} aria-hidden="true" />
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <Link
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-green-800 px-4 font-semibold text-green-900 hover:bg-green-50"
            to={`/products/${product.slug}`}
            onClick={() => dialogRef.current?.close()}
          >
            Xem đầy đủ thông tin
          </Link>
        </div>
      </div>
    </dialog>
  )
}

export default ProductQuickView
