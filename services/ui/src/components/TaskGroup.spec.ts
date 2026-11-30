import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import TaskGroup from 'src/components/TaskGroup.vue';
import { Task } from 'src/stores/taskStore';
import { AppUser } from 'src/stores/userStore';
import { quasarStubs } from 'src/test/stubs';

const user: AppUser = {
  userId: 'user-1',
  email: 'ada@example.com',
  firstName: 'Ada',
  lastName: 'Lovelace',
  sub: 'auth0|ada',
  picture: null,
  nickname: null,
};

function task(id: string, completedAt: string | null = null): Task {
  return {
    id,
    chore: {
      id: 'chore-1',
      name: `Chore ${id}`,
      description: 'Wash them',
      cadence: 'WEEKLY',
      startDate: '2026-01-01',
      endDate: '2026-12-31',
    },
    user,
    dueDate: '2026-11-11',
    completedAt,
  };
}

function mountGroup(tasks: Task[], extra: Record<string, unknown> = {}) {
  return mount(TaskGroup, {
    props: { title: 'This week', tasks, ...extra },
    global: {
      stubs: {
        ...quasarStubs,
        TaskCard: {
          name: 'TaskCard',
          props: ['task', 'completed', 'pastDue', 'demoMode'],
          emits: ['refresh', 'update', 'delete'],
          template: '<article class="task">{{ task.chore.name }}</article>',
        },
      },
    },
  });
}

describe('TaskGroup', () => {
  it('renders nothing when there are no tasks', () => {
    const wrapper = mountGroup([]);

    expect(wrapper.text()).toBe('');
  });

  it('renders the title and one card per task', () => {
    const wrapper = mountGroup([task('task-1'), task('task-2', '2026-11-01T00:00:00.000Z')], {
      pastDue: true,
      demoMode: true,
    });

    expect(wrapper.get('.text-h6').text()).toBe('This week');
    expect(wrapper.get('.text-h6').classes()).toContain('text-negative');
    const cards = wrapper.findAllComponents({ name: 'TaskCard' });
    expect(cards).toHaveLength(2);
    expect(cards[0].props('completed')).toBe(false);
    expect(cards[0].props('pastDue')).toBe(true);
    expect(cards[1].props('completed')).toBe(true);
    expect(cards[1].props('pastDue')).toBe(false);
    expect(cards[0].props('demoMode')).toBe(true);
  });

  it('forwards card events', async () => {
    const wrapper = mountGroup([task('task-1')]);
    const card = wrapper.getComponent({ name: 'TaskCard' });

    await card.vm.$emit('refresh');
    await card.vm.$emit('update', 'task-1', true, '2026-11-11');
    await card.vm.$emit('delete', 'task-1');

    expect(wrapper.emitted('refresh')).toHaveLength(1);
    expect(wrapper.emitted('update')?.[0]).toEqual(['task-1', true, '2026-11-11']);
    expect(wrapper.emitted('delete')?.[0]).toEqual(['task-1']);
  });
});
