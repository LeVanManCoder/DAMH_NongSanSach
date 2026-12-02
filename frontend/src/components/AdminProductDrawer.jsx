import Button from './Button.jsx'
import SlideOver from './SlideOver.jsx'

function AdminProductDrawer({
  open,
  onClose,
  categories,
  productForm,
  setProductForm,
  productImage,
  setProductImage,
  editingProductId,
  saving,
  onSubmit,
}) {
  return (
    <SlideOver
      open={open}
      title={editingProductId ? 'Sửa nhanh sản phẩm' : 'Thêm sản phẩm'}
      description="Thông tin sẽ được lưu qua API quản trị hiện có."
      onClose={onClose}
    >
      <form onSubmit={onSubmit} className="grid gap-4">
        <label className="block text-sm font-semibold text-slate-700">
          Tên sản phẩm
          <input
            required
            maxLength="150"
            value={productForm.ten_san_pham}
            onChange={(event) => setProductForm((current) => ({ ...current, ten_san_pham: event.target.value }))}
            className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-3"
          />
        </label>
        <label className="block text-sm font-semibold text-slate-700">
          Danh mục
          <select
            required
            value={productForm.category_id}
            onChange={(event) => setProductForm((current) => ({ ...current, category_id: event.target.value }))}
            className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3"
          >
            <option value="">Chọn danh mục</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>{category.ten_danh_muc}</option>
            ))}
          </select>
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold text-slate-700">
            Giá bán (đ)
            <input
              required
              type="number"
              min="0"
              step="1"
              value={productForm.gia_ban}
              onChange={(event) => setProductForm((current) => ({ ...current, gia_ban: event.target.value }))}
              className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-3"
            />
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            Đơn vị tính
            <input
              required
              maxLength="20"
              value={productForm.don_vi_tinh}
              onChange={(event) => setProductForm((current) => ({ ...current, don_vi_tinh: event.target.value }))}
              className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-3"
            />
          </label>
        </div>
        <label className="block text-sm font-semibold text-slate-700">
          Trạng thái bán
          <select
            value={productForm.trang_thai}
            onChange={(event) => setProductForm((current) => ({ ...current, trang_thai: event.target.value }))}
            className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3"
          >
            <option value="dang_ban">Đang bán</option>
            <option value="ngung_ban">Ngừng bán</option>
          </select>
        </label>
        <label className="block text-sm font-semibold text-slate-700">
          Mô tả
          <textarea
            value={productForm.mo_ta}
            onChange={(event) => setProductForm((current) => ({ ...current, mo_ta: event.target.value }))}
            className="mt-1 min-h-24 w-full rounded-lg border border-slate-300 p-3"
          />
        </label>
        <label className="block text-sm font-semibold text-slate-700">
          Ảnh sản phẩm (JPG, PNG, WEBP tối đa 5 MB)
          <input
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            onChange={(event) => setProductImage(event.target.files?.[0] ?? null)}
            className="mt-1 block min-h-11 w-full rounded-lg border border-slate-300 p-2 text-sm"
          />
          {productImage && (
            <span className="mt-1 block text-xs font-medium text-green-800" role="status">
              Đã chọn: {productImage.name}
            </span>
          )}
        </label>
        <div className="flex flex-wrap gap-2 border-t border-slate-200 pt-4">
          <Button type="submit" loading={saving}>
            {saving ? 'Đang lưu...' : editingProductId ? 'Lưu thay đổi' : 'Tạo sản phẩm'}
          </Button>
          <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>
            Đóng
          </Button>
        </div>
      </form>
    </SlideOver>
  )
}

export default AdminProductDrawer
