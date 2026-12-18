import { Button } from '@/components/ui/Button';
import { ProductGallery } from './ProductGallery';
import { StoreCard, StoreFacts } from './StorePrimitives';
import { StoreBadge } from './StoreBadge';
import { StoreHistory } from './StoreHistory';
import { PaymentKpis } from '../payments/PaymentKpis';
import { productDetailKpis } from '../../data/products-store';
import { useStore } from '../../lib/store-context';
import { productDescription } from '../../data/store-details';
import { paymentMoney } from '../../lib/payments';
import { storeDate } from '../../lib/products-store';
import type { StoreRow } from '../../types/products-store';
export function ProductDetails({
  row,
  variant,
  onVariant,
}: {
  row: StoreRow;
  variant: string;
  onVariant: (variant: string) => void;
}) {
  const { stock } = useStore();
  const inventory = row.kind === 'inventory';
  const known = row.isReference && row.id === 'WBH-001';
  const unavailable = inventory && known && variant !== 'Black';
  const values = inventory
    ? [
        {
          title: 'Current Stock',
          value: row.stock?.toLocaleString('en-US') ?? '—',
          tag: '-8',
          direction: 'down' as const,
          tone: 'negative' as const,
          description: '8 fewer since last audit',
        },
        {
          title: 'Reserved Stock',
          value: row.reserved?.toLocaleString('en-US') ?? '—',
          tag: '+4',
          direction: 'up' as const,
          tone: 'positive' as const,
          description: 'Held by 7 open orders',
        },
        {
          title: 'Available Stock',
          value: row.available?.toLocaleString('en-US') ?? '—',
          tag: '-12',
          direction: 'down' as const,
          tone: 'negative' as const,
          description: '12 fewer than last week',
        },
        {
          title: 'Stock Value',
          value: known
            ? paymentMoney((row.stock ?? 0) * 8900).replace('.00', '')
            : '—',
          tag: '-3.2%',
          direction: 'down' as const,
          tone: 'negative' as const,
          description: known
            ? 'At $89.00 unit price'
            : 'Unit valuation not supplied',
        },
      ]
    : productDetailKpis;
  const kpis =
    known && !unavailable
      ? inventory && stock[row.id]
        ? values.map((item) => ({
            title: item.title,
            value: item.value,
            description:
              item.title === 'Stock Value'
                ? 'At $89.00 unit price'
                : 'Local sample adjustment',
          }))
        : values
      : values.map((item) => ({
          title: item.title,
          value: inventory && !unavailable ? item.value : '—',
          description: 'Reference comparison not supplied',
        }));
  return (
    <>
      <PaymentKpis items={kpis} />
      <div className="ps-product-detail-grid">
        <ProductGallery available={known} name={row.title} />
        <StoreCard
          title="About"
          aside={
            <StoreBadge status={unavailable ? 'Unavailable' : row.status} />
          }
        >
          <StoreFacts
            columns
            rows={[
              ['Product name', row.title],
              [
                'SKU',
                known && inventory
                  ? variant === 'Black'
                    ? 'WBH-001-BLK'
                    : '—'
                  : (row.sku ?? '—'),
              ],
            ]}
          />
          {inventory ? (
            <>
              <div className="ps-variants">
                <p>Variant</p>
                {known ? (
                  <div role="group" aria-label="Inventory variant">
                    {['Black', 'White', 'Gray', 'Blue', 'Orange'].map(
                      (color) => (
                        <Button
                          key={color}
                          className={
                            'ap-button' +
                            (variant === color ? ' ap-primary' : '')
                          }
                          variant="secondary"
                          aria-pressed={variant === color}
                          onClick={() => onVariant(color)}
                        >
                          {color}
                        </Button>
                      ),
                    )}
                  </div>
                ) : (
                  <p>{row.variant}</p>
                )}
              </div>
              {unavailable ? (
                <p className="ps-inline-empty">
                  No stock reference was supplied for {variant}. Select Black to
                  review and adjust the supplied sample.
                </p>
              ) : (
                <StoreFacts
                  columns
                  rows={[
                    [
                      'Current stock',
                      (row.stock ?? 0).toLocaleString('en-US') + ' units',
                    ],
                    [
                      'Reserved stock',
                      (row.reserved ?? 0).toLocaleString('en-US') + ' units',
                    ],
                    [
                      'Available stock',
                      (row.available ?? 0).toLocaleString('en-US') + ' units',
                    ],
                    ['Reorder point', known ? '50 units' : '—'],
                    ['Warehouse', row.warehouse ?? '—'],
                    ['Last restocked', known ? 'Aug 28, 2027' : '—'],
                  ]}
                />
              )}
            </>
          ) : (
            <>
              <StoreFacts
                columns
                rows={[
                  [
                    'Category',
                    known ? 'Product / Electronics' : (row.category ?? '—'),
                  ],
                  [
                    'Current price',
                    row.amountCents === undefined
                      ? '—'
                      : paymentMoney(row.amountCents),
                  ],
                  [
                    'Date created',
                    known ? 'Jul 15, 2027' : storeDate(row.date),
                  ],
                  ['Last updated', known ? 'Sep 02, 2027' : '—'],
                  [
                    'Stock level',
                    row.stock === undefined
                      ? '—'
                      : row.stock.toLocaleString('en-US') + ' units',
                  ],
                  ['Share link', row.shareLink ?? '—'],
                ]}
              />
              <div className="ps-description">
                <p>Product description</p>
                <p>
                  {known
                    ? productDescription
                    : 'No additional product description supplied for this sample.'}
                </p>
              </div>
            </>
          )}
        </StoreCard>
      </div>
      {!unavailable && <StoreHistory row={row} known={known} />}
    </>
  );
}
