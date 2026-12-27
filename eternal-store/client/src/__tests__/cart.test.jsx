import { describe, it, expect, beforeEach, vi } from 'vitest';
import { screen, fireEvent, cleanup, within, waitFor } from '@testing-library/react';
import { view, resetMock, state, calls, storedCart, seedCart, line, bySlug } from './helpers';

beforeEach(() => {
  cleanup(); resetMock();
  window.open = vi.fn(() => ({ opener: {} }));
});

const badge = () => screen.queryByTestId('cart-count')?.textContent;
const validations = () => calls.filter((c) => c.url === '/api/products/validate-cart');
const ROSE = () => bySlug('rosemary-oil');

describe('adding to cart', () => {
  it('card add button stores only ids, option, qty and seen price, and updates the badge', async () => {
    view('/shop');
    const scrub = await screen.findAllByRole('button', { name: 'أضف للسلة' });
    fireEvent.click(scrub[0]);
    expect(badge()).toBe('1');
    const [item] = storedCart();
    expect(Object.keys(item).sort()).toEqual(['optionId', 'price', 'productId', 'qty', 'size']);
    expect(item.qty).toBe(1);
  });

  it('multi-size products send you to pick a size instead of guessing one', async () => {
    view('/shop?category=natural-oils');
    await screen.findByText('11 منتج');
    expect(screen.getAllByRole('link', { name: 'اختر الحجم' })).toHaveLength(9); // castor is out of stock, argan has one size
  });

  it('out-of-stock cannot be added (card and detail page)', async () => {
    view('/shop?category=natural-oils');
    await screen.findByText('11 منتج');
    const disabled = screen.getAllByRole('button', { name: 'غير متوفر حاليًا' });
    expect(disabled).toHaveLength(1);
    expect(disabled[0].disabled).toBe(true);
    fireEvent.click(disabled[0]);
    expect(storedCart()).toEqual([]);
    cleanup();
    view('/product/castor-oil');
    const btn = await screen.findAllByRole('button', { name: 'غير متوفر حاليًا' });
    expect(btn[0].disabled).toBe(true);
  });

  it('detail page: chosen size is what gets added; adding again raises the quantity', async () => {
    view('/product/rosemary-oil');
    await screen.findByRole('heading', { level: 1, name: 'زيت الروزماري' });
    fireEvent.click(screen.getByRole('radio', { name: /60ml/ }));
    const add = screen.getAllByRole('button', { name: 'أضف للسلة' })[0];
    fireEvent.click(add);
    const o60 = ROSE().options.find((o) => o.size === '60ml');
    expect(storedCart()).toEqual([{ productId: ROSE()._id, optionId: o60._id, qty: 1, size: '60ml', price: 170 }]);
    fireEvent.click(screen.getAllByRole('button', { name: /أضف للسلة|أُضيف للسلة/ })[0]);
    expect(storedCart()[0].qty).toBe(2);
    expect(badge()).toBe('2');
  });

  it('detail page: the quantity picked is what lands in the cart', async () => {
    view('/product/rosemary-oil');
    await screen.findByRole('heading', { level: 1, name: 'زيت الروزماري' });
    const plus = screen.getAllByRole('button', { name: 'زيادة الكمية' })[0];
    fireEvent.click(plus);
    fireEvent.click(plus);
    expect(screen.getByTestId('product-qty').textContent).toBe('3');
    fireEvent.click(screen.getAllByRole('button', { name: 'أضف للسلة' })[0]);
    expect(storedCart()[0].qty).toBe(3);
    expect(badge()).toBe('3');
  });

  it('cart survives a reload; corrupted storage is ignored', async () => {
    seedCart([line('rosemary-oil', '30ml', 3)]);
    view('/');
    await screen.findByRole('heading', { level: 1 });
    expect(badge()).toBe('3');
    cleanup();
    localStorage.setItem('eternal_cart_v1', '{not json');
    view('/');
    await screen.findByRole('heading', { level: 1 });
    expect(badge()).toBeUndefined();
  });
});

