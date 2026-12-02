import { useCallback, useEffect, useState } from 'react'
import { CircleCheck, CircleX } from 'lucide-react'
import { TableSkeleton } from '../../components/Skeletons.jsx'
import AdminProductDrawer from '../../components/AdminProductDrawer.jsx'
import adminApi from '../../api/adminApi.js'
import Button from '../../components/Button.jsx'
import LoadingSpinner from '../../components/LoadingSpinner.jsx'
import StatusSwitch from '../../components/StatusSwitch.jsx'
import ToastNotification from '../../components/ToastNotification.jsx'
import useConfirm from '../../components/useConfirm.js'

const emptyCategory = {
  ten_danh_muc: '',
  mo_ta: '',
  trang_thai: 'dang_ban',
}

const emptyProduct = {
  ten_san_pham: '',
  category_id: '',
  gia_ban: '',
  don_vi_tinh: 'kg',
  mo_ta: '',
  trang_thai: 'dang_ban',
}

function AdminProductsPage() {
  const confirm = useConfirm()
  const [categories, setCategories] = useState([])
  const [products, setProducts] = useState([])
  const [categoryForm, setCategoryForm] = useState(emptyCategory)
  const [productForm, setProductForm] = useState(emptyProduct)
  const [editingCategoryId, setEditingCategoryId] = useState(null)
  const [editingProductId, setEditingProductId] = useState(null)
  const [productImage, setProductImage] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [savingCategory, setSavingCategory] = useState(false)
  const [savingProduct, setSavingProduct] = useState(false)
  const [busyItem, setBusyItem] = useState(null)
  const [selectedProductIds, setSelectedProductIds] = useState([])
  const [productDrawerOpen, setProductDrawerOpen] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [toast, setToast] = useState(null)

  const fetchCatalog = useCallback(async () => {
      const [categoryResponse, productResponse] = await Promise.all([
        adminApi.getCategories({ per_page: 100 }),
        adminApi.getProducts({ per_page: 100 }),
      ])
      return {
        categories: categoryResponse.data.data,
        products: productResponse.data.data,
      }
  }, [])

  const loadCatalog = useCallback(async () => {
    setIsLoading(true)
    setErrorMessage('')
    try {
      const catalog = await fetchCatalog()
      setCategories(catalog.categories)
      setProducts(catalog.products)
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message ?? 'Không tải được danh mục và sản phẩm.',
      )
    } finally {
      setIsLoading(false)
    }
  }, [fetchCatalog])

  useEffect(() => {
    let active = true
    fetchCatalog()
      .then((catalog) => {
        if (active) {
          setCategories(catalog.categories)
          setProducts(catalog.products)
        }
      })
      .catch((error) => {
        if (active) {
          setErrorMessage(
            error.response?.data?.message ?? 'Không tải được danh mục và sản phẩm.',
          )
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [fetchCatalog])

  function editCategory(category) {
    setEditingCategoryId(category.id)
    setCategoryForm({
      ten_danh_muc: category.ten_danh_muc,
      mo_ta: category.mo_ta ?? '',
      trang_thai: category.trang_thai,
    })
  }

  function resetCategoryForm() {
    setEditingCategoryId(null)
    setCategoryForm(emptyCategory)
  }

  function editProduct(product) {
    setEditingProductId(product.id)
    setProductForm({
      ten_san_pham: product.ten_san_pham,
      category_id: String(product.category_id),
      gia_ban: String(product.gia_ban),
      don_vi_tinh: product.don_vi_tinh,
      mo_ta: product.mo_ta ?? '',
      trang_thai: product.trang_thai,
    })
    setProductImage(null)
    setProductDrawerOpen(true)
  }

  function resetProductForm() {
    setEditingProductId(null)
    setProductForm(emptyProduct)
    setProductImage(null)
    setProductDrawerOpen(false)
  }

  async function submitCategory(event) {
    event.preventDefault()
    setSavingCategory(true)
    setToast(null)
    try {
      const request = editingCategoryId
        ? adminApi.updateCategory(editingCategoryId, categoryForm)
        : adminApi.createCategory(categoryForm)
      await request
      resetCategoryForm()
      setToast({
        message: editingCategoryId ? 'Đã cập nhật danh mục.' : 'Đã tạo danh mục.',
        type: 'success',
      })
      await loadCatalog()
    } catch (error) {
      setToast({
        message: error.response?.data?.errors?.ten_danh_muc?.[0]
          ?? error.response?.data?.message
          ?? 'Không lưu được danh mục.',
        type: 'error',
      })
    } finally {
      setSavingCategory(false)
    }
  }

  async function submitProduct(event) {
    event.preventDefault()
    setSavingProduct(true)
    setToast(null)
    const formData = new FormData()
    Object.entries(productForm).forEach(([key, value]) => formData.append(key, value))
    if (productImage) {
      formData.append('hinh_anh_dai_dien', productImage)
    }
    if (editingProductId) {
      formData.append('_method', 'PUT')
    }

    try {
      if (editingProductId) {
        await adminApi.updateProduct(editingProductId, formData)
      } else {
        await adminApi.createProduct(formData)
      }
      resetProductForm()
      setToast({
        message: editingProductId ? 'Đã cập nhật sản phẩm.' : 'Đã tạo sản phẩm.',
        type: 'success',
      })
      await loadCatalog()
    } catch (error) {
      const firstValidationError = Object.values(error.response?.data?.errors ?? {})
        .flat()
        .find(Boolean)
      setToast({
        message: firstValidationError
          ?? error.response?.data?.message
          ?? 'Không lưu được sản phẩm.',
        type: 'error',
      })
    } finally {
      setSavingProduct(false)
    }
  }

  async function deleteCategory(category) {
    const confirmed = await confirm({
      title: `Xóa danh mục “${category.ten_danh_muc}”?`,
      description: 'Danh mục đang có sản phẩm hoặc danh mục con sẽ không thể xóa.',
      confirmLabel: 'Xóa danh mục',
    })
    if (!confirmed) return
    setBusyItem(`category-${category.id}`)
    try {
      await adminApi.deleteCategory(category.id)
      setToast({ message: 'Đã xóa danh mục.', type: 'success' })
      await loadCatalog()
    } catch (error) {
      setToast({
        message: error.response?.data?.message ?? 'Không thể xóa danh mục này.',
        type: 'error',
      })
    } finally {
      setBusyItem(null)
    }
  }

  async function deleteProduct(product) {
    const confirmed = await confirm({
      title: `Xóa sản phẩm “${product.ten_san_pham}”?`,
      description: 'Sản phẩm đã có lô hoặc xuất hiện trong đơn hàng sẽ không thể xóa.',
      confirmLabel: 'Xóa sản phẩm',
    })
    if (!confirmed) return
    setBusyItem(`product-${product.id}`)
    try {
      await adminApi.deleteProduct(product.id)
      setToast({ message: 'Đã xóa sản phẩm.', type: 'success' })
      await loadCatalog()
    } catch (error) {
      setToast({
        message: error.response?.data?.message ?? 'Không thể xóa sản phẩm này.',
        type: 'error',
      })
    } finally {
      setBusyItem(null)
    }
  }

  async function setProductStatus(product, isActive) {
    if (!isActive) {
      const confirmed = await confirm({
        title: `Tạm ẩn “${product.ten_san_pham}”?`,
        description: 'Sản phẩm sẽ không còn hiển thị để khách hàng đặt mua.',
        confirmLabel: 'Tạm ẩn sản phẩm',
      })
      if (!confirmed) return
    }

    setBusyItem(`product-${product.id}`)
    const formData = new FormData()
    formData.append('_method', 'PUT')
    formData.append('trang_thai', isActive ? 'dang_ban' : 'ngung_ban')
    try {
      const response = await adminApi.updateProduct(product.id, formData)
      setProducts((current) => current.map((item) =>
        item.id === product.id ? response.data.data : item,
      ))
      setToast({
        message: isActive ? 'Đã bật bán sản phẩm.' : 'Đã tạm ẩn sản phẩm.',
        type: 'success',
      })
    } catch (error) {
      setToast({
        message: error.response?.data?.message ?? 'Không cập nhật được trạng thái sản phẩm.',
        type: 'error',
      })
    } finally {
      setBusyItem(null)
    }
  }

  async function setSelectedProductsStatus(isActive) {
    const targets = products.filter((product) =>
      selectedProductIds.includes(product.id)
      && (product.trang_thai === 'dang_ban') !== isActive,
    )
    if (targets.length === 0) {
      setToast({ message: 'Các sản phẩm đã chọn đang ở trạng thái này.', type: 'warning' })
      return
    }

    const confirmed = await confirm({
      title: isActive ? 'Bật bán các sản phẩm đã chọn?' : 'Tạm ẩn các sản phẩm đã chọn?',
      description: isActive
        ? `${targets.length} sản phẩm sẽ được hiển thị trở lại cho khách hàng.`
        : `${targets.length} sản phẩm sẽ bị ẩn khỏi cửa hàng.`,
      confirmLabel: isActive ? 'Bật bán' : 'Tạm ẩn',
    })
    if (!confirmed) return

    setBusyItem('bulk-products')
    const succeededIds = []
    const failedNames = []
    for (const product of targets) {
      const formData = new FormData()
      formData.append('_method', 'PUT')
      formData.append('trang_thai', isActive ? 'dang_ban' : 'ngung_ban')
      try {
        const response = await adminApi.updateProduct(product.id, formData)
        succeededIds.push(product.id)
        setProducts((current) => current.map((item) =>
          item.id === product.id ? response.data.data : item,
        ))
      } catch (error) {
        failedNames.push(
          `${product.ten_san_pham} (${error.response?.data?.message ?? 'lỗi kết nối'})`,
        )
      }
    }
    setSelectedProductIds((current) => current.filter((id) => !succeededIds.includes(id)))
    setBusyItem(null)
    if (failedNames.length > 0) {
      setToast({
        message: `${succeededIds.length} sản phẩm đã cập nhật; lỗi: ${failedNames.join(', ')}.`,
        type: succeededIds.length > 0 ? 'warning' : 'error',
      })
    } else {
      setToast({
        message: `Đã ${isActive ? 'bật bán' : 'tạm ẩn'} ${succeededIds.length} sản phẩm.`,
        type: 'success',
      })
    }
  }

  return (
    <section>
      {toast && (
        <ToastNotification
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
      <header className="page-heading mb-6 py-1">
        <p className="section-kicker">
          Quản trị hệ thống
        </p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">
          Sản phẩm & danh mục
        </h1>
      </header>

      {errorMessage && (
        <p className="mb-5 rounded-xl bg-red-50 p-4 text-sm text-red-800" role="alert">
          {errorMessage}
        </p>
      )}

      {isLoading ? (
        <div className="space-y-7" aria-busy="true">
          <TableSkeleton columns={4} rows={4} label="Đang tải danh mục" />
          <TableSkeleton columns={5} rows={5} label="Đang tải sản phẩm" />
        </div>
      ) : (
        <div className="space-y-8">
          <section className="grid gap-6 xl:grid-cols-[minmax(18rem,0.8fr)_minmax(0,1.2fr)]">
            <form onSubmit={submitCategory} className="form-panel space-y-4 rounded-2xl bg-white p-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {editingCategoryId ? 'Sửa danh mục' : 'Thêm danh mục'}
                </h2>
                <p className="mt-1 text-sm text-slate-600">Quản lý nhóm sản phẩm đang bán.</p>
              </div>
              <label className="block text-sm font-medium text-slate-700">
                Tên danh mục
                <input
                  required
                  maxLength="100"
                  value={categoryForm.ten_danh_muc}
                  onChange={(event) => setCategoryForm({ ...categoryForm, ten_danh_muc: event.target.value })}
                  className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-3"
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Mô tả
                <textarea
                  maxLength="255"
                  value={categoryForm.mo_ta}
                  onChange={(event) => setCategoryForm({ ...categoryForm, mo_ta: event.target.value })}
                  className="mt-1 min-h-20 w-full rounded-lg border border-slate-300 p-3"
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Trạng thái
                <select
                  value={categoryForm.trang_thai}
                  onChange={(event) => setCategoryForm({ ...categoryForm, trang_thai: event.target.value })}
                  className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3"
                >
                  <option value="dang_ban">Đang hoạt động</option>
                  <option value="ngung_ban">Ngừng hoạt động</option>
                </select>
              </label>
              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={savingCategory}>
                  {savingCategory ? <LoadingSpinner label="Đang lưu danh mục" className="mr-2" /> : null}
                  {savingCategory ? 'Đang lưu...' : editingCategoryId ? 'Lưu danh mục' : 'Tạo danh mục'}
                </Button>
                {editingCategoryId && (
                  <Button variant="secondary" onClick={resetCategoryForm}>Hủy sửa</Button>
                )}
              </div>
            </form>

            <div className="dashboard-panel overflow-x-auto rounded-2xl bg-white">
              <table className="mobile-card-table min-w-full divide-y divide-slate-100 text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Danh mục</th>
                    <th className="px-4 py-3">Sản phẩm</th>
                    <th className="px-4 py-3">Trạng thái</th>
                    <th className="px-4 py-3">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {categories.map((category) => (
                    <tr key={category.id}>
                      <td data-label="Danh mục" className="px-4 py-4 font-semibold text-slate-900">{category.ten_danh_muc}</td>
                      <td data-label="Sản phẩm" className="px-4 py-4 text-slate-600">{category.products_count ?? 0}</td>
                      <td data-label="Trạng thái" className="px-4 py-4">
                        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${category.trang_thai === 'dang_ban' ? 'bg-green-100 text-green-950' : 'bg-slate-200 text-slate-800'}`}>
                          {category.trang_thai === 'dang_ban'
                            ? <CircleCheck size={14} aria-hidden="true" />
                            : <CircleX size={14} aria-hidden="true" />}
                          {category.trang_thai === 'dang_ban' ? 'Đang hoạt động' : 'Ngừng hoạt động'}
                        </span>
                      </td>
                      <td data-label="Thao tác" className="px-4 py-4">
                        <div className="flex gap-2">
                          <Button variant="secondary" onClick={() => editCategory(category)}>Sửa</Button>
                          <Button
                            variant="secondary"
                            onClick={() => deleteCategory(category)}
                            disabled={busyItem !== null}
                          >
                            {busyItem === `category-${category.id}` ? 'Đang xóa...' : 'Xóa'}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {categories.length === 0 && (
                    <tr className="mobile-table-empty"><td colSpan="4" className="px-4 py-8 text-center text-slate-500">Chưa có danh mục.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Quản lý sản phẩm</h2>
                <p className="mt-1 text-sm text-slate-600">Sửa nhanh và thay đổi trạng thái ngay trên danh sách.</p>
              </div>
              <Button
                onClick={() => {
                  setEditingProductId(null)
                  setProductForm(emptyProduct)
                  setProductImage(null)
                  setProductDrawerOpen(true)
                }}
              >
                + Thêm sản phẩm
              </Button>
            </div>
            <div className="dashboard-panel overflow-x-auto rounded-2xl bg-white">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Sản phẩm</h2>
                  <p className="mt-1 text-sm text-slate-600">Bật/tắt trạng thái và sửa nhanh ngay tại danh sách.</p>
                </div>
                {selectedProductIds.length > 0 && (
                  <div className="admin-bulk-toolbar" aria-live="polite">
                    <span className="mr-1 text-sm font-semibold text-slate-800">
                      Đã chọn {selectedProductIds.length}
                    </span>
                    <Button
                      variant="secondary"
                      disabled={busyItem !== null}
                      loading={busyItem === 'bulk-products'}
                      onClick={() => setSelectedProductsStatus(true)}
                    >
                      Bật bán đã chọn
                    </Button>
                    <Button
                      variant="danger"
                      disabled={busyItem !== null}
                      loading={busyItem === 'bulk-products'}
                      onClick={() => setSelectedProductsStatus(false)}
                    >
                      Tạm ẩn đã chọn
                    </Button>
                  </div>
                )}
              </div>
              <table className="mobile-card-table min-w-full divide-y divide-slate-100 text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-3 py-3">
                      <label className="table-select-label" aria-label="Chọn tất cả sản phẩm trên trang">
                        <input
                          type="checkbox"
                          checked={products.length > 0 && products.every((product) => selectedProductIds.includes(product.id))}
                          onChange={(event) => setSelectedProductIds(
                            event.target.checked ? products.map((product) => product.id) : [],
                          )}
                        />
                      </label>
                    </th>
                    <th className="px-4 py-3">Sản phẩm</th>
                    <th className="px-4 py-3">Danh mục</th>
                    <th className="px-4 py-3">Giá</th>
                    <th className="px-4 py-3">Trạng thái</th>
                    <th className="px-4 py-3">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.map((product) => (
                    <tr key={product.id}>
                      <td data-label="Chọn" className="px-3 py-3">
                        <label className="table-select-label" aria-label={`Chọn ${product.ten_san_pham}`}>
                          <input
                            type="checkbox"
                            checked={selectedProductIds.includes(product.id)}
                            onChange={(event) => setSelectedProductIds((current) =>
                              event.target.checked
                                ? [...current, product.id]
                                : current.filter((id) => id !== product.id),
                            )}
                          />
                        </label>
                      </td>
                      <td data-label="Sản phẩm" className="px-4 py-4">
                        <p className="font-semibold text-slate-900">{product.ten_san_pham}</p>
                        {product.hinh_anh_dai_dien && (
                          <a
                            href={product.hinh_anh_dai_dien}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-1 inline-flex min-h-11 items-center rounded-lg px-3 text-xs font-semibold text-green-900 underline hover:bg-green-50"
                          >
                            Xem ảnh
                          </a>
                        )}
                      </td>
                      <td data-label="Danh mục" className="px-4 py-4 text-slate-600">{product.category?.ten_danh_muc ?? '—'}</td>
                      <td data-label="Giá" className="px-4 py-4 text-slate-700">
                        {Number(product.gia_ban).toLocaleString('vi-VN')} đ / {product.don_vi_tinh}
                      </td>
                      <td data-label="Trạng thái" className="px-4 py-4">
                        <div className="grid justify-items-start gap-1">
                          <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${product.trang_thai === 'dang_ban' ? 'bg-green-100 text-green-950' : 'bg-slate-200 text-slate-800'}`}>
                            {product.trang_thai === 'dang_ban'
                            ? <CircleCheck size={14} aria-hidden="true" />
                            : <CircleX size={14} aria-hidden="true" />}
                            {product.trang_thai === 'dang_ban' ? 'Đang bán' : 'Ngừng bán'}
                          </span>
                          <StatusSwitch
                            checked={product.trang_thai === 'dang_ban'}
                            label={`${product.trang_thai === 'dang_ban' ? 'Tạm ẩn' : 'Bật bán'} ${product.ten_san_pham}`}
                            disabled={busyItem !== null}
                            onChange={(isActive) => setProductStatus(product, isActive)}
                          />
                        </div>
                      </td>
                      <td data-label="Thao tác" className="px-4 py-4">
                        <div className="flex flex-wrap gap-2">
                          <Button variant="secondary" onClick={() => editProduct(product)}>Sửa nhanh</Button>
                          <Button
                            variant="danger"
                            onClick={() => deleteProduct(product)}
                            disabled={busyItem !== null}
                          >
                            {busyItem === `product-${product.id}` ? 'Đang xóa...' : 'Xóa'}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {products.length === 0 && (
                    <tr className="mobile-table-empty"><td colSpan="6" className="px-4 py-8 text-center text-slate-500">Chưa có sản phẩm.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
          <AdminProductDrawer
            open={productDrawerOpen}
            onClose={resetProductForm}
            categories={categories}
            productForm={productForm}
            setProductForm={setProductForm}
            productImage={productImage}
            setProductImage={setProductImage}
            editingProductId={editingProductId}
            saving={savingProduct}
            onSubmit={submitProduct}
          />
        </div>
      )}
    </section>
  )
}

export default AdminProductsPage
