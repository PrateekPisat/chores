import { AxiosError } from 'axios';
import { describe, expect, it } from 'vitest';
import { ValidationError } from 'src/boot/axios';
import { dueDay, groupByDue, handleError, startOfWeek } from 'src/utils';

describe('startOfWeek', () => {
  it('starts the week on Monday', () => {
    expect(startOfWeek(new Date(2026, 10, 11))).toEqual(new Date(2026, 10, 9));
    expect(startOfWeek(new Date(2026, 10, 15))).toEqual(new Date(2026, 10, 9));
  });
});

describe('dueDay', () => {
  it('uses the calendar date from an ISO string', () => {
    expect(dueDay('2026-11-11T23:30:00.000Z')).toEqual(new Date(2026, 10, 11));
  });
});

describe('groupByDue', () => {
  const now = new Date(2026, 10, 11);

  function item(dueDate: string) {
    return { id: dueDate, dueDate };
  }

  it('splits tasks into past due, this week, this month, and later', () => {
    const groups = groupByDue(
      [
        item('2026-11-08'),
        item('2026-11-11'),
        item('2026-11-15'),
        item('2026-11-20'),
        item('2026-12-01'),
      ],
      now
    );

    expect(groups.pastDue.map((task) => task.dueDate)).toEqual(['2026-11-08']);
    expect(groups.thisWeek.map((task) => task.dueDate)).toEqual(['2026-11-11', '2026-11-15']);
    expect(groups.thisMonth.map((task) => task.dueDate)).toEqual(['2026-11-20']);
    expect(groups.later.map((task) => task.dueDate)).toEqual(['2026-12-01']);
  });
});

describe('handleError', () => {
  it('returns validation errors from the API', () => {
    const error = new ValidationError({ response: { data: { name: ['Required'] } } } as AxiosError);
    expect(handleError(error).get('name')).toEqual(['Required']);
  });

  it('rethrows errors that are not validation failures', () => {
    const error = new AxiosError('network');
    expect(() => handleError(error)).toThrow(error);
  });
});
