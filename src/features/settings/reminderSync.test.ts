import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { runMigrations } from '../../db/migrations';
import { categories } from '../../db/schema';
import { createBillPaymentRepository } from '../bill/billPaymentRepository';
import { createBillRepository } from '../bill/billRepository';
import { createTaskRepository } from '../task/taskRepository';
import { cancelAllReminders, rescheduleAllReminders } from './reminderSync';

let mockUuidCounter = 0;
jest.mock('expo-crypto', () => ({
  randomUUID: jest.fn(() => `uuid-${++mockUuidCounter}`),
}));

let mockNotificationCounter = 0;
const mockScheduleNotificationAsync = jest.fn((..._args: unknown[]) =>
  Promise.resolve(`notif-${++mockNotificationCounter}`)
);
const mockCancelScheduledNotificationAsync = jest.fn((..._args: unknown[]) => Promise.resolve());
jest.mock('expo-notifications', () => ({
  requestPermissionsAsync: jest.fn(() => Promise.resolve()),
  setNotificationChannelAsync: jest.fn(() => Promise.resolve()),
  scheduleNotificationAsync: (...args: unknown[]) => mockScheduleNotificationAsync(...args),
  cancelScheduledNotificationAsync: (...args: unknown[]) => mockCancelScheduledNotificationAsync(...args),
  SchedulableTriggerInputTypes: { DATE: 'date' },
  AndroidImportance: { MAX: 5 },
}));

describe('reminderSync', () => {
  beforeEach(() => {
    mockUuidCounter = 0;
    mockNotificationCounter = 0;
    mockScheduleNotificationAsync.mockClear();
    mockCancelScheduledNotificationAsync.mockClear();
  });

  function setup() {
    const sqlite = new Database(':memory:');
    const db = drizzle(sqlite);
    runMigrations(db);
    db.insert(categories)
      .values({ id: 'c1', name: 'Bills', icon: 'card', color: '#000', type: 'expense', createdAt: new Date() })
      .run();
    return db;
  }

  it('cancels every scheduled bill and task reminder and clears their notificationId', async () => {
    const db = setup();
    const billRepo = createBillRepository(db);
    const taskRepo = createTaskRepository(db);
    const bill = await billRepo.create({
      name: 'Listrik',
      amount: 100000,
      dueDate: new Date(2026, 8, 1),
      recurrence: 'once',
      recurrenceEndDate: null,
      maxPayments: null,
    });
    await billRepo.update(bill.id, { notificationId: 'existing-bill-notif' });
    const task = await taskRepo.create({
      title: 'Bayar cicilan',
      dueDate: new Date(2026, 8, 1),
      priority: 'high',
      recurrence: 'once',
      recurrenceEndDate: null,
      maxOccurrences: null,
    });
    await taskRepo.update(task.id, { notificationId: 'existing-task-notif' });

    await cancelAllReminders(db);

    expect(mockCancelScheduledNotificationAsync).toHaveBeenCalledWith('existing-bill-notif');
    expect(mockCancelScheduledNotificationAsync).toHaveBeenCalledWith('existing-task-notif');
    expect((await billRepo.findById(bill.id))?.notificationId).toBeNull();
    expect((await taskRepo.findById(task.id))?.notificationId).toBeNull();
  });

  it('does not try to cancel reminders that were never scheduled', async () => {
    const db = setup();
    const billRepo = createBillRepository(db);
    await billRepo.create({
      name: 'Listrik',
      amount: 100000,
      dueDate: new Date(2026, 8, 1),
      recurrence: 'once',
      recurrenceEndDate: null,
      maxPayments: null,
    });

    await cancelAllReminders(db);

    expect(mockCancelScheduledNotificationAsync).not.toHaveBeenCalled();
  });

  it('reschedules a fresh reminder for every active bill and task', async () => {
    const db = setup();
    const billRepo = createBillRepository(db);
    const taskRepo = createTaskRepository(db);
    const bill = await billRepo.create({
      name: 'Listrik',
      amount: 100000,
      dueDate: new Date(2026, 8, 1),
      recurrence: 'once',
      recurrenceEndDate: null,
      maxPayments: null,
    });
    const task = await taskRepo.create({
      title: 'Bayar cicilan',
      dueDate: new Date(2026, 8, 1),
      priority: 'high',
      recurrence: 'once',
      recurrenceEndDate: null,
      maxOccurrences: null,
    });

    await rescheduleAllReminders(db);

    expect(mockScheduleNotificationAsync).toHaveBeenCalledTimes(2);
    expect((await billRepo.findById(bill.id))?.notificationId).toBe('notif-1');
    expect((await taskRepo.findById(task.id))?.notificationId).toBe('notif-2');
  });

  it('does not reschedule a bill or task whose recurrence has already ended', async () => {
    const db = setup();
    const billRepo = createBillRepository(db);
    await billRepo.create({
      name: 'Cicilan lunas',
      amount: 100000,
      dueDate: new Date(2020, 0, 1),
      recurrence: 'once',
      recurrenceEndDate: null,
      maxPayments: null,
    });
    // Mark it paid directly via bill_payments so its recurrence has ended.
    const paymentRepo = createBillPaymentRepository(db);
    const [created] = await billRepo.findAll();
    await paymentRepo.create({ billId: created.id, paidAt: new Date() });

    await rescheduleAllReminders(db);

    expect(mockScheduleNotificationAsync).not.toHaveBeenCalled();
  });
});
