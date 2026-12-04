/**
 * Component: product image gallery with a main image and clickable thumbnails.
 */
import {useEffect, useState} from 'react';
import type {Image} from '@hydrogen-tryout/types';

/**
 * Shows one large image and a row of thumbnails to switch between them.
 *
 * The selected index is client-side state (`useState`): switching images
 * doesn't need the server. The server-rendered HTML shows the first image, so
 * the page looks right before JavaScript loads.
 *
 * @param props.images - Images in display order. Renders nothing when empty.
 * @param props.title - Product title, used as alt text when an image has none.
 */
export function ProductGallery({
  images,
  title,
}: {
  images: Image[];
  title: string;
}) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  // The same component instance is reused when navigating between products,
  // so reset to the first image whenever the image list changes.
  const firstImageId = images[0]?.id;
  useEffect(() => {
    setSelectedIndex(0);
  }, [firstImageId]);

  const selected = images[selectedIndex] ?? images[0];
  if (!selected) return null;

  return (
    <div className="product-gallery">
      <div className="product-image">
        <img
          src={selected.url}
          alt={selected.altText ?? title}
          width={selected.width}
          height={selected.height}
        />
      </div>

      {images.length > 1 && (
        <ul className="product-gallery-thumbs" aria-label="Product images">
          {images.map((image, index) => (
            <li key={image.id}>
              <button
                type="button"
                className="product-gallery-thumb"
                aria-label={`Show image ${index + 1} of ${images.length}`}
                aria-pressed={index === selectedIndex}
                onClick={() => setSelectedIndex(index)}
              >
                <img
                  src={image.url}
                  alt=""
                  width={80}
                  height={80}
                  loading="lazy"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
