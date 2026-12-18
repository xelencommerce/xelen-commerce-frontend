import { useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { productGallery } from '../../data/store-assets';
export function ProductGallery({
  available,
  name,
}: {
  available: boolean;
  name: string;
}) {
  const [index, setIndex] = useState(0);
  return (
    <section className="dashboard-card ps-gallery" aria-label="Product images">
      {available ? (
        <>
          <img
            className="ps-gallery-main"
            src={productGallery[index]!.image}
            alt={name + ' · ' + productGallery[index]!.label}
          />
          <div
            className="ps-gallery-thumbnails"
            role="group"
            aria-label="Product photo views"
          >
            {productGallery.map((image, i) => (
              <button
                key={image.label}
                type="button"
                aria-label={image.label}
                aria-pressed={i === index}
                onClick={() => setIndex(i)}
              >
                <img src={image.thumbnail} alt="" />
              </button>
            ))}
          </div>
        </>
      ) : (
        <div className="ps-image-empty">
          <ImageIcon size={40} />
          <p>No product image supplied for this sample.</p>
        </div>
      )}
    </section>
  );
}
