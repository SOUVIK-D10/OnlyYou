import { Client, type StompSubscription } from '@stomp/stompjs';
import { useAuthStore } from '../state/useAuthStore';
import { useMessageStore } from '../state/useMessageStore';
import { useThreadStore } from '../state/useThreadStore';
import type { DirectMessageThreadLightDTO } from '../dtos/thread.dto';
import { createStompClient } from '../components/WSUtils';
import { ThreadUpdateType, type ThreadUpdateEnvelop } from '../dtos/ws.envelop.dto';

const MAX_RETRY_ATTEMPTS = 15;
const RETRY_DELAY_MS = 1000;

class WebSocketService {
  private client: Client | null = null;
  private currentSubscription: StompSubscription | null = null;
  private newThreadSubscription: StompSubscription | null = null;

  private threadRetryTimer: number | null = null;
  private newThreadRetryTimer: number | null = null;
  private threadRetryCount = 0;
  private newThreadRetryCount = 0;
  private desiredThreadId: number | null = null;
  private wantNewThreads = false;
  private isDisconnecting = false;

  public connect() {
    this.isDisconnecting = false;

    if (this.client && this.client.active) return;

    const token = useAuthStore.getState().token;
    if (!token) {
      console.warn('Cannot connect to WebSocket: No auth token available.');
      return;
    }

    const client = createStompClient(token);
    const previousOnConnect = client.onConnect;

    client.onConnect = (frame) => {
      previousOnConnect?.(frame);
      if (this.isDisconnecting || this.client !== client) return;

      this.threadRetryCount = 0;
      this.newThreadRetryCount = 0;

      if (this.desiredThreadId !== null) {
        this.subscribeToThread(this.desiredThreadId);
      }
      if (this.wantNewThreads) {
        this.subscribeForNewThreads();
      }
    };

    this.client = client;
    this.client.activate();
  }

  public subscribeToThread(threadId: number) {
    this.desiredThreadId = threadId;
    this.clearThreadRetryTimer();

    if (this.isDisconnecting) return;

    if (!this.client || !this.client.connected) {
      if (this.threadRetryCount >= MAX_RETRY_ATTEMPTS) {
        console.warn(`STOMP thread subscription #${threadId} gave up after ${MAX_RETRY_ATTEMPTS} retries.`);
        return;
      }
      this.threadRetryCount += 1;
      console.warn('STOMP client not connected yet. Waiting for connection...(thread)');
      this.threadRetryTimer = window.setTimeout(() => {
        this.threadRetryTimer = null;
        if (!this.isDisconnecting && this.desiredThreadId === threadId) {
          this.subscribeToThread(threadId);
        }
      }, RETRY_DELAY_MS);
      return;
    }

    this.threadRetryCount = 0;

    if (this.currentSubscription) {
      this.currentSubscription.unsubscribe();
      this.currentSubscription = null;
    }

    this.currentSubscription = this.client.subscribe(`/topic/thread/${threadId}`, (message) => {
      try {
        const envelop = JSON.parse(message.body) as ThreadUpdateEnvelop;
        switch (envelop.type) {
          case ThreadUpdateType.CREATED:
            useMessageStore.getState().addMessage(threadId, envelop.payload);
            break;
          case ThreadUpdateType.READ:
            useMessageStore.getState().markMessagesRead(threadId, envelop.payload);
            break;
          case ThreadUpdateType.DELETED:
            useMessageStore.getState().removeMessage(threadId, envelop.payload);
            break;
        }
      } catch (error) {
        console.error('Failed to parse incoming WebSocket message body:', error);
      }
    });
  }

  public subscribeForNewThreads() {
    this.wantNewThreads = true;
    this.clearNewThreadRetryTimer();

    if (this.isDisconnecting) return;

    const username = useAuthStore.getState().username;

    if (!this.client || !this.client.connected || !username) {
      if (this.newThreadRetryCount >= MAX_RETRY_ATTEMPTS) {
        console.warn(`STOMP new-thread subscription gave up after ${MAX_RETRY_ATTEMPTS} retries.`);
        return;
      }
      this.newThreadRetryCount += 1;
      console.warn('STOMP client or username not ready. Retrying new thread subscription...(new thread)');
      this.newThreadRetryTimer = window.setTimeout(() => {
        this.newThreadRetryTimer = null;
        if (!this.isDisconnecting && this.wantNewThreads) {
          this.subscribeForNewThreads();
        }
      }, RETRY_DELAY_MS);
      return;
    }

    this.newThreadRetryCount = 0;

    if (this.newThreadSubscription) {
      this.newThreadSubscription.unsubscribe();
      this.newThreadSubscription = null;
    }

    this.newThreadSubscription = this.client.subscribe(`/topic/${username}/new/thread`, (message) => {
      try {
        const threadDTO: DirectMessageThreadLightDTO = JSON.parse(message.body);
        useThreadStore.getState().addThread(threadDTO);
        console.log('[ALERT] New Thread Connection');
      } catch (error) {
        console.error('Failed to parse incoming WebSocket message body:', error);
      }
    });
  }

  public disconnect() {
    this.isDisconnecting = true;
    this.desiredThreadId = null;
    this.wantNewThreads = false;
    this.threadRetryCount = 0;
    this.newThreadRetryCount = 0;

    this.clearThreadRetryTimer();
    this.clearNewThreadRetryTimer();

    if (this.currentSubscription) {
      this.currentSubscription.unsubscribe();
      this.currentSubscription = null;
    }

    if (this.newThreadSubscription) {
      this.newThreadSubscription.unsubscribe();
      this.newThreadSubscription = null;
    }

    if (this.client) {
      const clientToStop = this.client;
      this.client = null;
      void clientToStop.deactivate();
    }
  }

  private clearThreadRetryTimer() {
    if (this.threadRetryTimer !== null) {
      window.clearTimeout(this.threadRetryTimer);
      this.threadRetryTimer = null;
    }
  }

  private clearNewThreadRetryTimer() {
    if (this.newThreadRetryTimer !== null) {
      window.clearTimeout(this.newThreadRetryTimer);
      this.newThreadRetryTimer = null;
    }
  }
}

export const wsService = new WebSocketService();