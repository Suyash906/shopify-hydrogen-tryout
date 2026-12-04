/**
 * Unit tests for `app/lib/cart.ts`: parsing cart forms (`parseCartIntent`)
 * and optimistic updates (`applyPendingIntents`). Plain Jest; no rendering.
 */
import {describe, expect, it} from '@jest/globals';
import type {Cart, CartLine} from '@hydrogen-tryout/types';
import {applyPendingIntents, parseCartIntent} from '~/lib/cart';
import {usd} from './fixtures';

/**
 * Builds `FormData` from plain fields.
 *
 * @param fields - Field names and values.
 * @returns The form data.
 */
function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
}

/**
 * Builds a cart line.
 *
 * @param id - Line id.
 * @param merchandiseId - Variant id.
 * @param quantity - Units.
 * @param price - Unit price, e.g. `"24.00"`.
 * @returns A `CartLine`.
 */
function line(
  id: string,
  merchandiseId: string,
  quantity: number,
  price: string,
): CartLine {
  return {
    id,
    quantity,
    merchandise: {
      id: merchandiseId,
      title: 'Default',
      price: usd(price),
      compareAtPrice: null,
      availableForSale: true,
      selectedOptions: [],
      image: null,
      product: {id: 'p', handle: 'thing', title: 'Thing'},
    },
    cost: {
      totalAmount: usd((Number(price) * quantity).toFixed(2)),
    },
  };
}

/** A cart with 2 × $24 tee and 1 × $95 sunglasses (subtotal $143). */
function sampleCart(): Cart {
  return {
    id: 'cart-1',
    updatedAt: '2026-01-01T00:00:00.000Z',
    lines: [line('l1', 'tee', 2, '24.00'), line('l2', 'shades', 1, '95.00')],
    totalQuantity: 3,
    cost: {subtotalAmount: usd('143.00')},
  };
}

describe('parseCartIntent', () => {
  it('parses an add, defaulting the quantity to 1', () => {
    expect(parseCartIntent(form({intent: 'add', merchandiseId: 'v1'}))).toEqual(
      {type: 'add', merchandiseId: 'v1', quantity: 1},
    );
    expect(
      parseCartIntent(
        form({intent: 'add', merchandiseId: 'v1', quantity: '3'}),
      ),
    ).toEqual({type: 'add', merchandiseId: 'v1', quantity: 3});
  });

  it('parses an update', () => {
    expect(
      parseCartIntent(form({intent: 'update', lineId: 'l1', quantity: '0'})),
    ).toEqual({type: 'update', lineId: 'l1', quantity: 0});
  });

  it('parses a remove', () => {
    expect(parseCartIntent(form({intent: 'remove', lineId: 'l1'}))).toEqual({
      type: 'remove',
      lineId: 'l1',
    });
  });

  it.each([
    ['an unknown intent', {intent: 'explode'}],
    ['no intent', {merchandiseId: 'v1'}],
    ['an add without merchandiseId', {intent: 'add'}],
    ['an update without quantity', {intent: 'update', lineId: 'l1'}],
    [
      'an update with a non-numeric quantity',
      {intent: 'update', lineId: 'l1', quantity: 'lots'},
    ],
    ['a remove without lineId', {intent: 'remove'}],
  ])('returns null for %s', (_label, fields) => {
    expect(parseCartIntent(form(fields))).toBeNull();
  });
});

describe('applyPendingIntents', () => {
  it('returns the cart unchanged when nothing is pending', () => {
    const cart = sampleCart();
    expect(applyPendingIntents(cart, [])).toBe(cart);
  });

  it('updates a quantity and recomputes line and cart totals', () => {
    const result = applyPendingIntents(sampleCart(), [
      {type: 'update', lineId: 'l1', quantity: 5},
    ])!;

    expect(result.lines[0]?.quantity).toBe(5);
    expect(result.lines[0]?.cost.totalAmount.amount).toBe('120.00');
    expect(result.totalQuantity).toBe(6);
    expect(result.cost.subtotalAmount.amount).toBe('215.00');
  });

  it('drops a line updated to 0 or removed', () => {
    const updated = applyPendingIntents(sampleCart(), [
      {type: 'update', lineId: 'l1', quantity: 0},
    ])!;
    const removed = applyPendingIntents(sampleCart(), [
      {type: 'remove', lineId: 'l2'},
    ])!;

    expect(updated.lines.map((l) => l.id)).toEqual(['l2']);
    expect(updated.cost.subtotalAmount.amount).toBe('95.00');
    expect(removed.lines.map((l) => l.id)).toEqual(['l1']);
    expect(removed.totalQuantity).toBe(2);
  });

  it('grows the existing line when adding a variant already in the cart', () => {
    const result = applyPendingIntents(sampleCart(), [
      {type: 'add', merchandiseId: 'shades', quantity: 2},
    ])!;
    expect(result.lines[1]?.quantity).toBe(3);
    expect(result.cost.subtotalAmount.amount).toBe('333.00');
  });

  it('only bumps the count when adding a new variant', () => {
    const result = applyPendingIntents(sampleCart(), [
      {type: 'add', merchandiseId: 'new-variant', quantity: 1},
    ])!;
    expect(result.lines).toHaveLength(2);
    expect(result.totalQuantity).toBe(4);
    // The new line's price isn't known yet, so the subtotal is unchanged.
    expect(result.cost.subtotalAmount.amount).toBe('143.00');
  });

  it('builds a placeholder cart when adding without a cart', () => {
    const result = applyPendingIntents(null, [
      {type: 'add', merchandiseId: 'v1', quantity: 2},
    ]);
    expect(result?.totalQuantity).toBe(2);
    expect(result?.lines).toEqual([]);
  });

  it('applies several pending changes in order', () => {
    const result = applyPendingIntents(sampleCart(), [
      {type: 'update', lineId: 'l1', quantity: 1},
      {type: 'remove', lineId: 'l2'},
    ])!;
    expect(result.totalQuantity).toBe(1);
    expect(result.cost.subtotalAmount.amount).toBe('24.00');
  });

  it('ignores changes to lines that are no longer in the cart', () => {
    const result = applyPendingIntents(sampleCart(), [
      {type: 'update', lineId: 'gone', quantity: 4},
    ])!;
    expect(result.totalQuantity).toBe(3);
  });
});
