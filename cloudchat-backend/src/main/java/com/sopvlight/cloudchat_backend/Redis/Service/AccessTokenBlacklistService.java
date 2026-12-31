package com.sopvlight.cloudchat_backend.Redis.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.util.HexFormat;

import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

@Service
public class AccessTokenBlacklistService {

    private static final String PREFIX = "auth:bl:access:";

    private final StringRedisTemplate redis;

    public AccessTokenBlacklistService(StringRedisTemplate redis) {
        this.redis = redis;
    }

    public void blacklist(String token, Duration remainingTtl) {
        if (token == null || token.isBlank() || remainingTtl.isZero() || remainingTtl.isNegative()) {
            return;
        }
        redis.opsForValue().set(PREFIX + sha256(token), "1", remainingTtl);
    }

    public boolean isBlacklisted(String token) {
        if (token == null || token.isBlank()) {
            return false;
        }
        return Boolean.TRUE.equals(redis.hasKey(PREFIX + sha256(token)));
    }

    private String sha256(String input) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(input.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }
}
