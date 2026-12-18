import { useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { storeSection } from '../lib/products-store';
import { StoreListWorkspace } from '../components/products/StoreListWorkspace';
import { StoreDetailWorkspace } from '../components/products/StoreDetailWorkspace';
export function ProductsStorePage() {
  const { productId, inventoryId, orderId } = useParams();
  const [params] = useSearchParams();
  const section = inventoryId
    ? 'inventory'
    : orderId
      ? 'orders'
      : productId
        ? 'catalogue'
        : storeSection(params.get('tab'));
  const id = productId ?? inventoryId ?? orderId;
  useEffect(() => {
    const previous = document.title;
    document.title =
      (id ? 'Store record' : 'Products & Store') + ' | Xelen Commerce';
    return () => {
      document.title = previous;
    };
  }, [id]);
  return id && section !== 'returns' ? (
    <StoreDetailWorkspace section={section} id={id} />
  ) : (
    <StoreListWorkspace key={section} section={section} />
  );
}
