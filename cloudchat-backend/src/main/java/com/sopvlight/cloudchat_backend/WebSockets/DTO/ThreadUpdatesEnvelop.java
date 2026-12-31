package com.sopvlight.cloudchat_backend.WebSockets.DTO;

public record ThreadUpdatesEnvelop<T>(
    ThreadEnvelopType type,
    T payload
){
    
}
