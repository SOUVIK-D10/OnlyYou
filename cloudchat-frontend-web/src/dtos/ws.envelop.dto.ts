import type { MessageDTO } from "./message.dto";

export type ThreadUpdateEnvelop =
  | { type: 'MESSAGE_CREATED'; payload: MessageDTO }
  | { type: 'READ_RECEIPT'; payload: number[] }
  | { type: 'MESSAGE_DELETED'; payload: number };

export const ThreadUpdateType = {
    CREATED:"MESSAGE_CREATED", 
    DELETED:"MESSAGE_DELETED",
    READ:"READ_RECEIPT"
} as const;