package com.sopvlight.cloudchat_backend.Security.Auth.Service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import com.sopvlight.cloudchat_backend.Security.Auth.Model.UserData;
import com.sopvlight.cloudchat_backend.Users.Entity.Users;
import com.sopvlight.cloudchat_backend.Users.Repo.UserRepo;

@Service 
public class UserDetailsServiceImpl implements UserDetailsService  {
    private final UserRepo db;
    @Autowired
    public UserDetailsServiceImpl(
            UserRepo db
    ){
        this.db=db;
    }
    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        Users user = db.findByUsername(username);
        if (user == null) {
            throw new UsernameNotFoundException("Username not registered");
        }
        return new UserData(user);
    }
}
