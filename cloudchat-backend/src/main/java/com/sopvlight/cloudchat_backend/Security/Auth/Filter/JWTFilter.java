package com.sopvlight.cloudchat_backend.Security.Auth.Filter;

import java.io.IOException;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import com.sopvlight.cloudchat_backend.Redis.Service.AccessTokenBlacklistService;
import com.sopvlight.cloudchat_backend.Redis.Service.AuthUserCacheService;
import com.sopvlight.cloudchat_backend.Redis.Service.AuthUserCacheService.CachedUser;
import com.sopvlight.cloudchat_backend.Security.Auth.Model.UserData;
import com.sopvlight.cloudchat_backend.Security.Auth.Service.JWTService;
import com.sopvlight.cloudchat_backend.Standards.Links;
import com.sopvlight.cloudchat_backend.Users.Entity.Users;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@Component
public class JWTFilter extends OncePerRequestFilter {

    private final JWTService jwtService;
    private final UserDetailsService userService;
    private final AuthUserCacheService authUserCache;
    private final AccessTokenBlacklistService blacklistService;

    @Autowired
    public JWTFilter(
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
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getServletPath();
        for (String p : Links.PUBLIC_ENDPOINTS) {
            if (p.equals(path)) {
                return true;
            }
        }
        return false;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {

        if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
            filterChain.doFilter(request, response);
            return;
        }

        String authHeader = request.getHeader("Authorization");
        if (authHeader != null && authHeader.regionMatches(true, 0, "Bearer ", 0, 7)) {
            String token = authHeader.substring(7).trim();
            if (!token.isEmpty()) {
                try {
                    // Single parse: verifies HMAC signature + expiration
                    Claims claims = jwtService.extractAllClaims(token);
                    String subject = claims.getSubject();

                    if (subject != null && SecurityContextHolder.getContext().getAuthentication() == null) {
                        if (blacklistService.isBlacklisted(token)) {
                            SecurityContextHolder.clearContext();
                            request.setAttribute(
                                    "expired_exception_message",
                                    "Token has been revoked. Please log in again.");
                        } else {
                            UserDetails details = resolveUserDetails(subject);
                            if (jwtService.isValidToken(token, details)) {
                                UsernamePasswordAuthenticationToken authToken =
                                        new UsernamePasswordAuthenticationToken(
                                                details, null, details.getAuthorities());
                                authToken.setDetails(
                                        new WebAuthenticationDetailsSource().buildDetails(request));
                                SecurityContextHolder.getContext().setAuthentication(authToken);
                            }
                        }
                    }
                } catch (ExpiredJwtException e) {
                    SecurityContextHolder.clearContext();
                    request.setAttribute(
                            "expired_exception_message",
                            "Your token has expired. Please log in again.");
                } catch (JwtException | AuthenticationException e) {
                    SecurityContextHolder.clearContext();
                    request.setAttribute("expired_exception_message", "Invalid Token");
                }
            }
        }

        filterChain.doFilter(request, response);
    }

    private UserDetails resolveUserDetails(String username) {
        Optional<CachedUser> cached = authUserCache.get(username);
        if (cached.isPresent()) {
            CachedUser c = cached.get();
            Users snapshot = new Users();
            snapshot.setId(c.id());
            snapshot.setUsername(c.username());
            snapshot.setEmail(c.email());
            // Populate snapshot role from c.role() if UserData derives authorities from Users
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