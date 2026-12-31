import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { DirectMessageThreadLightDTO } from '../dtos/thread.dto';
import { chatApi } from '../hooks/chatApi';

const THREAD_STORAGE_KEY = 'cloudchat-thread-storage';

interface ThreadState {
  activeThreadId: number | null;
  threads: DirectMessageThreadLightDTO[];
  isLoadingThreads: boolean;
  setActiveThreadId: (id: number | null) => void;
  fetchThreads: () => Promise<void>;
  connectThread: (username: string) => Promise<number>;
  addThread: (thread: DirectMessageThreadLightDTO) => void;
  reset: () => void;
}

export const useThreadStore = create<ThreadState>()(
  persist(
    (set, get) => ({
      activeThreadId: null,
      threads: [],
      isLoadingThreads: false,

      setActiveThreadId: (id) => set({ activeThreadId: id }),

      fetchThreads: async () => {
        set({ isLoadingThreads: true });
        try {
          const threads = await chatApi.getAllChats();
          set((state) => {
            const hasActiveThread =
              state.activeThreadId !== null &&
              threads.some((t) => t.id === state.activeThreadId);

            return {
              threads,
              activeThreadId: hasActiveThread ? state.activeThreadId : null,
            };
          });
        } catch (error) {
          console.error('Error fetching chat threads:', error);
        } finally {
          set({ isLoadingThreads: false });
        }
      },

      connectThread: async (username: string) => {
        try {
          const threadId = await chatApi.createDirectMessageThread(username);
          await get().fetchThreads();
          return threadId;
        } catch (error) {
          console.error('Failed to connect with user:', error);
          throw error;
        }
      },

      addThread: (thread) => {
        set((state) => {
          const threadExists = state.threads.some((t) => t.id === thread.id);
          if (threadExists) return state;

          return {
            threads: [thread, ...state.threads],
          };
        });
      },

      reset: () => {
        set({
          activeThreadId: null,
          threads: [],
          isLoadingThreads: false,
        });
        if (typeof window !== 'undefined') {
          window.localStorage.removeItem(THREAD_STORAGE_KEY);
        }
      },
    }),
    {
      name: THREAD_STORAGE_KEY,
      partialize: (state) => ({ activeThreadId: state.activeThreadId }),
    }
  )
);