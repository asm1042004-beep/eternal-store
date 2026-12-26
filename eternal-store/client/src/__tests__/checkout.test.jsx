import { describe, it, expect, beforeEach, vi } from 'vitest';
import { screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { view, resetMock, state, calls, storedCart, seedCart, line, orders, bySlug } from './helpers';

let opened;
beforeEach(() => {
  cleanup(); resetMock();
  opened = vi.fn(() => ({ opener: {} }));
  window.open = opened;
});

const waText = () => decodeURIComponent(opened.mock.calls[0][0].split('?text=')[1]);
const orderCalls = () => calls.filter((c) => c.url === '/api/orders' && c.method === 'POST');

const fill = (patch = {}) => {
  const v = {
    name: 'أحمد صلاح',
    phone: '01055789537',
    governorate: 'cairo',
    address: '٥ شارع الجمهورية، المنير، مشتول السوق',
    notes: '',
    ...patch,
  };
  fireEvent.change(screen.getByLabelText('الاسم بالكامل'), { target: { value: v.name } });
  fireEvent.change(screen.getByLabelText('رقم الموبايل'), { target: { value: v.phone } });
  fireEvent.change(screen.getByLabelText('المحافظة'), { target: { value: v.governorate } });
  fireEvent.change(screen.getByLabelText('العنوان بالتفصيل'), { target: { value: v.address } });
  if (v.notes) fireEvent.change(screen.getByLabelText('ملاحظات (اختياري)'), { target: { value: v.notes } });
};

const ready = () => screen.findByRole('button', { name: /مراجعة الطلب/ });

describe('checkout', () => {
  it('empty cart shows the empty state instead of a form', async () => {
    view('/checkout');
    await screen.findByText('السلة فاضية');
    expect(screen.queryByLabelText('الاسم بالكامل')).toBeNull();
  });

  it('shows the delivery fee of the chosen governorate in the review, before anything is sent', async () => {
    seedCart([line('rosemary-oil', '60ml', 2)]);
    view('/checkout');
    await ready();
    fill();
    fireEvent.click(screen.getByRole('button', { name: /مراجعة الطلب/ }));

    await screen.findByText('راجع طلبك قبل التأكيد');
    expect(screen.getByTestId('checkout-total').textContent).toContain('400'); // 340 + 60 Cairo
    expect(screen.getByText(/الشحن إلى القاهرة/)).toBeTruthy();
    expect(orderCalls()).toHaveLength(0);
    expect(opened).not.toHaveBeenCalled();
  });

  it('the fee follows the governorate (Aswan costs more than Cairo)', async () => {
    seedCart([line('rosemary-oil', '60ml', 2)]);
    view('/checkout');
    await ready();
    fill({ governorate: 'aswan' });
    fireEvent.click(screen.getByRole('button', { name: /مراجعة الطلب/ }));
    await screen.findByText('راجع طلبك قبل التأكيد');
    expect(screen.getByTestId('checkout-total').textContent).toContain('425'); // 340 + 85
  });

  it('confirms: records the order, opens WhatsApp with everything, shows the order number, empties the cart', async () => {
    seedCart([line('rosemary-oil', '60ml', 2), line('argan-oil', '30ml', 1)]);
    view('/checkout');
    await ready();
    fill({ notes: 'يا ريت قبل المغرب' });
    fireEvent.click(screen.getByRole('button', { name: /مراجعة الطلب/ }));
    await screen.findByText('راجع طلبك قبل التأكيد');

    fireEvent.click(screen.getByRole('button', { name: /تأكيد الطلب/ }));
    await waitFor(() => expect(opened).toHaveBeenCalledTimes(1));

    const sent = orderCalls()[0].body;
    expect(sent.customer).toMatchObject({ name: 'أحمد صلاح', phone: '01055789537', governorate: 'cairo', notes: 'يا ريت قبل المغرب' });
    expect(sent.items).toEqual([
      { productId: bySlug('rosemary-oil')._id, optionId: bySlug('rosemary-oil').options[1]._id, qty: 2, size: '60ml' },
      { productId: bySlug('argan-oil')._id, optionId: bySlug('argan-oil').options[0]._id, qty: 1, size: '30ml' },
    ]);
    expect(sent.lang).toBe('ar');
    expect(orders).toHaveLength(1);

    expect(opened.mock.calls[0][0]).toMatch(/^https:\/\/wa\.me\/201556777696\?text=/);
    const text = waText();
    expect(text).toContain(`أهلًا Eternal، عندي طلب جديد (رقم الطلب: ${orders[0].code}):`);
    expect(text).toContain('1. زيت الروزماري (60ml)');
    expect(text).toContain('2 × 170 EGP = 340 EGP');
    expect(text).toContain('2. زيت الأرجان المغربي (30ml)');
    expect(text).toContain('1 × 150 EGP = 150 EGP');
    expect(text).toContain('الإجمالي الفرعي: 490 EGP');
    expect(text).toContain('الشحن (القاهرة): 60 EGP');
    expect(text).toContain('الإجمالي: 550 EGP');
    expect(text).toContain('الاسم: أحمد صلاح');
    expect(text).toContain('الموبايل: 01055789537');
    expect(text).toContain('المحافظة: القاهرة');
    expect(text).toContain('العنوان: ٥ شارع الجمهورية، المنير، مشتول السوق');
    expect(text).toContain('ملاحظات: يا ريت قبل المغرب');

    await screen.findByText('تم تسجيل طلبك');
    expect(screen.getByText(orders[0].code)).toBeTruthy();
    expect(storedCart()).toEqual([]);
  });

  it('the message follows the site language (English)', async () => {
    seedCart([line('rosemary-oil', '30ml', 1)]);
    view('/checkout');
    await ready();
    fireEvent.click(screen.getByRole('button', { name: 'English' }));
    await screen.findByLabelText('Full name');
    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Ahmed Salah' } });
    fireEvent.change(screen.getByLabelText('Mobile number'), { target: { value: '01055789537' } });
    fireEvent.change(screen.getByLabelText('Governorate'), { target: { value: 'giza' } });
    fireEvent.change(screen.getByLabelText('Full address'), { target: { value: '5 El-Gomhoreya St, El-Monir' } });
    fireEvent.click(screen.getByRole('button', { name: /Review order/ }));
    await screen.findByText('Check your order before confirming');
    fireEvent.click(screen.getByRole('button', { name: /Confirm order/ }));
    await waitFor(() => expect(opened).toHaveBeenCalled());

    const text = waText();
    expect(text).toContain('Hello Eternal, I have a new order');
    expect(text).toContain('1. Rosemary Oil (30ml)');
    expect(text).toContain('Subtotal: 120 EGP');
    expect(text).toContain('Delivery (Giza): 60 EGP');
    expect(text).toContain('Total: 180 EGP');
    expect(text).toContain('Name: Ahmed Salah');
    expect(orderCalls()[0].body.lang).toBe('en');
  });

  it('a missing name, a bad mobile and a short address stop the review step', async () => {
    seedCart([line('rosemary-oil', '30ml', 1)]);
    view('/checkout');
    await ready();
    fireEvent.click(screen.getByRole('button', { name: /مراجعة الطلب/ }));
    await screen.findByText('اكتب الاسم بالكامل.');
    expect(screen.getByText('رقم موبايل مصري يبدأ بـ 010 أو 011 أو 012 أو 015.')).toBeTruthy();
    expect(screen.getByText('اختر المحافظة.')).toBeTruthy();
    expect(screen.getByText('اكتب العنوان بالتفصيل (١٠ حروف على الأقل).')).toBeTruthy();
    expect(screen.queryByText('راجع طلبك قبل التأكيد')).toBeNull();

    fill({ phone: '12345', address: 'بيت' });
    fireEvent.click(screen.getByRole('button', { name: /مراجعة الطلب/ }));
    await screen.findByText('رقم موبايل مصري يبدأ بـ 010 أو 011 أو 012 أو 015.');
    expect(orderCalls()).toHaveLength(0);
  });

  it('a +20 mobile number is accepted and stored as 01…', async () => {
    seedCart([line('rosemary-oil', '30ml', 1)]);
    view('/checkout');
    await ready();
    fill({ phone: '+20 105 578 9537' });
    fireEvent.click(screen.getByRole('button', { name: /مراجعة الطلب/ }));
    await screen.findByText('راجع طلبك قبل التأكيد');
    fireEvent.click(screen.getByRole('button', { name: /تأكيد الطلب/ }));
    await waitFor(() => expect(orderCalls()).toHaveLength(1));
    expect(orderCalls()[0].body.customer.phone).toBe('01055789537');
  });

  it('if the cart changed on the server, nothing is recorded and the shopper is sent back to the cart', async () => {
    seedCart([line('rosemary-oil', '30ml', 1)]);
    view('/checkout');
    await ready();
    fill();
    fireEvent.click(screen.getByRole('button', { name: /مراجعة الطلب/ }));
    await screen.findByText('راجع طلبك قبل التأكيد');
    state.cartChanged = true;
    fireEvent.click(screen.getByRole('button', { name: /تأكيد الطلب/ }));
    await screen.findByText(/الأسعار أو التوفر اتغيروا/);
    expect(opened).not.toHaveBeenCalled();
    expect(orders).toHaveLength(0);
    expect(storedCart()).toHaveLength(1); // cart untouched
  });

  it('a failed order shows an error and keeps the cart', async () => {
    seedCart([line('rosemary-oil', '30ml', 1)]);
    view('/checkout');
    await ready();
    fill();
    fireEvent.click(screen.getByRole('button', { name: /مراجعة الطلب/ }));
    await screen.findByText('راجع طلبك قبل التأكيد');
    state.orderFail = true;
    fireEvent.click(screen.getByRole('button', { name: /تأكيد الطلب/ }));
    await screen.findByText('تعذّر تسجيل الطلب. حاول مرة أخرى.');
    expect(opened).not.toHaveBeenCalled();
    expect(storedCart()).toHaveLength(1);
  });

  it('the details survive a reload (draft)', async () => {
    seedCart([line('rosemary-oil', '30ml', 1)]);
    view('/checkout');
    await ready();
    fill();
    await waitFor(() => expect(JSON.parse(localStorage.getItem('eternal_checkout_v1')).phone).toBe('01055789537'));
    cleanup();
    view('/checkout');
    await ready();
    expect(screen.getByLabelText('رقم الموبايل').value).toBe('01055789537');
  });
});
