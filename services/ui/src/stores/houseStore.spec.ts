import { AxiosError } from 'axios';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api, ValidationError } from 'src/boot/axios';
import { userHouseStore } from 'src/stores/houseStore';
import { AppUser } from 'src/stores/userStore';

const user: AppUser = {
  userId: 'user-1',
  email: 'ada@example.com',
  firstName: 'Ada',
  lastName: 'Lovelace',
  sub: 'auth0|ada',
  picture: null,
  nickname: null,
};

function validationError(errors: Record<string, string[]>) {
  return new ValidationError({ response: { data: errors } } as AxiosError);
}

describe('houseStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.restoreAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  it('lists houses for a user', async () => {
    const houses = [{ id: 'house-1', name: 'Home' }];
    vi.spyOn(api, 'get').mockResolvedValue({ data: houses });

    const store = userHouseStore();
    await store.listUserHouses('user-1');

    expect(api.get).toHaveBeenCalledWith('/user/user-1/houses');
    expect(store.houses).toEqual(houses);
    expect(store.loading).toBe(false);
    expect(store.errors).toBeNull();
  });

  it('records an error when listing houses fails', async () => {
    vi.spyOn(api, 'get').mockRejectedValue(new Error('down'));

    const store = userHouseStore();
    await store.listUserHouses('user-1');

    expect(store.houses).toEqual([]);
    expect(store.errors?.get('fetchTasks')).toEqual(['Failed to fetch tasks']);
    expect(store.loading).toBe(false);
  });

  it('accepts a valid house name from the form', async () => {
    vi.spyOn(api, 'post').mockResolvedValue({ data: {} });

    const store = userHouseStore();
    store.createHouseForm.name = 'Home';
    store.errors = new Map([['name', ['Required']]]);
    await store.checkCreate();

    expect(api.post).toHaveBeenCalledWith('/house/houseValidate', { name: 'Home' });
    expect(store.errors).toBeNull();
    expect(store.loading).toBe(false);
  });

  it('stores validation errors for a house name', async () => {
    vi.spyOn(api, 'post').mockRejectedValue(validationError({ name: ['Required'] }));

    const store = userHouseStore();
    await store.checkValidate('');

    expect(api.post).toHaveBeenCalledWith('/house/houseValidate', { name: '' });
    expect(store.errors?.get('name')).toEqual(['Required']);
    expect(store.getErrors('name')).toBe('Required');
    expect(store.loading).toBe(false);
  });

  it('creates a house and returns its id', async () => {
    vi.spyOn(api, 'post').mockResolvedValue({ data: { id: 'house-1' } });

    const store = userHouseStore();
    store.createHouseForm.name = 'Home';
    await expect(store.createHouse()).resolves.toBe('house-1');
    expect(api.post).toHaveBeenCalledWith('/house', { name: 'Home' });
    expect(store.loading).toBe(false);
  });

  it('records an error when creating a house fails', async () => {
    vi.spyOn(api, 'post').mockRejectedValue(new Error('nope'));

    const store = userHouseStore();
    await expect(store.createHouse()).resolves.toBeUndefined();
    expect(store.errors?.get('createHouse')).toEqual(['Failed to create house']);
    expect(store.loading).toBe(false);
  });

  it('loads one house', async () => {
    const house = { id: 'house-1', name: 'Home' };
    vi.spyOn(api, 'get').mockResolvedValue({ data: house });

    const store = userHouseStore();
    await expect(store.getHouse('house-1')).resolves.toEqual(house);
    expect(api.get).toHaveBeenCalledWith('/house/house-1');
  });

  it('records an error when a house cannot be loaded', async () => {
    vi.spyOn(api, 'get').mockRejectedValue(new Error('missing'));

    const store = userHouseStore();
    await expect(store.getHouse('missing')).resolves.toBeUndefined();
    expect(store.errors?.get('fetchHouse')).toEqual(['Failed to fetch house']);
  });

  it('renames a house', async () => {
    vi.spyOn(api, 'put').mockResolvedValue({ data: {} });

    const store = userHouseStore();
    store.errors = new Map([['name', ['Required']]]);
    await store.editHouse('house-1', 'Cabin');

    expect(api.put).toHaveBeenCalledWith('/house/house-1', { name: 'Cabin' });
    expect(store.errors).toBeNull();
    expect(store.loading).toBe(false);
  });

  it('records an error when renaming a house fails', async () => {
    vi.spyOn(api, 'put').mockRejectedValue(new Error('nope'));

    const store = userHouseStore();
    await store.editHouse('house-1', 'Cabin');

    expect(store.errors?.get('editHouse')).toEqual(['Failed to edit house']);
  });

  it('deletes a house', async () => {
    vi.spyOn(api, 'delete').mockResolvedValue({ data: {} });

    const store = userHouseStore();
    await store.deleteHouse('house-1');

    expect(api.delete).toHaveBeenCalledWith('/house/house-1');
    expect(store.errors).toBeNull();
    expect(store.loading).toBe(false);
  });

  it('records an error when deleting a house fails', async () => {
    vi.spyOn(api, 'delete').mockRejectedValue(new Error('nope'));

    const store = userHouseStore();
    await store.deleteHouse('house-1');

    expect(store.errors?.get('deleteHouse')).toEqual(['Failed to delete house']);
  });

  it('adds members to a house', async () => {
    vi.spyOn(api, 'post').mockResolvedValue({ data: {} });

    const store = userHouseStore();
    await store.addMembers('house-1', ['user-1', 'user-2']);

    expect(api.post).toHaveBeenCalledWith('/house/member', {
      houseId: 'house-1',
      userIds: ['user-1', 'user-2'],
    });
    expect(store.loading).toBe(false);
  });

  it('records an error when adding members fails', async () => {
    vi.spyOn(api, 'post').mockRejectedValue(new Error('nope'));

    const store = userHouseStore();
    await store.addMembers('house-1', ['user-1']);

    expect(store.errors?.get('addMembers')).toEqual(['Failed to add members']);
  });

  it('removes a member', async () => {
    vi.spyOn(api, 'delete').mockResolvedValue({ data: {} });

    const store = userHouseStore();
    store.errors = new Map([['deleteMember', ['Failed to delete member']]]);
    await store.deleteMember('house-1', 'user-1');

    expect(api.delete).toHaveBeenCalledWith('/house/house-1/member/user-1');
    expect(store.errors).toBeNull();
    expect(store.loading).toBe(false);
  });

  it('records an error when removing a member fails', async () => {
    vi.spyOn(api, 'delete').mockRejectedValue(new Error('nope'));

    const store = userHouseStore();
    await store.deleteMember('house-1', 'user-1');

    expect(store.errors?.get('deleteMember')).toEqual(['Failed to delete member']);
    expect(store.loading).toBe(false);
  });

  it('loads house members', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: { users: [user] } });

    const store = userHouseStore();
    await expect(store.getMembers('house-1')).resolves.toEqual([user]);
    expect(api.get).toHaveBeenCalledWith('/house/house-1/member');
    expect(store.loading).toBe(false);
  });

  it('returns no members when the request fails', async () => {
    vi.spyOn(api, 'get').mockRejectedValue(new Error('down'));

    const store = userHouseStore();
    await expect(store.getMembers('house-1')).resolves.toEqual([]);
    expect(store.errors?.get('fetchMembers')).toEqual(['Failed to fetch members']);
  });

  it('resets the create form and stored errors', () => {
    const store = userHouseStore();
    store.createHouseForm.name = 'Home';
    store.errors = new Map([['name', ['Required']]]);

    store.reset();

    expect(store.createHouseForm.name).toBeNull();
    expect(store.errors).toBeNull();
    expect(store.getErrors('name')).toBe('');
  });
});
