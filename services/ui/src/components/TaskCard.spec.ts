import { flushPromises, mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import TaskCard from 'src/components/TaskCard.vue';
import { Task, taskStore } from 'src/stores/taskStore';
import { AppUser } from 'src/stores/userStore';

vi.mock('quasar', () => ({
  useQuasar: () => ({
    dialog: () => ({ onOk: () => undefined }),
  }),
}));

const user: AppUser = {
  userId: 'user-1',
  email: 'ada@example.com',
  firstName: 'Ada',
  lastName: 'Lovelace',
  sub: 'auth0|ada',
  picture: null,
  nickname: null,
};

const task: Task = {
  id: 'task-1',
  chore: {
    id: 'chore-1',
    name: 'Dishes',
    description: 'Wash them',
    cadence: 'WEEKLY',
    startDate: '2026-01-01',
    endDate: '2026-12-31',
  },
  user,
  dueDate: '2026-11-11',
  completedAt: null,
};

function mountCard(demoMode = false) {
  return mount(TaskCard, {
    props: { task, completed: false, demoMode },
    global: {
      plugins: [createPinia()],
      stubs: {
        QCard: { template: '<div><slot /></div>' },
        QCardSection: { template: '<div><slot /></div>' },
        QCardActions: { template: '<div><slot /></div>' },
        QSpace: true,
        QBtn: true,
        QBadge: true,
        QSeparator: true,
        QCheckbox: {
          name: 'QCheckbox',
          props: ['modelValue'],
          emits: ['update:modelValue'],
          template: '<button class="complete" @click="$emit(\'update:modelValue\', true)" />',
        },
      },
    },
  });
}

describe('TaskCard', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('sends the completion to the store with the task user', async () => {
    const wrapper = mountCard();
    const store = taskStore();
    const update = vi.spyOn(store, 'updateTask').mockResolvedValue();

    await wrapper.get('button.complete').trigger('click');
    await flushPromises();

    expect(update).toHaveBeenCalledWith(task.id, true, task.dueDate, user.userId);
    expect(wrapper.emitted('refresh')).toBeUndefined();
  });

  it('updates demo tasks locally', async () => {
    const wrapper = mountCard(true);
    const store = taskStore();
    const update = vi.spyOn(store, 'updateTask').mockResolvedValue();

    await wrapper.get('button.complete').trigger('click');

    expect(update).not.toHaveBeenCalled();
    expect(wrapper.emitted('update')?.[0]).toEqual([task.id, true, task.dueDate]);
    expect(wrapper.emitted('refresh')).toHaveLength(1);
  });
});
