import { describe, it, expect, beforeEach } from 'vitest';
import { screen, fireEvent, cleanup, within, waitFor } from '@testing-library/react';
import { view, resetMock, state, calls, products, cats, bySlug, ADMIN } from './helpers';

beforeEach(() => {
  cleanup(); resetMock();
  localStorage.setItem('eternal_lang', 'en');
});

const typeInto = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const writes = (method, prefix) => calls.filter((c) => c.method === method && c.url.startsWith(prefix));
const rowFor = (name) => screen.getAllByTestId('admin-product-row').find((r) => r.textContent.includes(name));
const png = (name = 'a.png', type = 'image/png', size) => {
  const f = new File(['x'], name, { type });
  if (size) Object.defineProperty(f, 'size', { value: size });
  return f;
};
const pick = (files) => fireEvent.change(document.getElementById('f-upload'), { target: { files } });
const login = async () => {
  state.admin = true;
};

describe('admin auth', () => {
  it('redirects to login when there is no session', async () => {
    view('/admin/products');
    await screen.findByRole('heading', { name: 'Admin sign in' });
  });

  it('validates the form, rejects bad credentials, then signs in', async () => {
    view('/admin');
    await screen.findByRole('heading', { name: 'Admin sign in' });
    typeInto('Email', 'not-an-email');
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Enter a valid email address.')).toBeTruthy();
    expect(screen.getByText('Enter your password.')).toBeTruthy();
    expect(calls.some((c) => c.url === '/api/auth/login')).toBe(false);

    typeInto('Email', ADMIN.email);
    typeInto('Password', 'wrong');
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await screen.findByText('Wrong email or password.');

    typeInto('Password', ADMIN.password);
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await screen.findByRole('heading', { name: 'Orders' }); // the panel opens on today's orders
    fireEvent.click(screen.getByRole('link', { name: 'Products' }));
    await screen.findAllByTestId('admin-product-row');
  });

  it('shows the rate-limit message', async () => {
    state.loginStatus = 429;
    view('/admin/login');
    typeInto('Email', ADMIN.email);
    typeInto('Password', 'x');
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await screen.findByText('Too many attempts. Try again in 15 minutes.');
  });

  it('logged-in visitors skip the login page; sign out returns to it', async () => {
    await login();
    view('/admin/login');
    await screen.findByRole('heading', { name: 'Orders' });
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    await screen.findByRole('heading', { name: 'Admin sign in' });
  });

  it('an expired session during an action sends you back to login', async () => {
    await login();
    view('/admin/products');
    await screen.findAllByTestId('admin-product-row');
    state.expire = true;
    fireEvent.click(within(rowFor('Moroccan Argan Oil')).getByRole('switch', { name: 'In stock' }));
    await screen.findByRole('heading', { name: 'Admin sign in' });
  });
});

describe('admin products list', () => {
  beforeEach(login);

  it('lists all products and filters by name', async () => {
    view('/admin/products');
    await screen.findAllByTestId('admin-product-row');
    expect(screen.getAllByTestId('admin-product-row')).toHaveLength(15);
    typeInto('Filter by name or slug', 'argan');
    expect(screen.getAllByTestId('admin-product-row')).toHaveLength(1);
    typeInto('Filter by name or slug', 'zzz');
    expect(screen.getByText('No products match.')).toBeTruthy();
  });

  it('toggles flags via PATCH; failure reverts with a message', async () => {
    view('/admin/products');
    await screen.findAllByTestId('admin-product-row');
    const sw = () => within(rowFor('Moroccan Argan Oil')).getByRole('switch', { name: 'In stock' });
    expect(sw().getAttribute('aria-checked')).toBe('true');
    fireEvent.click(sw());
    await waitFor(() => expect(writes('PATCH', '/api/products/')).toHaveLength(1));
    expect(writes('PATCH', '/api/products/')[0].body).toEqual({ inStock: false });
    expect(sw().getAttribute('aria-checked')).toBe('false');
    expect(bySlug('argan-oil').inStock).toBe(false);

    state.flagFail = true;
    fireEvent.click(within(rowFor('Moroccan Argan Oil')).getByRole('switch', { name: 'Featured' }));
    await screen.findByText('Could not update. The change was reverted.');
    expect(within(rowFor('Moroccan Argan Oil')).getByRole('switch', { name: 'Featured' }).getAttribute('aria-checked')).toBe('true');
  });

  it('delete needs confirmation, then removes the row', async () => {
    view('/admin/products');
    await screen.findAllByTestId('admin-product-row');
    fireEvent.click(within(rowFor('Moroccan Argan Oil')).getByRole('button', { name: 'Delete Moroccan Argan Oil' }));
    fireEvent.click(within(rowFor('Moroccan Argan Oil')).getByRole('button', { name: 'Cancel' }));
    expect(writes('DELETE', '/api/products/')).toHaveLength(0);
    fireEvent.click(within(rowFor('Moroccan Argan Oil')).getByRole('button', { name: 'Delete Moroccan Argan Oil' }));
    fireEvent.click(within(rowFor('Moroccan Argan Oil')).getByRole('button', { name: 'Confirm delete' }));
    await screen.findByText('Product deleted.');
    expect(screen.getAllByTestId('admin-product-row')).toHaveLength(14);
    expect(bySlug('argan-oil')).toBeUndefined();
  });
});

