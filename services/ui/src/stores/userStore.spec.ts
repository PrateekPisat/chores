import { User } from '@auth0/auth0-vue';
import { AxiosError } from 'axios';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api, ValidationError } from 'src/boot/axios';
import { AppUser, userUserStore } from 'src/stores/userStore';

const appUser: AppUser = {
  userId: 'user-1',
  email: 'ada@example.com',
  firstName: 'Ada',
  lastName: 'Lovelace',
  sub: 'auth0|ada',
  picture: null,
  nickname: 'ada',
};

function validationError(errors: Record<string, string[]>) {
  return new ValidationError({ response: { data: errors } } as AxiosError);
}

describe('userStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.restoreAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  it('builds a display name from the profile', () => {
    const store = userUserStore();

    expect(store.userName).toBe('');

    store.appUser = { ...appUser, firstName: '', lastName: '', nickname: '', email: 'ada@example.com' };
    expect(store.userName).toBe('ada@example.com');

    store.appUser = { ...appUser, firstName: '', lastName: '', nickname: 'ada' };
    expect(store.userName).toBe('ada');

    store.appUser = appUser;
    expect(store.user).toEqual(appUser);
    expect(store.userName).toBe('Ada Lovelace');
  });

  it('syncs the signed-in user', async () => {
    vi.spyOn(api, 'post').mockResolvedValue({ data: appUser });

    const store = userUserStore();
    await store.syncUser({
      email: 'ada@example.com',
      nickname: 'ada',
      picture: null,
      sub: 'auth0|ada',
    } as User);

    expect(api.post).toHaveBeenCalledWith('/user/sync', {
      email: 'ada@example.com',
      firstName: 'ada',
      lastName: 'ada',
      picture: null,
      nickname: 'ada',
      sub: 'auth0|ada',
    });
    expect(store.appUser).toEqual(appUser);
    expect(store.loading).toBe(false);
    expect(store.errors).toBeNull();
  });

  it('stores validation errors when sync fails', async () => {
    vi.spyOn(api, 'post').mockRejectedValue(validationError({ email: ['Required'] }));

    const store = userUserStore();
    await store.syncUser(undefined);

    expect(api.post).toHaveBeenCalledWith('/user/sync', {
      email: undefined,
      firstName: undefined,
      lastName: undefined,
      picture: undefined,
      nickname: undefined,
      sub: undefined,
    });
    expect(store.errors?.get('email')).toEqual(['Required']);
    expect(store.getErrors('email')).toBe('Required');
    expect(store.loading).toBe(false);
  });

  it('loads a user', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: appUser });

    const store = userUserStore();
    await store.getUser('user-1');

    expect(api.get).toHaveBeenCalledWith('/user/user-1');
    expect(store.appUser).toEqual(appUser);
    expect(store.loading).toBe(false);
  });

  it('stores validation errors when loading a user fails', async () => {
    vi.spyOn(api, 'get').mockRejectedValue(validationError({ userId: ['Not found'] }));

    const store = userUserStore();
    await store.getUser('missing');

    expect(store.errors?.get('userId')).toEqual(['Not found']);
    expect(store.loading).toBe(false);
  });

  it('validates a profile update', async () => {
    vi.spyOn(api, 'post').mockResolvedValue({ data: {} });

    const store = userUserStore();
    store.appUser = appUser;
    store.errors = new Map([['firstName', ['Required']]]);
    await store.checkUpdate('Ada', 'Lovelace');

    expect(api.post).toHaveBeenCalledWith('/user/updateValidate', {
      firstName: 'Ada',
      lastName: 'Lovelace',
      email: appUser.email,
      picture: appUser.picture,
      nickname: appUser.nickname,
      sub: appUser.sub,
    });
    expect(store.errors).toBeNull();
    expect(store.loading).toBe(false);
  });

  it('stores validation errors for a profile update', async () => {
    vi.spyOn(api, 'post').mockRejectedValue(validationError({ firstName: ['Required'] }));

    const store = userUserStore();
    store.appUser = appUser;
    await store.checkUpdate('', '');

    expect(store.errors?.get('firstName')).toEqual(['Required']);
  });

  it('updates the profile and reloads the user', async () => {
    const updated = { ...appUser, firstName: 'Augusta' };
    vi.spyOn(api, 'put').mockResolvedValue({ data: { userId: 'user-1' } });
    vi.spyOn(api, 'get').mockResolvedValue({ data: updated });

    const store = userUserStore();
    store.appUser = appUser;
    await store.updateUser('Augusta', 'Lovelace');

    expect(api.put).toHaveBeenCalledWith('/user/user-1', {
      first_name: 'Augusta',
      last_name: 'Lovelace',
      email: appUser.email,
      picture: appUser.picture,
      nickname: appUser.nickname,
      sub: appUser.sub,
    });
    expect(api.get).toHaveBeenCalledWith('/user/user-1');
    expect(store.appUser).toEqual(updated);
    expect(store.loading).toBe(false);
  });

  it('does not reload the user when the update fails', async () => {
    vi.spyOn(api, 'put').mockRejectedValue(validationError({ firstName: ['Required'] }));
    vi.spyOn(api, 'get');

    const store = userUserStore();
    store.appUser = appUser;
    await store.updateUser('', 'Lovelace');

    expect(api.get).not.toHaveBeenCalled();
    expect(store.appUser).toEqual(appUser);
    expect(store.errors?.get('firstName')).toEqual(['Required']);
    expect(store.loading).toBe(false);
  });

  it('deletes the user and logs out', async () => {
    vi.spyOn(api, 'delete').mockResolvedValue({ data: {} });
    const logout = vi.fn();

    const store = userUserStore();
    store.appUser = appUser;
    await store.deleteUser({ logout } as never);

    expect(api.delete).toHaveBeenCalledWith('/user/user-1');
    expect(logout).toHaveBeenCalledOnce();
    expect(store.loading).toBe(false);
  });

  it('does not log out when deleting the user fails', async () => {
    vi.spyOn(api, 'delete').mockRejectedValue(validationError({ userId: ['Not found'] }));
    const logout = vi.fn();

    const store = userUserStore();
    store.appUser = appUser;
    await store.deleteUser({ logout } as never);

    expect(logout).not.toHaveBeenCalled();
    expect(store.errors?.get('userId')).toEqual(['Not found']);
    expect(store.loading).toBe(false);
  });

  it('searches users by email and chore', async () => {
    vi.spyOn(api, 'post').mockResolvedValue({ data: [appUser] });

    const store = userUserStore();
    store.errors = new Map([['email', ['Required']]]);
    await expect(store.searchUser('ada@example.com', 'chore-1')).resolves.toEqual([appUser]);

    expect(api.post).toHaveBeenCalledWith('/user/search', {
      email: 'ada@example.com',
      choreId: 'chore-1',
    });
    expect(store.errors).toBeNull();
    expect(store.loading).toBe(false);
  });

  it('returns no users when search fails validation', async () => {
    vi.spyOn(api, 'post').mockRejectedValue(validationError({ email: ['Invalid'] }));

    const store = userUserStore();
    await expect(store.searchUser('not-an-email')).resolves.toEqual([]);
    expect(api.post).toHaveBeenCalledWith('/user/search', {
      email: 'not-an-email',
      choreId: null,
    });
    expect(store.errors?.get('email')).toEqual(['Invalid']);
  });

  it('clears stored errors', () => {
    const store = userUserStore();
    store.errors = new Map([['email', ['Required']]]);

    store.reset();

    expect(store.errors).toBeNull();
    expect(store.getErrors('email')).toBe('');
  });
});
