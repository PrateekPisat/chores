import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AddMembersDialog from 'src/components/AddMembersDialog.vue';
import { userHouseStore } from 'src/stores/houseStore';
import { AppUser, userUserStore } from 'src/stores/userStore';
import { quasarStubs } from 'src/test/stubs';

const house = { id: 'house-1', name: 'Home' };

const member: AppUser = {
  userId: 'user-1',
  email: 'ada@example.com',
  firstName: 'Ada',
  lastName: 'Lovelace',
  sub: 'auth0|ada',
  picture: null,
  nickname: null,
};

const candidate: AppUser = {
  userId: 'user-2',
  email: 'grace@example.com',
  firstName: 'Grace',
  lastName: 'Hopper',
  sub: 'auth0|grace',
  picture: null,
  nickname: null,
};

function mountDialog() {
  const pinia = createPinia();
  setActivePinia(pinia);
  const wrapper = mount(AddMembersDialog, {
    props: { card: true, house },
    global: { plugins: [pinia], stubs: quasarStubs },
  });
  return { wrapper, houses: userHouseStore(), users: userUserStore() };
}

describe('AddMembersDialog', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('loads current members when the dialog opens', async () => {
    const { wrapper, houses } = mountDialog();
    const getMembers = vi.spyOn(houses, 'getMembers').mockResolvedValue([member]);

    await wrapper.getComponent({ name: 'QDialog' }).vm.$emit('before-show');
    await flushPromises();

    expect(getMembers).toHaveBeenCalledWith('house-1');
  });

  it('searches by email and adds a user who is not a member', async () => {
    const { wrapper, houses, users } = mountDialog();
    const searchUser = vi.spyOn(users, 'searchUser').mockResolvedValue([candidate]);
    const addMembers = vi.spyOn(houses, 'addMembers').mockResolvedValue(undefined);
    vi.spyOn(houses, 'getMembers').mockResolvedValue([member]);

    await wrapper.get('input').setValue('grace@example.com');
    await wrapper.get('input').trigger('keypress', { key: 'Enter' });
    await flushPromises();

    expect(searchUser).toHaveBeenCalledWith('grace@example.com', null);
    expect(wrapper.text()).toContain('Grace Hopper');
    expect(wrapper.text()).not.toContain('already a member');

    const add = wrapper
      .findAll('button')
      .find((button) => button.text() === '' && !button.classes().includes('icon'));
    await add?.trigger('click');
    await flushPromises();

    expect(addMembers).toHaveBeenCalledWith('house-1', ['user-2']);
    expect(searchUser).toHaveBeenCalledTimes(2);
  });

  it('marks someone who is already a member and does not offer to add them', async () => {
    const { wrapper, houses, users } = mountDialog();
    vi.spyOn(houses, 'getMembers').mockResolvedValue([member]);
    vi.spyOn(users, 'searchUser').mockResolvedValue([member]);

    await wrapper.getComponent({ name: 'QDialog' }).vm.$emit('before-show');
    await flushPromises();
    await wrapper.get('.icon').trigger('click');
    await flushPromises();

    expect(wrapper.text()).toContain('User is already a member');
    const add = wrapper.findAll('button').find((button) => button.attributes('disabled') !== undefined);
    expect(add?.attributes('disabled')).toBeDefined();
  });

  it('closes from the close button', async () => {
    const { wrapper } = mountDialog();

    await wrapper.findAll('button').find((button) => button.text() === 'Close')?.trigger('click');

    expect(wrapper.emitted('close')).toHaveLength(1);
  });
});
