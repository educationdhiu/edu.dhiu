import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  VALIDATION_LIMITS,
  type ContactMessage,
  type ContactMessageInput,
  type MessageStatus,
} from '../types';
import { assertEmail, clampString, normalizeId } from './validation';

const COLLECTION = 'messages';
const RATE_LIMIT_KEY = 'dhiu_elm_contact_submissions_v1';
const COOLDOWN_MS = 45_000;
const WINDOW_MS = 10 * 60_000;
const MAX_IN_WINDOW = 3;

function readSubmissionTimestamps(): number[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RATE_LIMIT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const now = Date.now();
    return parsed.filter((ts): ts is number => typeof ts === 'number' && now - ts < WINDOW_MS);
  } catch {
    return [];
  }
}

function recordSubmissionTimestamp(): void {
  if (typeof window === 'undefined') return;
  try {
    const recent = readSubmissionTimestamps();
    recent.push(Date.now());
    window.localStorage.setItem(RATE_LIMIT_KEY, JSON.stringify(recent));
  } catch {
    // Ignore storage quota errors in restricted browsing contexts
  }
}

export function checkMessageRateLimit(): { allowed: boolean; waitSeconds: number } {
  const recent = readSubmissionTimestamps();
  const now = Date.now();

  if (recent.length > 0) {
    const last = recent[recent.length - 1];
    if (now - last < COOLDOWN_MS) {
      return { allowed: false, waitSeconds: Math.ceil((COOLDOWN_MS - (now - last)) / 1000) };
    }
  }

  if (recent.length >= MAX_IN_WINDOW) {
    const oldest = recent[0];
    return { allowed: false, waitSeconds: Math.ceil((WINDOW_MS - (now - oldest)) / 1000) };
  }

  return { allowed: true, waitSeconds: 0 };
}

export function validateContactMessageInput(input: ContactMessageInput): ContactMessageInput {
  const name = clampString(input.name, VALIDATION_LIMITS.messageNameMax);
  const email = assertEmail(input.email);
  const subject = clampString(input.subject, VALIDATION_LIMITS.messageSubjectMax);
  const message = clampString(input.message, VALIDATION_LIMITS.messageBodyMax);

  if (name.length < VALIDATION_LIMITS.messageNameMin) {
    throw new Error('Please enter your full name.');
  }
  if (subject.length < VALIDATION_LIMITS.messageSubjectMin) {
    throw new Error('Please provide a brief subject line.');
  }
  if (message.length < VALIDATION_LIMITS.messageBodyMin) {
    throw new Error('Please enter a message of at least 10 characters.');
  }

  return { name, email, subject, message };
}

export async function createContactMessage(input: ContactMessageInput): Promise<string> {
  const rate = checkMessageRateLimit();
  if (!rate.allowed) {
    throw new Error(
      `You have recently sent an inquiry. Please wait ${rate.waitSeconds} seconds before sending another message.`,
    );
  }

  const payload = validateContactMessageInput(input);
  const randomSuffix = Math.random().toString(36).slice(2, 10);
  const id = normalizeId(`msg-${Date.now()}-${randomSuffix}`);

  try {
    await setDoc(doc(db, COLLECTION, id), {
      ...payload,
      status: 'unread' as MessageStatus,
      createdAt: serverTimestamp(),
    });
    recordSubmissionTimestamp();
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${COLLECTION}/${id}`);
  }
}

export function subscribeContactMessages(
  onData: (messages: ContactMessage[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    collection(db, COLLECTION),
    (snapshot) => {
      const items: ContactMessage[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ContactMessage, 'id'>),
      }));
      items.sort((a, b) => {
        const aMs = typeof a.createdAt?.toMillis === 'function' ? a.createdAt.toMillis() : 0;
        const bMs = typeof b.createdAt?.toMillis === 'function' ? b.createdAt.toMillis() : 0;
        return bMs - aMs;
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, COLLECTION);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function updateMessageStatus(id: string, status: MessageStatus): Promise<void> {
  const safeId = normalizeId(id);
  try {
    await updateDoc(doc(db, COLLECTION, safeId), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${COLLECTION}/${safeId}`);
  }
}

export async function deleteContactMessage(id: string): Promise<void> {
  const safeId = normalizeId(id);
  try {
    await deleteDoc(doc(db, COLLECTION, safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${COLLECTION}/${safeId}`);
  }
}