describe('cart page', () => {
  it('empty state', async () => {
    view('/cart');
    await screen.findByText('السلة فاضية');
  });

  it('shows live prices, totals, quantity edits, removal and clear', async () => {
    seedCart([line('rosemary-oil', '60ml', 2), line('argan-oil', '30ml', 1)]);
    view('/cart');
    await screen.findAllByTestId('cart-row');
    expect(screen.getByTestId('cart-total').textContent).toContain('490'); // 2*170 + 150
    fireEvent.click(screen.getAllByRole('button', { name: 'زيادة الكمية' })[0]);
    expect(screen.getByTestId('cart-total').textContent).toContain('660');
    expect(storedCart()[0].qty).toBe(3);
    fireEvent.click(screen.getAllByRole('button', { name: 'تقليل الكمية' })[0]);
    fireEvent.click(screen.getAllByRole('button', { name: 'تقليل الكمية' })[0]);
    expect(screen.getAllByRole('button', { name: 'تقليل الكمية' })[0].disabled).toBe(true); // min 1
    fireEvent.click(screen.getAllByRole('button', { name: 'إزالة' })[0]);
    await waitFor(() => expect(screen.getAllByTestId('cart-row')).toHaveLength(1));
    expect(screen.getByTestId('cart-total').textContent).toContain('150');
    fireEvent.click(screen.getByRole('button', { name: 'تفريغ السلة' }));
    await screen.findByText('السلة فاضية');
    expect(storedCart()).toEqual([]);
  });

  it('load error shows retry', async () => {
    seedCart([line('rosemary-oil', '30ml')]);
    state.failValidate = true;
    view('/cart');
    await screen.findByRole('alert');
    state.failValidate = false;
    fireEvent.click(screen.getByRole('button', { name: 'إعادة المحاولة' }));
    await screen.findAllByTestId('cart-row');
  });

  it('a size option re-created by the admin still resolves by size instead of showing unavailable', async () => {
    seedCart([{ ...line('rosemary-oil', '60ml', 1, 170), optionId: 'f'.repeat(24) }]);
    view('/cart');
    await screen.findAllByTestId('cart-row');
    expect(screen.queryByText(/لم يعد متاحًا/)).toBeNull();
    expect(screen.getByRole('link', { name: /متابعة الطلب/ })).toBeTruthy();
  });

  it('price moved since the item was added: the notice appears once and the cart shows the new price', async () => {
    seedCart([line('rosemary-oil', '30ml', 1, 100)]);
    view('/cart');
    await screen.findByText(/تم تحديث الأسعار/);
    expect(storedCart()[0].price).toBe(120); // remembered, so the notice appears once
  });

  it('an unavailable item blocks the order until it is removed', async () => {
    seedCart([line('castor-oil', '30ml'), line('argan-oil', '30ml')]);
    view('/cart');
    await screen.findAllByTestId('cart-row');
    expect(screen.getByRole('button', { name: /متابعة الطلب/ }).disabled).toBe(true);
    expect(screen.getByText(/احذف المنتجات غير المتاحة/)).toBeTruthy();
    fireEvent.click(within(screen.getAllByTestId('cart-row')[0]).getByRole('button', { name: 'إزالة' }));
    await waitFor(() => expect(screen.getByRole('link', { name: /متابعة الطلب/ })).toBeTruthy());
  });

  it('a product deleted from the shop is dropped from the cart, with a notice', async () => {
    seedCart([line('rosemary-oil', '30ml'), line('castor-oil', '30ml')]);
    state.gone.add('castor-oil');
    view('/cart');
    await screen.findByText(/لم يعد موجودًا في المتجر/);
    expect(screen.getAllByTestId('cart-row')).toHaveLength(1);
    expect(storedCart().map((i) => i.productId)).toEqual([ROSE()._id]);
    expect(screen.getByTestId('cart-total').textContent).toContain('120');
    expect(screen.getByRole('link', { name: /متابعة الطلب/ })).toBeTruthy();
  });

  it('rechecks prices with the server when the cart opens', async () => {
    seedCart([line('rosemary-oil', '60ml', 2)]);
    view('/cart');
    await screen.findAllByTestId('cart-row');
    expect(validations().length).toBeGreaterThan(0);
    expect(validations().pop().body.items[0]).toEqual({ productId: ROSE()._id, optionId: ROSE().options[1]._id, qty: 2, size: '60ml' });
  });
});
