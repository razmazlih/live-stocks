import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { AccountSettings } from '@/components/auth/account-settings';

vi.mock('@/components/auth/auth-provider', () => ({ useAuth: () => ({ user: { id: 'test' } }) }));
vi.mock('@/components/auth/account-linking', () => ({ AccountLinking: () => null }));
vi.mock('@/components/auth/sign-in-methods', () => ({ SignInMethods: () => null }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('copies the script or just its token, provides manual fallback and hides both on completion', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  const created = { widget: { name: 'Phone', id: 'device' }, token: 'sample', script: 'const token = "sample";' };
  vi.stubGlobal('fetch', vi.fn()
    .mockResolvedValueOnce(Response.json({ configured: false }))
    .mockResolvedValueOnce(Response.json({ widgets: [], mcp: { enabled: true } }))
    .mockResolvedValueOnce(Response.json(created)));
  render(<AccountSettings locale="he" onCredentialChange={vi.fn()} />);
  fireEvent.change(screen.getByLabelText('שם המכשיר או הווידג׳ט'), { target: { value: 'Phone' } });
  const create = screen.getByText('יצירת טוקן');
  await waitFor(() => expect(create).toBeEnabled());
  fireEvent.click(create);
  const full = await screen.findByText('העתקת קוד הווידג׳ט עם הטוקן');
  fireEvent.click(full);
  expect(writeText).toHaveBeenLastCalledWith(created.script);
  fireEvent.click(screen.getByText('העתקת הטוקן בלבד'));
  expect(writeText).toHaveBeenLastCalledWith(created.token);
  writeText.mockRejectedValueOnce(new Error('Denied'));
  fireEvent.click(full);
  expect(await screen.findByDisplayValue(created.script)).toBeInTheDocument();
  fireEvent.click(screen.getByText('סיום והסתרה'));
  expect(screen.queryByDisplayValue(created.script)).toBeNull();
  expect(screen.queryByDisplayValue(created.token)).toBeNull();
});
