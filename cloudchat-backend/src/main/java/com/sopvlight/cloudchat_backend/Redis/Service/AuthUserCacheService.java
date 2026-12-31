package com.sopvlight.cloudchat_backend.Redis.Service;


import java.time.Duration;
import java.util.Optional;

import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import com.sopvlight.cloudchat_backend.Users.Entity.Role;

import tools.jackson.databind.ObjectMapper;

@Service
public class AuthUserCacheService {

    private static final String PREFIX = "auth:user:";
    private static final Duration TTL = Duration.ofMinutes(3);

    private final StringRedisTemplate redis;
    private final ObjectMapper mapper;

    public AuthUserCacheService(StringRedisTemplate redis, ObjectMapper mapper) {
        this.redis = redis;
        this.mapper = mapper;
    }

    public record CachedUser(int id, String username, String email, Role role) {
    }

    public Optional<CachedUser> get(String username) {
        String raw = redis.opsForValue().get(PREFIX + username.toLowerCase());
        if (raw == null) return Optional.empty();
        try {
            return Optional.of(mapper.readValue(raw, CachedUser.class));
        } catch (Exception e) {
            return Optional.empty();
        }
    }

    public void put(CachedUser user) {
        try {
            redis.opsForValue().set(
                    PREFIX + user.username().toLowerCase(),
                    mapper.writeValueAsString(user),
                    TTL);
        } catch (Exception ignored) {
        }
    }

    public void evict(String username) {
        if (username != null) {
            redis.delete(PREFIX + username.toLowerCase());
        }
    }
}