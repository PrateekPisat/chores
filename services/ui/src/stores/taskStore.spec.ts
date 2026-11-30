import { AxiosError } from 'axios';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api, ValidationError } from 'src/boot/axios';
import { flushPromises } from '@vue/test-utils';
import { Chore, Task, taskStore } from 'src/stores/taskStore';
import { AppUser } from 'src/stores/userStore';

function validationError(errors: Record<string, string[]>) {
  return new ValidationError({ response: { data: errors } } as AxiosError);
}

const user: AppUser = {
  userId: 'user-1',
  email: 'ada@example.com',
  firstName: 'Ada',
  lastName: 'Lovelace',
  sub: 'auth0|ada',
  picture: null,
  nickname: null,
};

function task(overrides: Partial<Task> = {}): Task {
  return {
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
    ...overrides,
  };
}

describe('taskStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.restoreAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  it('loads tasks for a user', async () => {
    const tasks = [task()];
    vi.spyOn(api, 'get').mockResolvedValue({ data: tasks });

    const store = taskStore();
    await store.fetchTasks(user.userId);

    expect(api.get).toHaveBeenCalledWith('/user/user-1/tasks');
    expect(store.tasks).toEqual(tasks);
    expect(store.loading).toBe(false);
    expect(store.errors).toBeNull();
  });

  it('records an error when loading tasks fails', async () => {
    vi.spyOn(api, 'get').mockRejectedValue(new Error('down'));

    const store = taskStore();
    await store.fetchTasks(user.userId);

    expect(store.tasks).toEqual([]);
    expect(store.errors?.get('fetchTasks')).toEqual(['Failed to fetch tasks']);
    expect(store.loading).toBe(false);
  });

  it('refetches the user tasks after marking one completed', async () => {
    const pending = task();
    const completed = task({ completedAt: '2026-11-11T12:00:00.000Z' });
    vi.spyOn(api, 'put').mockResolvedValue({ data: { id: pending.id } });
    vi.spyOn(api, 'get').mockResolvedValue({ data: [completed] });

    const store = taskStore();
    store.tasks = [pending];
    await store.updateTask(pending.id, true, pending.dueDate, user.userId);
    await flushPromises();

    expect(api.put).toHaveBeenCalledWith(`/task/${pending.id}`, {
      completedAt: expect.any(Date),
      dueDate: pending.dueDate,
    });
    expect(api.get).toHaveBeenCalledWith('/user/user-1/tasks');
    expect(api.put.mock.invocationCallOrder[0]).toBeLessThan(api.get.mock.invocationCallOrder[0]);
    expect(store.tasks).toEqual([completed]);
    expect(store.loading).toBe(false);
  });

  it('uses the task owner when no user id is passed', async () => {
    vi.spyOn(api, 'put').mockResolvedValue({ data: { id: 'task-1' } });
    vi.spyOn(api, 'get').mockResolvedValue({ data: [] });

    const store = taskStore();
    store.tasks = [task()];
    await store.updateTask('task-1', false, '2026-11-12');
    await flushPromises();

    expect(api.put).toHaveBeenCalledWith('/task/task-1', {
      completedAt: null,
      dueDate: '2026-11-12',
    });
    expect(api.get).toHaveBeenCalledWith('/user/user-1/tasks');
  });

  it('does not refetch when the update fails', async () => {
    vi.spyOn(api, 'put').mockRejectedValue(new Error('nope'));
    vi.spyOn(api, 'get');

    const store = taskStore();
    store.tasks = [task()];
    await store.updateTask('task-1', true, '2026-11-11', user.userId);

    expect(api.get).not.toHaveBeenCalled();
    expect(store.tasks).toEqual([task()]);
    expect(store.errors?.get('updateTask')).toEqual(['Failed to update task']);
    expect(store.loading).toBe(false);
  });

  it('deletes a task', async () => {
    vi.spyOn(api, 'delete').mockResolvedValue({ data: {} });

    const store = taskStore();
    store.tasks = [task()];
    await store.deleteTask('task-1');

    expect(api.delete).toHaveBeenCalledWith('/task/task-1');
    expect(store.tasks).toEqual([task()]);
    expect(store.loading).toBe(false);
  });

  it('records an error when deleting a task fails', async () => {
    vi.spyOn(api, 'delete').mockRejectedValue(new Error('nope'));

    const store = taskStore();
    await store.deleteTask('task-1');

    expect(store.errors?.get('deleteTask')).toEqual(['Failed to delete task']);
    expect(store.loading).toBe(false);
  });

  it('clears errors when a new chore is valid', async () => {
    vi.spyOn(api, 'post').mockResolvedValue({ data: {} });

    const store = taskStore();
    store.errors = new Map([['name', ['Required']]]);
    await store.checkCreateChore();

    expect(api.post).toHaveBeenCalledWith('/chore/choreValidate', store.newChore);
    expect(store.errors).toBeNull();
    expect(store.loading).toBe(false);
  });

  it('keeps validation errors for a new chore', async () => {
    vi.spyOn(api, 'post').mockRejectedValue(validationError({ name: ['Required'] }));

    const store = taskStore();
    await store.checkCreateChore();

    expect(store.errors?.get('name')).toEqual(['Required']);
    expect(store.getErrors('name')).toBe('Required');
    expect(store.loading).toBe(false);
  });

  it('validates a distribution', async () => {
    vi.spyOn(api, 'post').mockResolvedValue({ data: {} });

    const store = taskStore();
    await store.checkCreateDistribution(['user-1'], 'chore-1');

    expect(api.post).toHaveBeenCalledWith('/chore/distributionValidate', {
      userIds: ['user-1'],
      choreId: 'chore-1',
    });
    expect(store.errors).toBeNull();
  });

  it('loads a chore distribution', async () => {
    const distribution = { chore: { id: 'chore-1' }, users: [user] };
    vi.spyOn(api, 'get').mockResolvedValue({ data: distribution });

    const store = taskStore();
    await expect(store.getDistribution('chore-1')).resolves.toEqual(distribution);
    expect(api.get).toHaveBeenCalledWith('/chore/chore-1/distribution');
    expect(store.loading).toBe(false);
  });

  it('returns no users when a distribution cannot be loaded', async () => {
    vi.spyOn(api, 'get').mockRejectedValue(new Error('missing'));

    const store = taskStore();
    await expect(store.getDistribution('chore-1')).resolves.toEqual([]);
    expect(store.errors?.get('getDistribution')).toEqual(['Failed to get distribution']);
  });

  it('creates and updates a distribution', async () => {
    vi.spyOn(api, 'post').mockResolvedValue({ data: {} });
    vi.spyOn(api, 'put').mockResolvedValue({ data: {} });

    const store = taskStore();
    await store.createDistribution(['user-1'], 'chore-1');
    await store.updateDistribution(['user-1', 'user-2'], 'chore-1');

    expect(api.post).toHaveBeenCalledWith('/chore/chore-1/distribution', { userIds: ['user-1'] });
    expect(api.put).toHaveBeenCalledWith('/chore/chore-1/distribution', {
      userIds: ['user-1', 'user-2'],
      choreId: 'chore-1',
    });
    expect(store.errors).toBeNull();
  });

  it('records distribution write failures', async () => {
    vi.spyOn(api, 'post').mockRejectedValue(new Error('nope'));
    vi.spyOn(api, 'put').mockRejectedValue(new Error('nope'));

    const store = taskStore();
    await store.createDistribution(['user-1'], 'chore-1');
    expect(store.errors?.get('createDistribution')).toEqual(['Failed to create distribution']);

    await store.updateDistribution(['user-1'], 'chore-1');
    expect(store.errors?.get('updateDistribution')).toEqual(['Failed to update distribution']);
    expect(store.loading).toBe(false);
  });

  it('creates a chore and clears the form', async () => {
    vi.spyOn(api, 'post').mockResolvedValue({ data: { id: 'chore-1' } });

    const store = taskStore();
    store.newChore = {
      name: 'Dishes',
      description: 'Wash them',
      cadence: 'WEEKLY',
      startDate: '2026-01-01',
      endDate: '2026-12-31',
      houseId: 'house-1',
    };
    await store.createChore();

    expect(api.post).toHaveBeenCalledWith('/chore', {
      name: 'Dishes',
      description: 'Wash them',
      cadence: 'WEEKLY',
      startDate: '2026-01-01',
      endDate: '2026-12-31',
      houseId: 'house-1',
    });
    expect(store.newChore).toEqual({
      name: '',
      description: '',
      cadence: '',
      startDate: '',
      endDate: '',
      houseId: '',
    });
  });

  it('keeps the form when creating a chore fails', async () => {
    vi.spyOn(api, 'post').mockRejectedValue(new Error('nope'));

    const store = taskStore();
    store.newChore.name = 'Dishes';
    await store.createChore();

    expect(store.newChore.name).toBe('Dishes');
    expect(store.errors?.get('createChore')).toEqual(['Failed to create chore']);
  });

  it('lists chores for a user', async () => {
    const chores: Chore[] = [
      {
        id: 'chore-1',
        name: 'Dishes',
        description: 'Wash them',
        cadence: 'WEEKLY',
        startDate: '2026-01-01',
        endDate: '2026-12-31',
      },
    ];
    vi.spyOn(api, 'get').mockResolvedValue({ data: chores });

    const store = taskStore();
    await store.listChores('user-1');

    expect(api.get).toHaveBeenCalledWith('/user/user-1/chores');
    expect(store.chores).toEqual(chores);
    expect(store.loading).toBe(false);
  });

  it('records an error when listing chores fails', async () => {
    vi.spyOn(api, 'get').mockRejectedValue(new Error('down'));

    const store = taskStore();
    await expect(store.listChores('user-1')).resolves.toEqual([]);
    expect(store.errors?.get('listChores')).toEqual(['Failed to list chores']);
  });

  it('resets the form and stored errors', () => {
    const store = taskStore();
    store.newChore.name = 'Dishes';
    store.errors = new Map([['name', ['Required']]]);

    store.reset();

    expect(store.newChore.name).toBe('');
    expect(store.errors).toBeNull();
    expect(store.getErrors('name')).toBe('');
  });
});
