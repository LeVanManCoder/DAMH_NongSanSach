import { Eye, Minus, Plus, Sprout } from 'lucide-react'
import { Link } from 'react-router-dom'
import Button from './Button.jsx'

const money = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
  maximumFractionDigits: 0,
})

function StoreProductCard({
  product,
  user,
  cartItem,
  cartLoading,
  busy,
  onChangeQuantity,
  onQuickView,
}) {
  const available = (product.batches ?? []).reduce(
    (total, batch) => total + Number(batch.so_luong_kha_dung ?? batch.so_luong_ton ?? 0),
    0,
  )
  const quantity = Number(cartItem?.so_luong ?? 0)
  const step = available < 1 ? 0.1 : 1

  return (
    <article className="product-card flex flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
      {product.hinh_anh_dai_dien ? (
        <img
          src={product.hinh_anh_dai_dien}
          alt={product.ten_san_pham}
          className="h-48 w-full object-cover"
          loading="lazy"
        />
      ) : (
        <div aria-hidden="true" className="flex h-48 items-center justify-center bg-gradient-to-br from-green-100 to-lime-50 text-green-800">
          <Sprout size={48} strokeWidth={1.4} />
        </div>
      )}
      <div className="flex flex-1 flex-col p-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-green-700">
          {product.category?.ten_danh_muc ?? 'Nông sản sạch'}
        </p>
        <h2 className="mt-2 text-lg font-bold text-slate-900">{product.ten_san_pham}</h2>
        <p className="mt-2 line-clamp-2 flex-1 text-sm text-slate-600">{product.mo_ta}</p>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-bold text-green-800">
              {money.format(Number(product.gia_ban_co_ban))}
              <span className="ml-1 text-xs font-medium text-slate-600">/ {product.don_vi_tinh}</span>
            </p>
            <p className={`mt-1 text-xs font-semibold ${available > 0 ? 'text-green-800' : 'text-red-800'}`}>
              {available > 0 ? `Còn ${available} ${product.don_vi_tinh}` : 'Tạm hết hàng'}
            </p>
          </div>
          <Link
            to={`/products/${product.slug}`}
            className="inline-flex min-h-11 items-center justify-center rounded-lg px-3 text-sm font-semibold text-green-900 underline decoration-green-700 underline-offset-4 hover:bg-green-50"
          >
            Chi tiết
          </Link>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            className="gap-2"
            onClick={() => onQuickView(product)}
            aria-label={`Xem nhanh ${product.ten_san_pham}`}
          >
            <Eye size={17} aria-hidden="true" />
            Xem nhanh
          </Button>
          {user?.role === 'customer' ? (
            cartItem ? (
              <div className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-1" aria-label={`Số lượng trong giỏ: ${quantity}`}>
                <button
                  type="button"
                  className="quantity-step-button"
                  aria-label={quantity <= step ? `Xóa ${product.ten_san_pham} khỏi giỏ` : `Giảm số lượng ${product.ten_san_pham}`}
                  disabled={busy}
                  onClick={() => onChangeQuantity(product, -1)}
                >
                  <Minus size={17} aria-hidden="true" />
                </button>
                <span className="min-w-8 text-center text-sm font-bold text-green-950" aria-live="polite">
                  {quantity}
                </span>
                <button
                  type="button"
                  className="quantity-step-button"
                  aria-label={`Tăng số lượng ${product.ten_san_pham}`}
                  disabled={busy || quantity + step > available}
                  onClick={() => onChangeQuantity(product, 1)}
                >
                  <Plus size={17} aria-hidden="true" />
                </button>
              </div>
            ) : (
              <Button
                disabled={available < step || cartLoading || busy}
                loading={busy}
                onClick={() => onChangeQuantity(product, 1)}
              >
                {busy ? 'Đang thêm...' : '+ Thêm vào giỏ'}
              </Button>
            )
          ) : !user ? (
            <Link
              to="/login"
              state={{ from: { pathname: window.location.pathname } }}
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-green-800 px-4 py-2 text-sm font-semibold text-white hover:bg-green-900"
            >
              Đăng nhập để mua
            </Link>
          ) : null}
        </div>
      </div>
    </article>
  )
}

export default StoreProductCard
