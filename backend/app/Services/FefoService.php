<?php

namespace App\Services;

use App\Exceptions\InsufficientStockException;
use App\Models\Batch;
use App\Models\Order;
use App\Models\OrderDetail;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use InvalidArgumentException;
use Symfony\Component\HttpKernel\Exception\HttpException;

class FefoService
{
    public function approveAndAllocateOrder(
        int $orderId,
        ?int $approverId,
        string $approvedStatus = 'da_xac_nhan',
    ): Order {
        if (! in_array($approvedStatus, ['da_xac_nhan', 'da_thanh_toan'], true)) {
            throw new InvalidArgumentException('Trạng thái duyệt đơn không hợp lệ.');
        }

        return DB::transaction(function () use ($orderId, $approverId, $approvedStatus): Order {
            $order = Order::query()->lockForUpdate()->findOrFail($orderId);

            if ($order->trang_thai !== 'cho_duyet') {
                throw new HttpException(409, 'Chỉ đơn hàng đang chờ duyệt mới được xác nhận.');
            }

            $details = $order->details()->lockForUpdate()->get();
            if ($details->isEmpty()) {
                throw ValidationException::withMessages([
                    'order' => ['Đơn hàng chưa có sản phẩm.'],
                ]);
            }

            foreach ($details as $detail) {
                if ($detail->batch_id !== null) {
                    throw new HttpException(409, 'Đơn hàng đã được phân bổ lô hàng.');
                }

                $allocations = $this->deduct((int) $detail->product_id, (string) $detail->so_luong);
                foreach ($allocations as $index => $allocation) {
                    if ($index === 0) {
                        $detail->batch_id = $allocation['batch_id'];
                        $detail->so_luong = $allocation['so_luong'];
                        $detail->save();

                        continue;
                    }

                    OrderDetail::query()->create([
                        'order_id' => $order->getKey(),
                        'product_id' => $detail->product_id,
                        'batch_id' => $allocation['batch_id'],
                        'so_luong' => $allocation['so_luong'],
                        'don_gia' => $detail->don_gia,
                    ]);
                }
            }

            $order->trang_thai = $approvedStatus;
            $order->nguoi_duyet_id = $approverId;
            $order->ngay_duyet = now();
            $order->save();

            return $order->load('details.product', 'details.batch');
        });
    }

    public function ensureSufficientStock(int $productId, int|float|string $quantity): void
    {
        $requestedUnits = $this->toMinorUnits($quantity);
        if ($requestedUnits <= 0) {
            throw new InvalidArgumentException('Số lượng cần kiểm tra phải lớn hơn 0.');
        }

        $batches = $this->availableBatchesQuery($productId)->lockForUpdate()->get();
        $availableUnits = $batches->sum(
            fn (Batch $batch): int => $this->toMinorUnits((string) $batch->so_luong_ton),
        );

        if ($availableUnits < $requestedUnits) {
            throw new InsufficientStockException;
        }
    }

    public function restoreOrderAllocations(Order $order): void
    {
        DB::transaction(function () use ($order): void {
            $details = $order->details()
                ->whereNotNull('batch_id')
                ->lockForUpdate()
                ->get();

            if ($details->isEmpty()) {
                return;
            }

            $today = now()->toDateString();

            foreach ($details as $detail) {
                $batch = Batch::query()->lockForUpdate()->findOrFail($detail->batch_id);
                $currentUnits = $this->toMinorUnits((string) $batch->so_luong_ton);
                $restoredUnits = $this->toMinorUnits((string) $detail->so_luong);
                $newUnits = $currentUnits + $restoredUnits;

                $batch->so_luong_ton = $this->fromMinorUnits($newUnits);
                if ($batch->trang_thai === 'het_hang' && $newUnits > 0) {
                    $expiryDate = $batch->ngay_het_han?->toDateString();
                    $batch->trang_thai = ($expiryDate === null || $expiryDate >= $today)
                        ? 'con_hang'
                        : 'het_han';
                }

                $batch->save();
            }
        });
    }

    /**
     * @return list<array{batch_id: int, so_luong: string}>
     */
    public function deduct(int $productId, int|float|string $quantity): array
    {
        $requestedUnits = $this->toMinorUnits($quantity);

        if ($requestedUnits <= 0) {
            throw new InvalidArgumentException('Số lượng cần xuất phải lớn hơn 0.');
        }

        return DB::transaction(function () use ($productId, $requestedUnits): array {
            $batches = $this->availableBatchesQuery($productId)
                ->lockForUpdate()
                ->get();

            $availableUnits = $batches->sum(
                fn (Batch $batch): int => $this->toMinorUnits((string) $batch->so_luong_ton),
            );

            if ($availableUnits < $requestedUnits) {
                throw new InsufficientStockException;
            }

            $remainingUnits = $requestedUnits;
            $allocations = [];

            foreach ($batches as $batch) {
                if ($remainingUnits === 0) {
                    break;
                }

                $batchUnits = $this->toMinorUnits((string) $batch->so_luong_ton);
                $allocatedUnits = min($batchUnits, $remainingUnits);
                $remainingUnits -= $allocatedUnits;
                $batch->so_luong_ton = $this->fromMinorUnits($batchUnits - $allocatedUnits);

                if ($batchUnits === $allocatedUnits) {
                    $batch->trang_thai = 'het_hang';
                }

                $batch->save();
                $allocations[] = [
                    'batch_id' => (int) $batch->getKey(),
                    'so_luong' => $this->fromMinorUnits($allocatedUnits),
                ];
            }

            return $allocations;
        });
    }

    private function availableBatchesQuery(int $productId): Builder
    {
        $query = Batch::query()
            ->where('product_id', $productId)
            ->where('trang_thai', 'con_hang')
            ->where('so_luong_ton', '>', 0);

        $driver = DB::connection()->getDriverName();
        if (in_array($driver, ['mysql', 'mariadb'], true)) {
            $query->whereRaw('ngay_het_han >= CURDATE()');
        } else {
            $query->whereDate('ngay_het_han', '>=', now()->toDateString());
        }

        return $query
            ->orderBy('ngay_het_han')
            ->orderBy('ngay_thu_hoach');
    }

    private function toMinorUnits(int|float|string $quantity): int
    {
        if (! is_numeric($quantity)) {
            throw new InvalidArgumentException('Số lượng phải là một giá trị số hợp lệ.');
        }

        $normalized = is_float($quantity)
            ? rtrim(rtrim(sprintf('%.8F', $quantity), '0'), '.')
            : (string) $quantity;

        if (preg_match('/^\d+(?:\.\d{1,2})?$/D', $normalized) !== 1) {
            throw new InvalidArgumentException('Số lượng chỉ được có tối đa hai chữ số thập phân.');
        }

        [$whole, $fraction] = array_pad(explode('.', $normalized, 2), 2, '');

        return ((int) $whole * 100) + (int) str_pad($fraction, 2, '0');
    }

    private function fromMinorUnits(int $units): string
    {
        return sprintf('%d.%02d', intdiv($units, 100), $units % 100);
    }
}
