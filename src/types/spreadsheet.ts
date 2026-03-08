import type { Timestamp } from 'firebase/firestore';

export type CellId = string; // e.g. "A1"

export interface SpreadsheetDocument {
  id: string;
  title: string;
  authorName: string;
  authorId?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface CellFormatting {
  bold?: boolean;
  color?: string;
}

export interface CellData {
  id: CellId;
  value: string;
  format?: CellFormatting;
}

export interface PresenceUser {
  id: string;
  displayName: string;
  color: string;
  isOnline: boolean;
  lastActiveAt?: Timestamp | null;
  currentCellId?: string | null;
}

