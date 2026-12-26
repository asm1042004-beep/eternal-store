import { describe, it, expect, beforeEach } from 'vitest';
import { screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { view, resetMock, state, orders, ADMIN } from './helpers';

const seedOrder = (patch = {}) => {
  const o = {
    _id: 'f'.repeat(24),
    code: 'ET-261226-8F3K',
    status: 'new',
    createdAt: '2026-12-26T10:05:00.000Z',
    customer: { name: 'أحمد صلاح', phone: '01055789537', governorate: 'cairo', governorateAr: 'القاهرة', governorateEn: 'Cairo', address: '٥ شارع الجمهورية، المنير', notes: 'قبل المغرب' },
    items: [
      { productId: 'a'.repeat(24), optionId: 'b'.repeat(24), slug: 'rosemary-oil', image: '', nameAr: 'زيت الروزماري', nameEn: 'Rosemary Oil', size: '60ml', label: '', unitPriceEGP: 170, qty: 2, lineTotalEGP: 340 },
    ],
    subtotalEGP: 340,
    shippingEGP: 60,
    totalEGP: 400,
    ...patch,
  };
  orders.unshift(o);
  return o;
};

beforeEach(() => {
  cleanup(); resetMock();
  localStorage.setItem('eternal_lang', 'en');
  state.admin = true;
});

describe('admin orders', () => {
  it('lists the orders the shop received, with the customer, total and status', async () => {
    seedOrder();
    view('/admin/orders');
    await screen.findByRole('heading', { name: 'Orders' });
    const row = await screen.findByTestId('admin-order-row');
    expect(row.textContent).toContain('ET-261226-8F3K');
    expect(row.textContent).toContain('أحمد صلاح');
    expect(row.textContent).toContain('01055789537');
    expect(row.textContent).toContain('400');
    expect(row.textContent).toContain('New');
  });

  it('opens one order: items, delivery fee, address and the customer’s WhatsApp', async () => {
    const o = seedOrder();
    view(`/admin/orders/${o._id}`);
    await screen.findByRole('heading', { name: 'ET-261226-8F3K' });
    expect(screen.getByText('Rosemary Oil')).toBeTruthy();
    expect(screen.getByText(/2 × 170 EGP/)).toBeTruthy();
    expect(screen.getAllByText(/Cairo/).length).toBeGreaterThan(0);
    expect(screen.getByText('٥ شارع الجمهورية، المنير')).toBeTruthy();
    expect(screen.getByText('قبل المغرب')).toBeTruthy();
    const wa = screen.getByRole('link', { name: /WhatsApp the customer/ });
    expect(wa.href).toContain('wa.me/201055789537');
  });

  it('moves an order through its statuses', async () => {
    const o = seedOrder();
    view(`/admin/orders/${o._id}`);
    await screen.findByRole('heading', { name: 'ET-261226-8F3K' });
    fireEvent.change(screen.getByLabelText('Order status'), { target: { value: 'confirmed' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await screen.findByText('Order status updated.');
    await waitFor(() => expect(orders[0].status).toBe('confirmed'));
  });

  it('a failed status change says so and leaves the order as it was', async () => {
    const o = seedOrder();
    view(`/admin/orders/${o._id}`);
    await screen.findByRole('heading', { name: 'ET-261226-8F3K' });
    state.statusFail = true;
    fireEvent.change(screen.getByLabelText('Order status'), { target: { value: 'shipped' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await screen.findByText('Could not update the status.');
    expect(orders[0].status).toBe('new');
  });

  it('filters by status and shows the counts', async () => {
    seedOrder();
    seedOrder({ _id: 'e'.repeat(24), code: 'ET-261226-9AAA', status: 'delivered' });
    view('/admin/orders');
    await screen.findByRole('heading', { name: 'Orders' });
    await screen.findAllByTestId('admin-order-row');
    fireEvent.click(screen.getByRole('button', { name: /Delivered/ }));
    await waitFor(() => expect(screen.getAllByTestId('admin-order-row')).toHaveLength(1));
    expect(screen.getByTestId('admin-order-row').textContent).toContain('ET-261226-9AAA');
  });

  it('an empty shop says so instead of showing an empty table', async () => {
    view('/admin/orders');
    await screen.findByText('No orders yet.');
  });

  it('is behind the admin login', async () => {
    state.admin = false;
    seedOrder();
    view('/admin/orders');
    await screen.findByRole('heading', { name: 'Admin sign in' });
  });

  it('asks before deleting an order, then removes it', async () => {
    seedOrder();
    view('/admin/orders');
    await screen.findByText('ET-261226-8F3K');

    fireEvent.click(screen.getByRole('button', { name: 'Delete ET-261226-8F3K' }));
    // nothing is deleted until the confirmation is accepted
    expect(orders).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Confirm delete' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(orders).toHaveLength(1);

    fireEvent.click(screen.getByRole('button', { name: 'Delete ET-261226-8F3K' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm delete' }));
    await waitFor(() => expect(orders).toHaveLength(0));
    await screen.findByText('Order deleted.');
  });
});
