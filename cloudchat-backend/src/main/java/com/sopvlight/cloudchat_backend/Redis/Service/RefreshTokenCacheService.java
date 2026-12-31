package com.sopvlight.cloudchat_backend.Redis.Service;

import java.time.Duration;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

@Service
public class RefreshTokenCacheService {

    private static final String TOKEN_PREFIX = "auth:rt:token:";
    private static final String USER_PREFIX  = "auth:rt:user:";

    private final StringRedisTemplate redis;
    private final Duration refreshTtl;

    public RefreshTokenCacheService(
            StringRedisTemplate redis,
            @Value("${software.jwt.refresh.life:3600000000}") long refreshLifeMs) {
        this.redis = redis;
        this.refreshTtl = Duration.ofMillis(refreshLifeMs);
    }

    public void save(int userId, String tokenHash) {
        // Optional single-session enforcement: revoke any prior token for this user
        revokeByUserId(userId);

        String tokenKey = TOKEN_PREFIX + tokenHash;
        String userKey  = USER_PREFIX + userId;

        redis.opsForValue().set(tokenKey, String.valueOf(userId), refreshTtl);
        redis.opsForValue().set(userKey, tokenHash, refreshTtl);
    }

    public Integer findUserIdByHash(String tokenHash) {
        String raw = redis.opsForValue().get(TOKEN_PREFIX + tokenHash);
        if (raw == null) return null;
        try {
            return Integer.parseInt(raw);
        } catch (NumberFormatException e) {
            return null;
        }
    }

    public void revokeByHash(String tokenHash) {
        if (tokenHash == null) return;
        String rawUserId = redis.opsForValue().getAndDelete(TOKEN_PREFIX + tokenHash);
        if (rawUserId != null) {
            String currentHash = redis.opsForValue().get(USER_PREFIX + rawUserId);
            if (tokenHash.equals(currentHash)) {
                redis.delete(USER_PREFIX + rawUserId);
            }
        }
    }

    public void revokeByUserId(int userId) {
        String userKey = USER_PREFIX + userId;
        String existingHash = redis.opsForValue().getAndDelete(userKey);
        if (existingHash != null) {
            redis.delete(TOKEN_PREFIX + existingHash);
        }
    }
}
