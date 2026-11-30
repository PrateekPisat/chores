import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import UserForm from 'src/components/UserForm.vue';
import { AppUser, userUserStore } from 'src/stores/userStore';
import { quasarStubs } from 'src/test/stubs';

const appUser: AppUser = {
  userId: 'user-1',
  email: 'ada@example.com',
  firstName: 'Ada',
  lastName: 'Lovelace',
  sub: 'auth0|ada',
  picture: null,
  nickname: 'ada',
};

function mountForm() {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = userUserStore();
  store.appUser = appUser;
  const wrapper = mount(UserForm, {
    global: { plugins: [pinia], stubs: quasarStubs },
  });
  return { wrapper, store };
}

describe('UserForm', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('starts from the current profile and validates on blur', async () => {
    const { wrapper, store } = mountForm();
    const checkUpdate = vi.spyOn(store, 'checkUpdate').mockResolvedValue();
    const inputs = wrapper.findAll('input');

    expect(inputs[0].element).toHaveProperty('value', 'Ada');
    expect(inputs[1].element).toHaveProperty('value', 'Lovelace');

    await inputs[0].setValue('Augusta');
    await inputs[0].trigger('blur');

    expect(checkUpdate).toHaveBeenCalledWith('Augusta', 'Lovelace');
  });

  it('saves the edited name', async () => {
    const { wrapper, store } = mountForm();
    const updateUser = vi.spyOn(store, 'updateUser').mockResolvedValue();

    await wrapper.findAll('input')[0].setValue('Augusta');
    await wrapper.get('form').trigger('submit');
    await flushPromises();

    expect(updateUser).toHaveBeenCalledWith('Augusta', 'Lovelace');
  });

  it('disables save when the profile has errors', async () => {
    const { wrapper, store } = mountForm();
    store.errors = new Map([['firstName', ['Required']]]);
    await wrapper.vm.$nextTick();

    expect(wrapper.get('.error').text()).toBe('Required');
    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeDefined();
  });

  it('clears edits back to the saved profile', async () => {
    const { wrapper, store } = mountForm();
    const reset = vi.spyOn(store, 'reset');

    expect(wrapper.get('button[type="reset"]').attributes('disabled')).toBeDefined();

    await wrapper.findAll('input')[1].setValue('Byron');
    await wrapper.vm.$nextTick();
    expect(wrapper.get('button[type="reset"]').attributes('disabled')).toBeUndefined();

    await wrapper.get('form').trigger('reset');

    expect(wrapper.findAll('input')[1].element).toHaveProperty('value', 'Lovelace');
    expect(reset).toHaveBeenCalledOnce();
  });
});
