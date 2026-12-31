package com.sopvlight.cloudchat_backend.WebSockets.EventListeners;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.context.event.EventListener;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;
import org.springframework.web.socket.messaging.SessionSubscribeEvent;
import org.springframework.web.socket.messaging.SessionUnsubscribeEvent;

@Component
public class ActiveThreadRegistry {
    private final ConcurrentHashMap<String, Map<String, Long>> active = new ConcurrentHashMap<>();

    @EventListener
    public void onSubscribe(SessionSubscribeEvent event) {
        StompHeaderAccessor acc = StompHeaderAccessor.wrap(event.getMessage());
        String username = acc.getUser() != null ? acc.getUser().getName() : null;
        String dest = acc.getDestination();
        String subId = acc.getSubscriptionId();

        if (username != null && dest != null && dest.startsWith("/topic/thread/")) {
            Long threadId = Long.parseLong(dest.substring("/topic/thread/".length()));
            active.computeIfAbsent(username, k -> new ConcurrentHashMap<>())
                    .put(subId, threadId);
        }
    }

    @EventListener
    public void onUnsubscribe(SessionUnsubscribeEvent event) {
        StompHeaderAccessor acc = StompHeaderAccessor.wrap(event.getMessage());
        String username = acc.getUser() != null ? acc.getUser().getName() : null;
        String subId = acc.getSubscriptionId();
        if (username != null && subId != null) {
            Map<String, Long> subs = active.get(username);
            if (subs != null) subs.remove(subId);
        }
    }

    @EventListener
    public void onDisconnect(SessionDisconnectEvent event) {
        StompHeaderAccessor acc = StompHeaderAccessor.wrap(event.getMessage());
        String username = acc.getUser() != null ? acc.getUser().getName() : null;
        if (username != null) active.remove(username);
    }

    public boolean isViewingThread(String username, Long threadId) {
        Map<String, Long> subs = active.get(username);
        return subs != null && subs.containsValue(threadId);
    }
}