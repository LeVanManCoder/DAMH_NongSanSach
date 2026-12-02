import { useEffect, useState } from 'react'
import { SearchX } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import EmptyState from '../../components/EmptyState.jsx'
import ProductQuickView from '../../components/ProductQuickView.jsx'
import StoreProductCard from '../../components/StoreProductCard.jsx'
import { ProductGridSkeleton } from '../../components/Skeletons.jsx'
import ToastNotification from '../../components/ToastNotification.jsx'
import useAuth from '../../contexts/useAuth.js'
import useStorefrontCart from '../../hooks/useStorefrontCart.js'
import productApi from '../../api/productApi.js'

function ProductList() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { user } = useAuth()
  const cart = useStorefrontCart(user)
  const search = searchParams.get('search') ?? ''
  const categoryId = searchParams.get('category_id') ?? ''
  const sort = searchParams.get('sort') ?? 'name'
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [categoryError, setCategoryError] = useState('')
  const [quickViewProduct, setQuickViewProduct] = useState(null)

  useEffect(() => {
    const controller = new AbortController()

    async function loadCategories() {
      try {
        const response = await productApi.getCategories({ signal: controller.signal })
        if (!controller.signal.aborted) {
          setCategories(response.data.data)
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setCategoryError(error.response?.data?.message ?? 'Không tải được danh mục.')
        }
      }
    }

    loadCategories()

    return () => controller.abort()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const timeoutId = window.setTimeout(async () => {
      setIsLoading(true)
      setErrorMessage('')

      const params = { per_page: 24, sort }
      if (search.trim()) {
        params.search = search.trim()
      }
      if (categoryId) {
        params.category_id = categoryId
      }

      try {
        const response = await productApi.getProducts(params, {
          signal: controller.signal,
        })
        setProducts(response.data.data)
      } catch (error) {
        if (!controller.signal.aborted) {
          setErrorMessage(
            error.response?.data?.message ??
              'Không tải được danh sách sản phẩm. Vui lòng thử lại.',
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }, search ? 250 : 0)

    return () => {
      window.clearTimeout(timeoutId)
      controller.abort()
    }
  }, [categoryId, search, sort])

  function updateFilter(key, value) {
    const params = new URLSearchParams(searchParams)
    if (value) {
      params.set(key, value)
    } else {
      params.delete(key)
    }
    setSearchParams(params, { replace: true })
  }

  return (
    <section>
      {cart.toast && (
        <ToastNotification
          message={cart.toast.message}
          type={cart.toast.type}
          onClose={cart.dismissToast}
        />
      )}
      <div className="page-heading mb-8 py-1">
        <p className="section-kicker">
          Nông sản sạch theo mùa
        </p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900 sm:text-4xl">
          Sản phẩm từ nông trại
        </h1>
        <p className="mt-3 max-w-2xl text-slate-600">
          Chọn nông sản tươi ngon, minh bạch lô hàng và thông tin canh tác.
        </p>
      </div>

      <div className="filter-panel mb-7 grid gap-3 rounded-2xl bg-white p-4 sm:grid-cols-[minmax(0,1fr)_15rem_12rem] sm:p-5">
        <label className="text-sm font-semibold text-slate-700">
          Tìm sản phẩm
          <input
            type="search"
            value={search}
            onChange={(event) => updateFilter('search', event.target.value)}
            placeholder="Nhập tên sản phẩm..."
            className="mt-2 min-h-11 w-full rounded-lg border border-slate-300 px-3 font-normal outline-none transition focus:border-green-700 focus:ring-2 focus:ring-green-100"
          />
        </label>
        <label className="text-sm font-semibold text-slate-700">
          Danh mục
          <select
            value={categoryId}
            onChange={(event) => updateFilter('category_id', event.target.value)}
            className="mt-2 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 font-normal outline-none transition focus:border-green-700 focus:ring-2 focus:ring-green-100"
          >
            <option value="">Tất cả danh mục</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.ten_danh_muc}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-semibold text-slate-700">
          Sắp xếp
          <select
            value={sort}
            onChange={(event) => updateFilter('sort', event.target.value)}
            className="mt-2 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 font-normal outline-none transition focus:border-green-700 focus:ring-2 focus:ring-green-100"
          >
            <option value="name">Tên sản phẩm</option>
            <option value="newest">Mới nhất</option>
          </select>
        </label>
      </div>
      {categoryError && (
        <p className="mb-4 text-sm text-red-700" role="alert">{categoryError}</p>
      )}
      {errorMessage && (
        <p className="mb-4 rounded-xl bg-red-50 p-4 text-sm text-red-800" role="alert">
          {errorMessage}
        </p>
      )}

      {isLoading ? (
        <ProductGridSkeleton />
      ) : products.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="Chưa tìm thấy sản phẩm phù hợp"
          description="Hãy thử đổi từ khóa hoặc chọn một danh mục khác."
          actionLabel="Xóa bộ lọc"
          onAction={() => setSearchParams({})}
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <StoreProductCard
              key={product.id}
              product={product}
              user={user}
              cartItem={cart.items.find((item) => Number(item.product_id) === Number(product.id))}
              cartLoading={cart.isLoading}
              busy={cart.busyProductIds.has(product.id)}
              onChangeQuantity={cart.changeQuantity}
              onQuickView={setQuickViewProduct}
            />
          ))}
        </div>
      )}
      <ProductQuickView
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />
    </section>
  )
}

export default ProductList
