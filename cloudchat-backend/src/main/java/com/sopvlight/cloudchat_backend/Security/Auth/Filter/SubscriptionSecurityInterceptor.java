package com.sopvlight.cloudchat_backend.Security.Auth.Filter;

import java.security.Principal;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

import com.sopvlight.cloudchat_backend.Exception.GeneralException;
import com.sopvlight.cloudchat_backend.Security.Auth.Model.UserData;
import com.sopvlight.cloudchat_backend.Threads.Service.ThreadLookUpService;

@Component
public class SubscriptionSecurityInterceptor implements ChannelInterceptor {

    private static final String TOPIC_THREAD_PREFIX = "/topic/thread/";
    private static final String TOPIC_PREFIX = "/topic/";
    private static final String NEW_THREAD_SUFFIX = "/new/thread";

    private final ThreadLookUpService threadService;

    @Autowired
    public SubscriptionSecurityInterceptor(ThreadLookUpService threadService) {
        this.threadService = threadService;
    }

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor =
                MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        if (accessor == null) {
            return message;
        }

        StompCommand command = accessor.getCommand();
        if (command == null) {
            return message;
        }

        if (StompCommand.SEND.equals(command)) {
            String dest = accessor.getDestination();
            if (dest == null || !dest.startsWith("/app/")) {
                throw new AccessDeniedException("Direct publish to broker destination is forbidden");
            }
            return message;
        }

        if (StompCommand.SUBSCRIBE.equals(command)) {
            String destination = accessor.getDestination();

            if (destination == null
                    || destination.isBlank()
                    || destination.contains("*")
                    || destination.contains(">")) {
                throw new AccessDeniedException("Invalid subscription destination");
            }

            UserData currentUser = resolveCurrentUser(accessor.getUser());

            if (destination.startsWith(TOPIC_THREAD_PREFIX)) {
                String[] parts = destination.split("/");
                if (parts.length != 4) {
                    throw new AccessDeniedException("Invalid subscription destination");
                }

                long threadId;
                try {
                    threadId = Long.parseLong(parts[3]);
                } catch (NumberFormatException e) {
                    throw new AccessDeniedException("Invalid thread ID in subscription destination");
                }

                boolean isParticipant;
                try {
                    isParticipant = threadService
                            .getThreadById(threadId)
                            .validateListeningPermissions(currentUser.getUserId());
                } catch (GeneralException e) {
                    throw new AccessDeniedException("Thread not found or user not authorized");
                }

                if (!isParticipant) {
                    throw new AccessDeniedException("Unauthorized subscription to thread " + threadId);
                }
            } else if (destination.startsWith(TOPIC_PREFIX)
                    && destination.endsWith(NEW_THREAD_SUFFIX)) {
                int start = TOPIC_PREFIX.length();
                int end = destination.length() - NEW_THREAD_SUFFIX.length();
                if (end <= start) {
                    throw new AccessDeniedException("Invalid notification topic");
                }

                String username = destination.substring(start, end);
                if (username.isBlank() || !username.equals(currentUser.getUsername())) {
                    throw new AccessDeniedException("Not Authorized to access");
                }
            } else {
                throw new AccessDeniedException("Invalid subscription destination");
            }
        }

        return message;
    }

    private UserData resolveCurrentUser(Principal principal) {
        if (!(principal instanceof Authentication auth) || !auth.isAuthenticated()) {
            throw new AccessDeniedException("Unauthenticated subscription request");
        }
        if (!(auth.getPrincipal() instanceof UserData userData)) {
            throw new AccessDeniedException("Unsupported principal type");
        }
        return userData;
    }
}