/**
 * Unit tests for `app/components/product/ProductGallery.tsx`, rendered with Enzyme
 * `mount` so clicks update the component's state.
 */
import {describe, expect, it} from '@jest/globals';
import {mount} from 'enzyme';
import type {Image} from '@hydrogen-tryout/types';
import {ProductGallery} from '~/components/product/ProductGallery';

/**
 * Builds a test image.
 *
 * @param n - Number used in the id, URL and alt text.
 * @param altText - Alt text; pass `null` to test the fallback.
 * @returns An `Image`.
 */
function image(n: number, altText: string | null = `Photo ${n}`): Image {
  return {
    id: `image-${n}`,
    url: `https://example.com/${n}.jpg`,
    altText,
    width: 800,
    height: 800,
  };
}

/**
 * The large image's `src` attribute.
 *
 * @param wrapper - A mounted gallery.
 * @returns The URL of the main image.
 */
function mainSrc(wrapper: ReturnType<typeof mount>) {
  return wrapper.find('.product-image img').prop('src');
}

describe('<ProductGallery>', () => {
  it('renders nothing without images', () => {
    expect(mount(<ProductGallery images={[]} title="Tee" />).html()).toBeNull();
  });

  it('shows a single image without thumbnails', () => {
    const wrapper = mount(<ProductGallery images={[image(1)]} title="Tee" />);

    expect(mainSrc(wrapper)).toBe('https://example.com/1.jpg');
    expect(wrapper.find('.product-gallery-thumbs').exists()).toBe(false);
  });

  it('falls back to the title for alt text', () => {
    const wrapper = mount(
      <ProductGallery images={[image(1, null)]} title="Tee" />,
    );
    expect(wrapper.find('.product-image img').prop('alt')).toBe('Tee');
  });

  it('starts on the first image and switches when a thumbnail is clicked', () => {
    const wrapper = mount(
      <ProductGallery images={[image(1), image(2), image(3)]} title="Tee" />,
    );
    const thumbs = () => wrapper.find('button.product-gallery-thumb');

    expect(thumbs()).toHaveLength(3);
    expect(mainSrc(wrapper)).toBe('https://example.com/1.jpg');
    expect(thumbs().at(0).prop('aria-pressed')).toBe(true);

    thumbs().at(2).simulate('click');

    expect(mainSrc(wrapper)).toBe('https://example.com/3.jpg');
    expect(thumbs().at(0).prop('aria-pressed')).toBe(false);
    expect(thumbs().at(2).prop('aria-pressed')).toBe(true);
  });

  it('labels thumbnails for screen readers', () => {
    const wrapper = mount(
      <ProductGallery images={[image(1), image(2)]} title="Tee" />,
    );
    expect(
      wrapper.find('button.product-gallery-thumb').at(1).prop('aria-label'),
    ).toBe('Show image 2 of 2');
  });

  it('resets to the first image when the product changes', () => {
    const wrapper = mount(
      <ProductGallery images={[image(1), image(2)]} title="Tee" />,
    );
    wrapper.find('button.product-gallery-thumb').at(1).simulate('click');
    expect(mainSrc(wrapper)).toBe('https://example.com/2.jpg');

    // Same component instance, new product (as when navigating between products).
    wrapper.setProps({images: [image(7), image(8)], title: 'Hoodie'});
    wrapper.update();

    expect(mainSrc(wrapper)).toBe('https://example.com/7.jpg');
  });
});
