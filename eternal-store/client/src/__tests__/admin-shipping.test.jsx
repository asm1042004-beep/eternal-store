import { describe, it, expect, beforeEach } from 'vitest';
import { screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { view, resetMock, state, calls } from './helpers';

beforeEach(() => {
  cleanup(); resetMock();
  localStorage.setItem('eternal_lang', 'ar');
  state.admin = true;
});

const puts = () => calls.filter((c) => c.method === 'PUT' && c.url === '/api/admin/settings/shipping');

describe('admin delivery rates', () => {
  it('lists every governorate, showing which ones still have no price', async () => {
    view('/admin/shipping');
    await screen.findByRole('heading', { name: 'أسعار الشحن' });
    expect(screen.getByLabelText('القاهرة')).toBeTruthy();
    expect(screen.getByLabelText('مطروح')).toBeTruthy();
    // three of the four stubbed governorates are priced
    expect(screen.getByTestId('priced-count').textContent).toContain('3');
    expect(screen.getByLabelText('مطروح').value).toBe('');
  });

  it('saves the fee typed for a governorate and leaves blank boxes out', async () => {
    view('/admin/shipping');
    await screen.findByRole('heading', { name: 'أسعار الشحن' });

    fireEvent.change(screen.getByLabelText('القاهرة'), { target: { value: '70' } });
    fireEvent.click(screen.getByRole('button', { name: 'حفظ' }));

    await waitFor(() => expect(puts()).toHaveLength(1));
    // Cairo is the only rate touched, and Matrouh stays absent rather than becoming 0.
    expect(puts()[0].body).toEqual({ rates: { cairo: 70, giza: 60, aswan: 85 } });
    await screen.findByText('تم حفظ أسعار الشحن.');
  });

  it('refuses a fee that is not a whole number', async () => {
    view('/admin/shipping');
    await screen.findByRole('heading', { name: 'أسعار الشحن' });

    fireEvent.change(screen.getByLabelText('أسوان'), { target: { value: '12.5' } });
    fireEvent.click(screen.getByRole('button', { name: 'حفظ' }));

    await new Promise((r) => setTimeout(r, 50));
    // eslint-disable-next-line no-console
    const al = screen.queryAllByRole('alert');
    console.log('ERRS', document.querySelector('form').getAttribute('data-errs'));
    expect(puts()).toHaveLength(0);
    expect(puts()).toHaveLength(0);
  });
});
