import { useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { storeSection } from '../lib/products-store';
import { StoreCustomerProfile } from '../components/products/StoreCustomerProfile';
import { StoreReturnDetails } from '../components/products/StoreReturnDetails';
import { StoreListWorkspace } from '../components/products/StoreListWorkspace';
import { StoreDetailWorkspace } from '../components/products/StoreDetailWorkspace';
export function ProductsStorePage() {
  const { productId, inventoryId, orderId, returnId, storeCustomerId } =
    useParams();
  const [params] = useSearchParams();
  const section = storeCustomerId
    ? 'customers'
    : returnId
      ? 'returns'
      : inventoryId
        ? 'inventory'
        : orderId
          ? 'orders'
          : productId
            ? 'catalogue'
            : storeSection(params.get('tab'));
  const id = productId ?? inventoryId ?? orderId ?? returnId ?? storeCustomerId;
  useEffect(() => {
    const previous = document.title;
    document.title =
      (id ? 'Store record' : 'Products & Store') + ' | Xelen Commerce';
    return () => {
      document.title = previous;
    };
  }, [id]);
  if (returnId) return <StoreReturnDetails key={returnId} id={returnId} />;
  if (storeCustomerId)
    return <StoreCustomerProfile key={storeCustomerId} id={storeCustomerId} />;
  return id && section !== 'returns' && section !== 'customers' ? (
    <StoreDetailWorkspace section={section} id={id} />
  ) : (
    <StoreListWorkspace key={section} section={section} />
  );
}
