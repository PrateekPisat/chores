import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import EditHouseDialog from 'src/components/EditHouseDialog.vue';
import { userHouseStore } from 'src/stores/houseStore';
import { AppUser } from 'src/stores/userStore';
import { quasarStubs } from 'src/test/stubs';

const quasar = vi.hoisted(() => ({
  onOk: undefined as undefined | (() => void),
}));

vi.mock('quasar', () => ({
  useQuasar: () => ({
    dialog: () => ({
      onOk: (callback: () => void) => {
        quasar.onOk = callback;
      },
    }),
  }),
}));

const house = { id: 'house-1', name: 'Home' };

const member: AppUser = {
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
  const wrapper = mount(EditHouseDialog, {
    props: { card: true, house, userId: 'user-1' },
    global: { plugins: [pinia], stubs: quasarStubs },
  });
  return { wrapper, store: userHouseStore() };
}

function button(wrapper: ReturnType<typeof mountDialog>['wrapper'], label: string) {
  return wrapper.findAll('button').find((item) => item.text() === label);
}

describe('EditHouseDialog', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    quasar.onOk = undefined;
  });

  it('loads members when the dialog opens', async () => {
    const { wrapper, store } = mountDialog();
    const getMembers = vi.spyOn(store, 'getMembers').mockResolvedValue([member]);

    await wrapper.getComponent({ name: 'QDialog' }).vm.$emit('before-show');
    await flushPromises();

    expect(getMembers).toHaveBeenCalledWith('house-1');
    expect(wrapper.text()).toContain('Grace Hopper');
    expect(wrapper.get('input').element).toHaveProperty('value', 'Home');
  });

  it('validates the name and saves it', async () => {
    const { wrapper, store } = mountDialog();
    const checkValidate = vi.spyOn(store, 'checkValidate').mockResolvedValue(undefined);
    const editHouse = vi.spyOn(store, 'editHouse').mockResolvedValue(undefined);

    await wrapper.get('input').setValue('Cabin');
    await wrapper.get('input').trigger('blur');
    await button(wrapper, 'Save')?.trigger('click');
    await flushPromises();

    expect(checkValidate).toHaveBeenCalledWith('Cabin');
    expect(editHouse).toHaveBeenCalledWith('house-1', 'Cabin');
    expect(wrapper.emitted('update')).toHaveLength(1);
    expect(wrapper.emitted('close')).toHaveLength(1);
  });

  it('disables save when the name is invalid', async () => {
    const { wrapper, store } = mountDialog();
    store.errors = new Map([['name', ['Required']]]);
    await wrapper.vm.$nextTick();

    expect(button(wrapper, 'Save')?.attributes('disabled')).toBeDefined();
    expect(wrapper.get('.error').text()).toBe('Required');
  });

  it('removes the current user from the house', async () => {
    const { wrapper, store } = mountDialog();
    const deleteMember = vi.spyOn(store, 'deleteMember').mockResolvedValue();
    vi.spyOn(store, 'getMembers').mockResolvedValue([member]);

    await wrapper.getComponent({ name: 'QDialog' }).vm.$emit('before-show');
    await flushPromises();
    const remove = wrapper.findAll('button').find((button) => button.text() === '');
    await remove?.trigger('click');
    await flushPromises();

    expect(deleteMember).toHaveBeenCalledWith('house-1', 'user-1');
  });

  it('deletes the house after confirmation', async () => {
    const { wrapper, store } = mountDialog();
    const deleteHouse = vi.spyOn(store, 'deleteHouse').mockResolvedValue(undefined);

    await button(wrapper, 'Delete')?.trigger('click');
    quasar.onOk?.();
    await flushPromises();

    expect(deleteHouse).toHaveBeenCalledWith('house-1');
    expect(wrapper.emitted('update')).toHaveLength(1);
    expect(wrapper.emitted('close')).toHaveLength(1);
  });
});
