import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import CreateChoreDialog from 'src/components/CreateChoreDialog.vue';
import { userHouseStore } from 'src/stores/houseStore';
import { taskStore } from 'src/stores/taskStore';
import { quasarStubs } from 'src/test/stubs';

function mountDialog() {
  const pinia = createPinia();
  setActivePinia(pinia);
  const wrapper = mount(CreateChoreDialog, {
    props: { card: true, userId: 'user-1' },
    global: { plugins: [pinia], stubs: quasarStubs },
  });
  return { wrapper, tasks: taskStore(), houses: userHouseStore() };
}

describe('CreateChoreDialog', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('loads the user houses when the dialog opens', async () => {
    const { wrapper, houses } = mountDialog();
    const listUserHouses = vi.spyOn(houses, 'listUserHouses').mockImplementation(async () => {
      houses.houses = [{ id: 'house-1', name: 'Home' }];
    });

    await wrapper.getComponent({ name: 'QDialog' }).vm.$emit('before-show');
    await flushPromises();

    expect(listUserHouses).toHaveBeenCalledWith('user-1');
    expect(wrapper.text()).toContain('Home');
  });

  it('validates the chore when a field blurs', async () => {
    const { wrapper, tasks } = mountDialog();
    const checkCreateChore = vi.spyOn(tasks, 'checkCreateChore').mockResolvedValue();

    await wrapper.get('input').trigger('blur');

    expect(checkCreateChore).toHaveBeenCalledOnce();
  });

  it('closes after a chore is created', async () => {
    const { wrapper, tasks } = mountDialog();
    tasks.newChore.name = 'Dishes';
    const createChore = vi.spyOn(tasks, 'createChore').mockResolvedValue();

    const create = wrapper.findAll('button').find((button) => button.text() === 'Create chore');
    await create?.trigger('click');
    await flushPromises();

    expect(createChore).toHaveBeenCalledOnce();
    expect(tasks.newChore.name).toBe('');
    expect(wrapper.emitted('close')).toHaveLength(1);
  });

  it('stays open when creating a chore fails', async () => {
    const { wrapper, tasks } = mountDialog();
    vi.spyOn(tasks, 'createChore').mockImplementation(async () => {
      tasks.errors = new Map([['name', ['Required']]]);
    });

    const create = wrapper.findAll('button').find((button) => button.text() === 'Create chore');
    await create?.trigger('click');
    await flushPromises();

    expect(wrapper.emitted('close')).toBeUndefined();
    expect(wrapper.get('.error').text()).toBe('Required');
  });
});
