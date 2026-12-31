package com.sopvlight.cloudchat_backend.Users.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.util.HexFormat;
import java.util.Set;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Lazy;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sopvlight.cloudchat_backend.Exception.GeneralException;
import com.sopvlight.cloudchat_backend.Message.Service.MessageService;
import com.sopvlight.cloudchat_backend.Redis.Service.AccessTokenBlacklistService;
import com.sopvlight.cloudchat_backend.Redis.Service.RefreshTokenCacheService;
import com.sopvlight.cloudchat_backend.Security.Auth.AuthErrors.AuthorizationFailureException;
import com.sopvlight.cloudchat_backend.Security.Auth.Service.JWTService;
import com.sopvlight.cloudchat_backend.Security.Auth.Service.RefreshTokenService;
import com.sopvlight.cloudchat_backend.Standards.Time;
import com.sopvlight.cloudchat_backend.Users.DTO.SignInDTO;
import com.sopvlight.cloudchat_backend.Users.DTO.SignUpDTO;
import com.sopvlight.cloudchat_backend.Users.DTO.TokenDTO;
import com.sopvlight.cloudchat_backend.Users.Entity.Users;
import com.sopvlight.cloudchat_backend.Users.Repo.UserRepo;

import io.jsonwebtoken.JwtException;

@Service
public class UserService {

    private final UserRepo db;
    private final RefreshTokenService rtService;
    private final RefreshTokenCacheService refreshTokenCache;
    private final AccessTokenBlacklistService accessTokenBlacklist;
    private final JWTService jwtService;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final Logger log = LoggerFactory.getLogger(UserService.class);

    @Autowired
    public UserService(
            UserRepo db,
            RefreshTokenService rtService,
            RefreshTokenCacheService refreshTokenCache,
            AccessTokenBlacklistService accessTokenBlacklist,
            JWTService jwtService,
            PasswordEncoder passwordEncoder,
            @Lazy AuthenticationManager authenticationManager) {
        this.db = db;
        this.rtService = rtService;
        this.refreshTokenCache = refreshTokenCache;
        this.accessTokenBlacklist = accessTokenBlacklist;
        this.jwtService = jwtService;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
    }

    @Transactional
    public HttpStatus register(SignUpDTO dto) throws GeneralException {
        if (db.findByEmail(dto.email()) != null) {
            throw new GeneralException("409:Email already exists");
        }
        if (db.findByUsername(dto.username()) != null) {
            throw new GeneralException("409:Username already exists");
        }

        Users user = new Users(
                dto.email(),
                dto.username(),
                passwordEncoder.encode(dto.password()));
        db.save(user);
        return HttpStatus.CREATED;
    }

    @Transactional
    public TokenDTO login(SignInDTO dto) throws AuthorizationFailureException {
        Authentication auth = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(dto.username(), dto.password()));
        if (!auth.isAuthenticated()) {
            throw new AuthorizationFailureException("Incorrect username or password");
        }

        Users user = db.findByUsername(dto.username());
        if (user == null) {
            throw new AuthorizationFailureException("user not found");
        }

        user.setLastLogin(Time.now());
        db.save(user);
        return generateToken(user.getUsername(), user.getId());
    }

    public String generateSha256(String input) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(input.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new RuntimeException("SHA-256 algorithm not found", e);
        }
    }

    private TokenDTO generateToken(String subject, int id) {
        String accessToken = jwtService.generateToken(subject);
        String refreshToken = rtService.generateToken(subject);
        String refreshTokenHash = generateSha256(refreshToken);
        refreshTokenCache.save(id, refreshTokenHash);
        return new TokenDTO(accessToken, refreshToken, subject);
    }

    public TokenDTO refresh(String refreshToken) throws AuthorizationFailureException {
        if (refreshToken == null || refreshToken.isBlank() || rtService.isTokenExpired(refreshToken)) {
            throw new AuthorizationFailureException("Invalid Token");
        }

        String tokenHash = generateSha256(refreshToken);
        Integer cachedUserId = refreshTokenCache.findUserIdByHash(tokenHash);
        if (cachedUserId == null) {
            throw new AuthorizationFailureException("Invalid Token");
        }

        Users user = db.findById(cachedUserId)
                .orElseThrow(() -> new AuthorizationFailureException("Invalid User"));

        String tokenSubject = rtService.extractUserName(refreshToken);
        if (tokenSubject == null || !tokenSubject.equals(user.getUsername())) {
            refreshTokenCache.revokeByHash(tokenHash);
            throw new AuthorizationFailureException("Invalid User");
        }

        // Rotate: invalidate old refresh token before issuing a replacement
        refreshTokenCache.revokeByHash(tokenHash);
        return generateToken(user.getUsername(), user.getId());
    }

    public void endSession(UserDetails usd, String bearerAccessToken) throws AuthorizationFailureException {
        if (usd == null) {
            throw new AuthorizationFailureException("Invalid User");
        }
        Users user = db.findByUsername(usd.getUsername());
        if (user == null) {
            throw new AuthorizationFailureException("Invalid User");
        }

        refreshTokenCache.revokeByUserId(user.getId());
        blacklistAccessToken(bearerAccessToken);
    }

    private void blacklistAccessToken(String bearerOrRawToken) {
        if (bearerOrRawToken == null || bearerOrRawToken.isBlank()) {

            return;
        }
        String token = bearerOrRawToken.regionMatches(true, 0, "Bearer ", 0, 7)
                ? bearerOrRawToken.substring(7).trim()
                : bearerOrRawToken.trim();
        if (token.isEmpty()) {
            log.debug("Empty :)");
            return;
        }
        try {
            Duration remainingTtl = jwtService.getRemainingTtl(token);
            accessTokenBlacklist.blacklist(token, remainingTtl);
            log.debug("Token gone");
        } catch (JwtException ignored) {
            log.error(token+" is malformed or other issue");
            // Expired or malformed token needs no blacklist entry
        }
    }

    public int getUserIdByUsername(String username) throws GeneralException {
        Users user = db.findByUsername(username);
        if (user == null) {
            throw new GeneralException("400:User not found");
        }
        return user.getId();
    }

    public Set<Integer> getUserIdsByUsernames(Set<String> usernames) throws GeneralException {
        Set<Integer> ids = db.fetchAllIdsByUsernames(usernames);
        if (ids.isEmpty()) {
            throw new GeneralException("400:Users not found");
        }
        return ids;
    }

    public String getUsernameByUserId(int userId) throws GeneralException {
        Users user = db.findById(userId)
                .orElseThrow(() -> new GeneralException("400:User not found"));
        return user.getUsername();
    }

    public Set<String> getUsernameByUserId(Set<Integer> ids) throws GeneralException {
        Set<String> usernames = db.fetchAllUsernamesByIds(ids);
        if (usernames.isEmpty()) {
            throw new GeneralException("404:No Participants");
        }
        return usernames;
    }
}