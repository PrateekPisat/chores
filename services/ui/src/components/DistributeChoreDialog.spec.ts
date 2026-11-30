import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import DistributeChoreDialog from 'src/components/DistributeChoreDialog.vue';
import { taskStore } from 'src/stores/taskStore';
import { AppUser, userUserStore } from 'src/stores/userStore';
import { quasarStubs } from 'src/test/stubs';

const assignee: AppUser = {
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
  const wrapper = mount(DistributeChoreDialog, {
    props: { card: true, userId: 'user-1' },
    global: { plugins: [pinia], stubs: quasarStubs },
  });
  return { wrapper, tasks: taskStore(), users: userUserStore() };
}

function button(wrapper: ReturnType<typeof mountDialog>['wrapper'], label: string) {
  return wrapper.findAll('button').find((item) => item.text() === label);
}

describe('DistributeChoreDialog', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('loads chores when the dialog opens', async () => {
    const { wrapper, tasks } = mountDialog();
    const listChores = vi.spyOn(tasks, 'listChores').mockImplementation(async () => {
      tasks.chores = [
        {
          id: 'chore-1',
          name: 'Dishes',
          description: 'Wash them',
          cadence: 'WEEKLY',
          startDate: '2026-01-01',
          endDate: '2026-12-31',
        },
      ];
    });

    await wrapper.getComponent({ name: 'QDialog' }).vm.$emit('before-show');
    await flushPromises();

    expect(listChores).toHaveBeenCalledWith('user-1');
    expect(wrapper.text()).toContain('Dishes');
    expect(button(wrapper, 'Create Distribution')?.exists()).toBe(true);
  });

  it('creates a distribution when the chore has none', async () => {
    const { wrapper, tasks, users } = mountDialog();
    vi.spyOn(users, 'searchUser').mockResolvedValue([assignee]);
    vi.spyOn(tasks, 'getDistribution').mockResolvedValue([]);
    const createDistribution = vi.spyOn(tasks, 'createDistribution').mockResolvedValue();
    const check = vi.spyOn(tasks, 'checkCreateDistribution').mockResolvedValue();

    await wrapper.getComponent({ name: 'QSelect' }).vm.$emit('update:modelValue', 'chore-1');
    await flushPromises();
    await wrapper.get('select').trigger('blur');

    expect(users.searchUser).toHaveBeenCalledWith(null, 'chore-1');
    expect(tasks.getDistribution).toHaveBeenCalledWith('chore-1');
    expect(check).toHaveBeenCalled();

    await button(wrapper, 'Create Distribution')?.trigger('click');
    await flushPromises();

    expect(createDistribution).toHaveBeenCalledWith([], 'chore-1');
    expect(wrapper.emitted('close')).toHaveLength(1);
  });

  it('updates a distribution that already has users', async () => {
    const { wrapper, tasks, users } = mountDialog();
    vi.spyOn(users, 'searchUser').mockResolvedValue([assignee]);
    vi.spyOn(tasks, 'getDistribution').mockResolvedValue({ users: [assignee] });
    const updateDistribution = vi.spyOn(tasks, 'updateDistribution').mockResolvedValue();

    await wrapper.getComponent({ name: 'QSelect' }).vm.$emit('update:modelValue', 'chore-1');
    await flushPromises();

    expect(button(wrapper, 'Update Distribution')?.exists()).toBe(true);

    await button(wrapper, 'Update Distribution')?.trigger('click');
    await flushPromises();

    expect(updateDistribution).toHaveBeenCalledWith(['user-2'], 'chore-1');
    expect(wrapper.emitted('close')).toHaveLength(1);
  });
});
