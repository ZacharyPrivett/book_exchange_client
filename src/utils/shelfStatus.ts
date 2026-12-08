import type { ShelfStatus } from '../types/book';

export const SHELF_STATUS_OPTIONS: { value: ShelfStatus; label: string }[] = [
  { value: 'WantToRead', label: 'Wants to Read' },
  { value: 'CurrentlyReading', label: 'Currently Reading' },
  { value: 'Read', label: 'Read' },
];

export const getShelfStatusLabel = (status: string): string =>
  SHELF_STATUS_OPTIONS.find((option) => option.value === status)?.label ?? status;
