import { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import cartApi from '../api/cartApi.js'

function useStorefrontCart(user) {
  const [items, setItems] = useState([])
  const [loadedUserId, setLoadedUserId] = useState(null)
  const [busyProductIds, setBusyProductIds] = useState(() => new Set())
  const [toast, setToast] = useState(null)
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    if (user?.role !== 'customer') return undefined

    const controller = new AbortController()
    cartApi.getCart({ signal: controller.signal })
      .then((response) => {
        if (!controller.signal.aborted) {
          setItems(response.data.data)
          setLoadedUserId(user.id)
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setLoadedUserId(user.id)
          setToast({
            message: error.response?.data?.message ?? 'Không tải được số lượng trong giỏ hàng.',
            type: 'error',
          })
        }
      })

    return () => controller.abort()
  }, [user?.id, user?.role])

  const changeQuantity = useCallback(async (product, delta) => {
    if (user?.role !== 'customer') {
      if (!user) {
        navigate('/login', {
          state: { from: { pathname: location.pathname } },
        })
      } else {
        setToast({ message: 'Giỏ hàng chỉ dành cho tài khoản khách hàng.', type: 'warning' })
      }
      return
    }

    const available = (product.batches ?? []).reduce(
      (total, batch) => total + Number(batch.so_luong_kha_dung ?? batch.so_luong_ton ?? 0),
      0,
    )
    const currentItem = items.find((item) => Number(item.product_id) === Number(product.id))
    const currentQuantity = Number(currentItem?.so_luong ?? 0)
    const step = available < 1 ? 0.1 : 1
    const nextQuantity = Number((currentQuantity + delta * step).toFixed(2))

    if (nextQuantity > available) {
      setToast({ message: 'Đã đạt số lượng tồn kho hiện có.', type: 'warning' })
      return
    }

    setBusyProductIds((current) => new Set(current).add(product.id))
    try {
      if (nextQuantity <= 0) {
        await cartApi.removeItem(currentItem.id)
        setItems((current) => current.filter((item) => item.id !== currentItem.id))
      } else if (currentItem) {
        const response = await cartApi.updateItem(currentItem.id, {
          so_luong: nextQuantity,
        })
        setItems((current) => current.map((item) =>
          item.id === currentItem.id ? response.data.data : item,
        ))
      } else {
        const response = await cartApi.addItem({
          product_id: product.id,
          so_luong: step,
        })
        setItems((current) => [...current, response.data.data])
      }
      setToast({
        message: nextQuantity <= 0
          ? 'Đã xóa sản phẩm khỏi giỏ hàng.'
          : currentItem ? 'Đã cập nhật số lượng trong giỏ hàng.' : 'Đã thêm sản phẩm vào giỏ hàng.',
        type: 'success',
      })
      window.dispatchEvent(new Event('cart:updated'))
    } catch (error) {
      const validationMessage = Object.values(error.response?.data?.errors ?? {})
        .flat()
        .find(Boolean)
      setToast({
        message: validationMessage ?? error.response?.data?.message ?? 'Không cập nhật được giỏ hàng.',
        type: 'error',
      })
    } finally {
      setBusyProductIds((current) => {
        const next = new Set(current)
        next.delete(product.id)
        return next
      })
    }
  }, [items, location.pathname, navigate, user])

  return {
    items: user?.role === 'customer' && loadedUserId === user.id ? items : [],
    isLoading: user?.role === 'customer' && loadedUserId !== user.id,
    busyProductIds,
    toast,
    dismissToast: () => setToast(null),
    changeQuantity,
  }
}

export default useStorefrontCart