describe('admin product form', () => {
  beforeEach(login);

  it('blocks an empty submit with field errors and sends nothing', async () => {
    view('/admin/products/new');
    await screen.findByRole('heading', { name: 'New product' });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect((await screen.findAllByText('Required')).length).toBeGreaterThanOrEqual(5);
    expect(screen.getByText('Enter a price above 0 (max 100000).')).toBeTruthy();
    expect(screen.getByText('Use lowercase letters, numbers and single hyphens.')).toBeTruthy();
    expect(writes('POST', '/api/products')).toHaveLength(0);
  });

  it('creates a product: slug auto-fills, payload is typed correctly, list shows confirmation', async () => {
    view('/admin/products/new');
    await screen.findByRole('heading', { name: 'New product' });
    typeInto('Name (English)', 'Rose Water');
    expect(screen.getByLabelText('URL slug').value).toBe('rose-water');
    typeInto('Name (Arabic)', 'ماء الورد');
    typeInto('Main ingredient (Arabic)', 'ورد');
    typeInto('Main ingredient (English)', 'Rose');
    fireEvent.change(screen.getByLabelText('Category'), { target: { value: cats[1]._id } });
    typeInto('Size 1', '100ml');
    typeInto('Price (EGP) 1', '85.5');
    typeInto('Benefits (English), one per line', 'Fresh scent\n\n  Light feel  ');
    fireEvent.click(screen.getByRole('switch', { name: 'Featured' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await screen.findByText('Product saved.');
    const [req] = writes('POST', '/api/products');
    expect(req.body).toMatchObject({
      slug: 'rose-water', nameAr: 'ماء الورد', nameEn: 'Rose Water', category: cats[1]._id,
      options: [{ size: '100ml', priceEGP: 85.5 }], benefitsEn: ['Fresh scent', 'Light feel'], benefitsAr: [], isFeatured: true, isBestSeller: false, inStock: true, images: [],
    });
    expect(screen.getAllByTestId('admin-product-row')[0].textContent).toContain('Rose Water');
  });

  it('shows a clear error for a slug that already exists', async () => {
    view('/admin/products/new');
    await screen.findByRole('heading', { name: 'New product' });
    typeInto('Name (English)', 'Another');
    typeInto('Name (Arabic)', 'آخر');
    typeInto('Main ingredient (Arabic)', 'س');
    typeInto('Main ingredient (English)', 'x');
    typeInto('URL slug', 'argan-oil');
    fireEvent.change(screen.getByLabelText('Category'), { target: { value: cats[0]._id } });
    typeInto('Price (EGP) 1', '10');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await screen.findByText('This slug is already used by another product.');
  });

  it('manages size/price options: add, validate, remove, minimum of one', async () => {
    view('/admin/products/new');
    await screen.findByRole('heading', { name: 'New product' });
    expect(screen.queryByRole('button', { name: /Remove size/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Add size' }));
    expect(screen.getAllByTestId('option-row')).toHaveLength(2);
    typeInto('Price (EGP) 2', '-5');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect((await screen.findAllByText('Enter a price above 0 (max 100000).')).length).toBe(2);
    fireEvent.click(screen.getByRole('button', { name: 'Remove size 2' }));
    expect(screen.getAllByTestId('option-row')).toHaveLength(1);
    for (let i = 0; i < 5; i += 1) fireEvent.click(screen.getByRole('button', { name: 'Add size' }));
    expect(screen.getAllByTestId('option-row')).toHaveLength(6);
    expect(screen.queryByRole('button', { name: 'Add size' })).toBeNull();
  });

  it('edits an existing product and keeps its images and category', async () => {
    view(`/admin/products/${bySlug('rosemary-oil')._id}`);
    await screen.findByRole('heading', { name: 'Edit product' });
    expect(screen.getByLabelText('Name (English)').value).toBe('Rosemary Oil');
    expect(screen.getByLabelText('Category').value).toBe(cats[0]._id);
    expect(screen.getAllByTestId('option-row')).toHaveLength(2);
    typeInto('Price (EGP) 2', '175');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await screen.findByText('Product saved.');
    const [req] = writes('PUT', '/api/products/');
    const rose = bySlug('rosemary-oil').options;
    expect(req.body.options).toEqual([
      { _id: rose[0]._id, size: '30ml', priceEGP: 120 },
      { _id: rose[1]._id, size: '60ml', priceEGP: 175 },
    ]);
    expect(req.body.images).toEqual(['/uploads/placeholders/oil-bottle.svg']);
    expect(req.body.category).toBe(cats[0]._id);
  });

  it('a size added while editing is sent without an id', async () => {
    view(`/admin/products/${bySlug('rosemary-oil')._id}`);
    await screen.findByRole('heading', { name: 'Edit product' });
    fireEvent.click(screen.getByRole('button', { name: 'Add size' }));
    typeInto('Size 3', '100ml');
    typeInto('Price (EGP) 3', '210');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await screen.findByText('Product saved.');
    const [req] = writes('PUT', '/api/products/');
    const rose = bySlug('rosemary-oil').options;
    expect(req.body.options.map((o) => o._id)).toEqual([rose[0]._id, rose[1]._id, undefined]);
    expect(req.body.options[2]).toEqual({ size: '100ml', priceEGP: 210 });
  });

  it('unknown product id shows not found', async () => {
    view('/admin/products/ffffffffffffffffffffffff');
    await screen.findByText('Product not found');
  });
});

describe('admin image upload', () => {
  beforeEach(login);
  const open = async () => { view('/admin/products/new'); await screen.findByRole('heading', { name: 'New product' }); };

  it('uploads valid images, first one is main, can reorder and remove', async () => {
    await open();
    pick([png('a.png'), png('b.jpg', 'image/jpeg'), png('c.webp', 'image/webp')]);
    await waitFor(() => expect(screen.getAllByTestId('image-item')).toHaveLength(3));
    const up = calls.find((c) => c.url === '/api/uploads');
    expect(up.body.getAll('images')).toHaveLength(3);
    expect(within(screen.getAllByTestId('image-item')[0]).getByText('Main image')).toBeTruthy();
    fireEvent.click(within(screen.getAllByTestId('image-item')[2]).getByRole('button', { name: 'Make main' }));
    expect(screen.getAllByTestId('image-item')[0].querySelector('img').src).toContain('c.webp');
    fireEvent.click(screen.getByRole('button', { name: 'Remove image 1' }));
    expect(screen.getAllByTestId('image-item')).toHaveLength(2);
  });

  it('rejects wrong types and files over 5 MB in the browser, before any upload', async () => {
    await open();
    pick([png('anim.gif', 'image/gif'), png('doc.pdf', 'application/pdf'), png('huge.png', 'image/png', 5 * 1024 * 1024 + 1)]);
    await screen.findByText('anim.gif: only JPEG, PNG or WebP images are allowed.');
    expect(screen.getByText('doc.pdf: only JPEG, PNG or WebP images are allowed.')).toBeTruthy();
    expect(screen.getByText('huge.png: larger than 5 MB.')).toBeTruthy();
    expect(calls.some((c) => c.url === '/api/uploads')).toBe(false);
    expect(screen.queryAllByTestId('image-item')).toHaveLength(0);
  });

  it('caps a product at 8 images', async () => {
    await open();
    pick(Array.from({ length: 9 }, (_, i) => png(`p${i}.png`)));
    await waitFor(() => expect(screen.getAllByTestId('image-item')).toHaveLength(8));
    expect(screen.getByText('Up to 8 images per product.')).toBeTruthy();
    expect(document.getElementById('f-upload').disabled).toBe(true);
  });

  it('shows the server message when it rejects a file', async () => {
    await open();
    state.uploadStatus = 400;
    pick([png('fake.png')]);
    await screen.findByText('File content is not a valid JPEG, PNG or WebP image');
    expect(screen.queryAllByTestId('image-item')).toHaveLength(0);
  });

  it('uploaded images are saved with the product', async () => {
    await open();
    typeInto('Name (English)', 'With Photo');
    typeInto('Name (Arabic)', 'بصورة');
    typeInto('Main ingredient (Arabic)', 'س');
    typeInto('Main ingredient (English)', 'x');
    fireEvent.change(screen.getByLabelText('Category'), { target: { value: cats[0]._id } });
    typeInto('Price (EGP) 1', '10');
    pick([png('shot.png')]);
    await waitFor(() => expect(screen.getAllByTestId('image-item')).toHaveLength(1));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await screen.findByText('Product saved.');
    expect(writes('POST', '/api/products')[0].body.images[0]).toMatch(/^\/uploads\/products\/.*shot\.png$/);
  });
});

describe('admin categories', () => {
  beforeEach(login);

  it('lists categories with product counts', async () => {
    view('/admin/categories');
    const rows = await screen.findAllByTestId('admin-category-row');
    expect(rows).toHaveLength(4);
    expect(rows[0].textContent).toContain('11 products');
  });

  it('validates, creates, edits', async () => {
    view('/admin/categories');
    await screen.findAllByTestId('admin-category-row');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect((await screen.findAllByText('Required')).length).toBe(2);
    expect(writes('POST', '/api/categories')).toHaveLength(0);

    typeInto('Name (English)', 'Gift Sets');
    expect(screen.getByLabelText('URL slug').value).toBe('gift-sets');
    typeInto('Name (Arabic)', 'أطقم هدايا');
    typeInto('Shelf order', '9');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await screen.findByText('Category created.');
    expect(writes('POST', '/api/categories')[0].body).toMatchObject({ slug: 'gift-sets', order: 9 });
    await waitFor(() => expect(screen.getAllByTestId('admin-category-row')).toHaveLength(5));

    fireEvent.click(screen.getByRole('button', { name: 'Edit Gift Sets' }));
    typeInto('Name (English)', 'Gifts');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await screen.findByText('Category updated.');
    expect(writes('PUT', '/api/categories/')[0].body.nameEn).toBe('Gifts');
  });

  it('refuses to delete a category that still has products, with a clear message', async () => {
    view('/admin/categories');
    await screen.findAllByTestId('admin-category-row');
    fireEvent.click(screen.getByRole('button', { name: 'Delete Natural Oils' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm delete' }));
    await screen.findByText('Cannot delete this category: it still has products. Move or delete them first.');
    expect(screen.getAllByTestId('admin-category-row')).toHaveLength(4);
  });

  it('deletes an empty category', async () => {
    cats.push({ _id: 'c' + 'f'.repeat(23), slug: 'empty-shelf', nameAr: 'فارغ', nameEn: 'Empty Shelf', order: 9 });
    view('/admin/categories');
    await waitFor(() => expect(screen.getAllByTestId('admin-category-row')).toHaveLength(5));
    fireEvent.click(screen.getByRole('button', { name: 'Delete Empty Shelf' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm delete' }));
    await screen.findByText('Category deleted.');
    await waitFor(() => expect(screen.getAllByTestId('admin-category-row')).toHaveLength(4));
  });
});
