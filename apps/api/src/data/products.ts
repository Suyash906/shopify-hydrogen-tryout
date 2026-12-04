/**
 * Mock product catalogue served by `/api/products`.
 *
 * Fixtures are TypeScript rather than JSON so the compiler checks them against
 * the shared `Product` type. `makeProduct` fills in variants, prices and images.
 */
import type { Product } from '@hydrogen-tryout/types';
import { makeProduct, type ProductSeed } from './factory';

const SIZES = { name: 'Size', values: ['S', 'M', 'L', 'XL'] };

const seeds: ProductSeed[] = [
  {
    handle: 'classic-tee',
    title: 'Classic Tee',
    description: 'A soft, everyday cotton T-shirt with a relaxed fit.',
    vendor: 'Basics Co.',
    price: 24,
    options: [SIZES, { name: 'Color', values: ['Black', 'White'] }],
    soldOut: ['XL'],
    tags: ['apparel', 'tops'],
  },
  {
    handle: 'everyday-hoodie',
    title: 'Everyday Hoodie',
    description: 'Midweight fleece hoodie with a kangaroo pocket.',
    vendor: 'Basics Co.',
    price: 58,
    options: [SIZES, { name: 'Color', values: ['Grey', 'Navy'] }],
    surcharges: { XL: 4 },
    tags: ['apparel', 'tops'],
  },
  {
    handle: 'canvas-sneakers',
    title: 'Canvas Sneakers',
    description: 'Low-top canvas sneakers with a vulcanised rubber sole.',
    vendor: 'Stride',
    price: 70,
    compareAtPrice: 90,
    options: [{ name: 'Size', values: ['7', '8', '9', '10', '11'] }],
    soldOut: ['11'],
    tags: ['footwear', 'sale'],
  },
  {
    handle: 'wool-beanie',
    title: 'Wool Beanie',
    description: 'Ribbed merino wool beanie that keeps you warm without the itch.',
    vendor: 'Northern Knit',
    price: 28,
    options: [{ name: 'Color', values: ['Charcoal', 'Mustard', 'Forest'] }],
    tags: ['accessories', 'winter'],
  },
  {
    handle: 'aviator-sunglasses',
    title: 'Aviator Sunglasses',
    description: 'Polarised lenses in a lightweight metal frame.',
    vendor: 'Sunline',
    price: 95,
    compareAtPrice: 120,
    tags: ['accessories', 'summer', 'sale'],
  },
  {
    handle: 'canvas-tote',
    title: 'Canvas Tote',
    description: 'Heavy-duty canvas tote bag with an inner zip pocket.',
    vendor: 'Carry Goods',
    price: 32,
    tags: ['accessories', 'bags'],
  },
  {
    handle: 'denim-jacket',
    title: 'Denim Jacket',
    description: 'Classic trucker jacket in rigid indigo denim.',
    vendor: 'Basics Co.',
    price: 110,
    options: [SIZES],
    surcharges: { XL: 10 },
    tags: ['apparel', 'outerwear'],
  },
  {
    handle: 'enamel-mug',
    title: 'Enamel Camp Mug',
    description: 'Chip-resistant enamel mug for coffee at home or on the trail.',
    vendor: 'Carry Goods',
    price: 18,
    // Fully sold out (its only variant is out of stock), to exercise the
    // storefront's "sold out" states.
    options: [{ name: 'Color', values: ['Cream'] }],
    soldOut: ['Cream'],
    tags: ['home'],
  },
];

/** Every product in the mock catalogue, in display order. */
export const products: Product[] = seeds.map(makeProduct);
