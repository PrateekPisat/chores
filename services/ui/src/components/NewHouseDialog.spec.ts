import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import NewHouseDialog from 'src/components/NewHouseDialog.vue';
import { userHouseStore } from 'src/stores/houseStore';
import { quasarStubs } from 'src/test/stubs';

function mountDialog() {
  const pinia = createPinia();
  setActivePinia(pinia);
  const wrapper = mount(NewHouseDialog, {
    props: { card: true, userId: 'user-1' },
    global: { plugins: [pinia], stubs: quasarStubs },
  });
  return { wrapper, store: userHouseStore() };
}

describe('NewHouseDialog', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('validates the house name on blur', async () => {
    const { wrapper, store } = mountDialog();
    const checkCreate = vi.spyOn(store, 'checkCreate').mockResolvedValue();

    await wrapper.get('input').trigger('blur');

    expect(checkCreate).toHaveBeenCalledOnce();
  });

  it('creates the house, reloads the list, and closes', async () => {
    const { wrapper, store } = mountDialog();
    const createHouse = vi.spyOn(store, 'createHouse').mockResolvedValue('house-1');
    const listUserHouses = vi.spyOn(store, 'listUserHouses').mockResolvedValue(undefined);
    const reset = vi.spyOn(store, 'reset');

    await wrapper.get('input').setValue('Cabin');
    const create = wrapper.findAll('button').find((button) => button.text() === 'Create house');
    await create?.trigger('click');
    await flushPromises();

    expect(createHouse).toHaveBeenCalledOnce();
    expect(listUserHouses).toHaveBeenCalledWith('user-1');
    expect(reset).toHaveBeenCalled();
    expect(wrapper.emitted('close')).toBeTruthy();
  });

  it('disables create when the name is invalid and closes without creating', async () => {
    const { wrapper, store } = mountDialog();
    const createHouse = vi.spyOn(store, 'createHouse').mockResolvedValue('house-1');
    store.errors = new Map([['name', ['Required']]]);
    await wrapper.vm.$nextTick();

    const create = wrapper.findAll('button').find((button) => button.text() === 'Create house');
    expect(create?.attributes('disabled')).toBeDefined();
    expect(wrapper.get('.error').text()).toBe('Required');

    await wrapper.findAll('button').find((button) => button.text() === 'Close')?.trigger('click');

    expect(createHouse).not.toHaveBeenCalled();
    expect(wrapper.emitted('close')).toHaveLength(1);
  });
});
