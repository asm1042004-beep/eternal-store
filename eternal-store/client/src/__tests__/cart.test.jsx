import { describe, it, expect, beforeEach, vi } from 'vitest';
import { screen, fireEvent, cleanup, within, waitFor } from '@testing-library/react';
import { view, resetMock, state, calls, storedCart, seedCart, line, bySlug } from './helpers';
import { buildOrderMessage } from '../utils/orderMessage';

let opened;
beforeEach(() => {
  cleanup(); resetMock();
  opened = vi.fn(() => ({ opener: {} }));
  window.open = opened;
});

const badge = () => screen.queryByTestId('cart-count')?.textContent;
const validations = () => calls.filter((c) => c.url === '/api/products/validate-cart');
const waText = () => decodeURIComponent(opened.mock.calls[0][0].split('?text=')[1]);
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
    fireEvent.click(screen.getByRole('button', { name: 'اطلب عبر واتساب' }));
    await waitFor(() => expect(opened).toHaveBeenCalledTimes(1));
    expect(waText()).toContain('1. زيت الروزماري (60ml)');
    expect(waText()).toContain('1 × 170 EGP = 170 EGP');
  });

  it('item already out of stock blocks ordering until removed', async () => {
    seedCart([line('castor-oil', '30ml'), line('argan-oil', '30ml')]);
    view('/cart');
    await screen.findAllByTestId('cart-row');
    const order = screen.getByRole('button', { name: 'اطلب عبر واتساب' });
    expect(order.disabled).toBe(true);
    expect(screen.getByText(/احذف المنتجات غير المتاحة/)).toBeTruthy();
    fireEvent.click(within(screen.getAllByTestId('cart-row')[0]).getByRole('button', { name: 'إزالة' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'اطلب عبر واتساب' }).disabled).toBe(false));
    fireEvent.click(screen.getByRole('button', { name: 'اطلب عبر واتساب' }));
    await waitFor(() => expect(opened).toHaveBeenCalled());
  });
});

describe('ordering via WhatsApp', () => {
  it('rechecks with the server, then opens a prefilled message (Arabic)', async () => {
    seedCart([line('rosemary-oil', '60ml', 2), line('argan-oil', '30ml', 1)]);
    view('/cart');
    await screen.findAllByTestId('cart-row');
    const before = validations().length;
    fireEvent.click(screen.getByRole('button', { name: 'اطلب عبر واتساب' }));
    await waitFor(() => expect(opened).toHaveBeenCalledTimes(1));
    expect(validations().length).toBe(before + 1);
    expect(validations().pop().body.items[0]).toEqual({ productId: ROSE()._id, optionId: ROSE().options[1]._id, qty: 2, size: '60ml' });
    expect(opened.mock.calls[0][0]).toMatch(/^https:\/\/wa\.me\/201556777696\?text=/);
    const text = waText();
    expect(text).toContain('أهلًا Eternal');
    expect(text).toContain('1. زيت الروزماري (60ml)');
    expect(text).toContain('2 × 170 EGP = 340 EGP');
    expect(text).toContain('2. زيت الأرجان المغربي (30ml)');
    expect(text).toContain('الإجمالي: 490 EGP');
    expect(screen.getByText(/لو واتساب مفتحش/)).toBeTruthy(); // fallback link
  });

  it('message follows the active language (English)', async () => {
    seedCart([line('rosemary-oil', '30ml', 1)]);
    view('/cart');
    await screen.findAllByTestId('cart-row');
    fireEvent.click(screen.getByRole('button', { name: 'English' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Order via WhatsApp' }));
    await waitFor(() => expect(opened).toHaveBeenCalled());
    const text = waText();
    expect(text).toContain('Hello Eternal');
    expect(text).toContain('1. Rosemary Oil (30ml)');
    expect(text).toContain('Total: 120 EGP');
  });

  it('price changed on the server: shows it, does NOT open WhatsApp, second press sends new price', async () => {
    seedCart([line('rosemary-oil', '60ml', 2)]);
    view('/cart');
    await screen.findAllByTestId('cart-row');
    state.price[ROSE().options[1]._id] = 190;
    fireEvent.click(screen.getByRole('button', { name: 'اطلب عبر واتساب' }));
    await screen.findByText(/لم يُرسل الطلب بعد/);
    expect(opened).not.toHaveBeenCalled();
    expect(screen.getByRole('alert').textContent).toContain('من 170 إلى 190');
    expect(screen.getByTestId('cart-total').textContent).toContain('380');
    fireEvent.click(screen.getByRole('button', { name: 'اطلب عبر واتساب' }));
    await waitFor(() => expect(opened).toHaveBeenCalledTimes(1));
    expect(waText()).toContain('2 × 190 EGP = 380 EGP');
  });

  it('price already changed since the item was added: notice on load, no WhatsApp', async () => {
    seedCart([line('rosemary-oil', '30ml', 1, 100)]);
    view('/cart');
    await screen.findByText(/تم تحديث الأسعار/);
    expect(opened).not.toHaveBeenCalled();
    expect(storedCart()[0].price).toBe(120); // remembered, so the notice appears once
  });

  it('item goes out of stock before ordering: blocked, nothing opened', async () => {
    seedCart([line('rosemary-oil', '30ml', 1), line('argan-oil', '30ml', 1)]);
    view('/cart');
    await screen.findAllByTestId('cart-row');
    state.stock['argan-oil'] = false;
    fireEvent.click(screen.getByRole('button', { name: 'اطلب عبر واتساب' }));
    await screen.findByText(/احذف المنتجات غير المتاحة/);
    expect(opened).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'اطلب عبر واتساب' }).disabled).toBe(true);
  });

  it('product deleted on the server is treated as unavailable', async () => {
    seedCart([line('rosemary-oil', '30ml', 1)]);
    view('/cart');
    await screen.findAllByTestId('cart-row');
    state.gone.add('rosemary-oil');
    fireEvent.click(screen.getByRole('button', { name: 'اطلب عبر واتساب' }));
    expect((await screen.findAllByText('منتج لم يعد متاحًا')).length).toBeGreaterThan(0);
    expect(opened).not.toHaveBeenCalled();
  });

  it('if the recheck fails, WhatsApp is not opened', async () => {
    seedCart([line('rosemary-oil', '30ml', 1)]);
    view('/cart');
    await screen.findAllByTestId('cart-row');
    state.failValidate = true;
    fireEvent.click(screen.getByRole('button', { name: 'اطلب عبر واتساب' }));
    await screen.findByText('تعذّر التحقق من السلة. حاول مرة أخرى.');
    expect(opened).not.toHaveBeenCalled();
  });
});

describe('buildOrderMessage', () => {
  const s = { hello: 'Hi', total: 'Total', bye: 'Thanks', currency: 'EGP' };
  it('omits the size when there is none and sums the total', () => {
    const msg = buildOrderMessage({ lang: 'en', s, items: [
      { nameEn: 'Coconut Body Scrub', nameAr: 'x', size: '', priceEGP: 50, qty: 3 },
      { nameEn: 'Moroccan Argan Oil', nameAr: 'y', size: '30ml', priceEGP: 150, qty: 1 },
    ] });
    expect(msg).toBe('Hi\n\n1. Coconut Body Scrub\n   3 × 50 EGP = 150 EGP\n2. Moroccan Argan Oil (30ml)\n   1 × 150 EGP = 150 EGP\n\nTotal: 300 EGP\n\nThanks');
  });
});
