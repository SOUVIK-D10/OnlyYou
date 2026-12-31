package com.sopvlight.cloudchat_backend.Security.Auth.Filter;

import java.util.Optional;

import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.stereotype.Component;

import com.sopvlight.cloudchat_backend.Redis.Service.AccessTokenBlacklistService;
import com.sopvlight.cloudchat_backend.Redis.Service.AuthUserCacheService;
import com.sopvlight.cloudchat_backend.Redis.Service.AuthUserCacheService.CachedUser;
import com.sopvlight.cloudchat_backend.Security.Auth.Model.UserData;
import com.sopvlight.cloudchat_backend.Security.Auth.Service.JWTService;
import com.sopvlight.cloudchat_backend.Users.Entity.Users;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;

@Component
public class WebSocketAuthInterceptor implements ChannelInterceptor {

    private final JWTService jwtService;
    private final UserDetailsService userService;
    private final AuthUserCacheService authUserCache;
    private final AccessTokenBlacklistService blacklistService;

    public WebSocketAuthInterceptor(
            JWTService jwtService,
            UserDetailsService userService,
            AuthUserCacheService authUserCache,
            AccessTokenBlacklistService blacklistService) {
        this.jwtService = jwtService;
        this.userService = userService;
        this.authUserCache = authUserCache;
        this.blacklistService = blacklistService;
    }

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor =
                MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);

        if (accessor == null || !StompCommand.CONNECT.equals(accessor.getCommand())) {
            return message;
        }

        String authHeader = accessor.getFirstNativeHeader("Authorization");
        if (authHeader == null || !authHeader.regionMatches(true, 0, "Bearer ", 0, 7)) {
            throw new AccessDeniedException("Unauthorized attempt to connect");
        }

        String token = authHeader.substring(7).trim();
        if (token.isEmpty()) {
            throw new AccessDeniedException("Unauthorized attempt to connect");
        }

        try {
            // Verifies signature + expiration in one pass
            Claims claims = jwtService.extractAllClaims(token);
            String username = claims.getSubject();

            if (username == null || username.isBlank()) {
                throw new AccessDeniedException("Unauthorized attempt to connect");
            }

            if (blacklistService.isBlacklisted(token)) {
                throw new AccessDeniedException("Token has been revoked");
            }

            UserDetails userDetails = resolveUserDetails(username);
            if (!jwtService.isValidToken(token, userDetails)) {
                throw new AccessDeniedException("Unauthorized attempt to connect");
            }

            UsernamePasswordAuthenticationToken authentication =
                    new UsernamePasswordAuthenticationToken(
                            userDetails, null, userDetails.getAuthorities());
            accessor.setUser(authentication);
            return message;
        } catch (JwtException | AuthenticationException e) {
            throw new AccessDeniedException("Unauthorized attempt to connect");
        }
    }

    private UserDetails resolveUserDetails(String username) {
        Optional<CachedUser> cached = authUserCache.get(username);
        if (cached.isPresent()) {
            CachedUser c = cached.get();
            // Build a lightweight Users/UserData view without hitting Postgres
            Users snapshot = new Users();
            snapshot.setId(c.id());
            snapshot.setUsername(c.username());
            snapshot.setEmail(c.email());
            // Map c.role() to your Role enum if UserData derives authorities from Users
            return new UserData(snapshot);
        }

        UserDetails loaded = userService.loadUserByUsername(username);
        if (loaded instanceof UserData userData) {
            authUserCache.put(new CachedUser(
                    userData.getUserId(),
                    userData.getUsername(),
                    userData.getEmail(),
                    userData.getRole()));
        }
        return loaded;
    }
}