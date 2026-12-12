import { describe, it, expect, beforeEach } from 'vitest';
import { screen, fireEvent, cleanup } from '@testing-library/react';
import { view, resetMock, state, calls } from './helpers';

beforeEach(() => { cleanup(); resetMock(); });

describe('storefront', () => {
  it('home: Arabic RTL by default, hero, shelves, featured, best sellers', async () => {
    view('/');
    await screen.findByRole('heading', { level: 1, name: /زيوت طبيعية/ });
    expect(document.documentElement.dir).toBe('rtl');
    expect(screen.getAllByText('الزيوت الطبيعية').length).toBeGreaterThan(0);
    expect(screen.getByText('منتجات مختارة')).toBeTruthy();
    expect(screen.getByText('الأكثر طلبًا')).toBeTruthy();
    expect(document.querySelectorAll('img[loading="lazy"]').length).toBeGreaterThan(5);
  });

  it('language toggle flips to LTR English and persists', async () => {
    view('/');
    await screen.findByRole('heading', { level: 1 });
    fireEvent.click(screen.getByRole('button', { name: 'English' }));
    await screen.findByRole('heading', { level: 1, name: /Natural oils/ });
    expect(document.documentElement.dir).toBe('ltr');
    expect(localStorage.getItem('eternal_lang')).toBe('en');
  });

  it('home shows error state with retry', async () => {
    state.failProducts = true;
    view('/');
    await screen.findByRole('alert');
    state.failProducts = false;
    fireEvent.click(screen.getByRole('button', { name: 'إعادة المحاولة' }));
    await screen.findByRole('heading', { level: 1 });
  });

  it('shop: URL query drives filters and sort', async () => {
    view('/shop?category=natural-oils&sort=price-desc&min=100');
    await screen.findByText('3 منتج');
    const last = calls.map((c) => c.url).filter((u) => u.startsWith('/api/products?')).pop();
    expect(last).toContain('category=natural-oils');
    expect(last).toContain('sort=price-desc');
    expect(last).toContain('minPrice=100');
    expect(screen.getByLabelText('الترتيب').value).toBe('price-desc');
  });

  it('shop: search is debounced into the URL-driven request; empty state + clear', async () => {
    view('/shop');
    await screen.findByText('20 منتج');
    fireEvent.change(screen.getByLabelText('بحث'), { target: { value: 'zzzz' } });
    await screen.findByText('لا توجد منتجات بهذه الاختيارات', {}, { timeout: 2000 });
    expect(calls.map((c) => c.url).filter((u) => u.startsWith('/api/products?')).pop()).toContain('search=zzzz');
    fireEvent.click(screen.getAllByRole('button', { name: 'مسح الفلاتر' })[0]);
    await screen.findByText('20 منتج');
    expect(screen.getByLabelText('بحث').value).toBe('');
  });

  it('shop: category chip sets filter, pagination appears for 20 items', async () => {
    view('/shop');
    await screen.findByText('20 منتج');
    expect(screen.getByText('صفحة 1 من 2')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'العناية بالشعر' }));
    await screen.findByText('2 منتج');
  });

  it('product: label, size options switch price, ingredients fallback, related, WhatsApp', async () => {
    view('/product/rosemary-oil');
    await screen.findByRole('heading', { level: 1, name: 'زيت الروزماري' });
    expect(screen.getAllByText('المكوّن الأساسي').length).toBeGreaterThan(0);
    expect(screen.getByRole('radio', { name: /60ml/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: /60ml/ }));
    expect(document.querySelector('p.text-2xl').textContent).toContain('170');
    expect(screen.getByText('متوفر')).toBeTruthy();
    expect(screen.getByText('منتجات قريبة')).toBeTruthy();
    expect(screen.getByRole('link', { name: /اسأل عن المنتج/ }).href).toContain('wa.me/201055789537');
  });

  it('product: out of stock + missing ingredient list + not found', async () => {
    view('/product/castor-oil');
    await screen.findAllByText('غير متوفر حاليًا');
    cleanup();
    view('/product/amrita-hair-blend-fullness');
    await screen.findByText(/لم تُضف قائمة المكوّنات/);
    cleanup();
    view('/product/nope');
    await screen.findByText('المنتج غير موجود');
  });

  it('about + contact render; contact shows local WhatsApp number', async () => {
    view('/about');
    await screen.findByRole('heading', { level: 1, name: 'عن Eternal' });
    cleanup();
    view('/contact');
    await screen.findByText('01055789537');
  });
});
