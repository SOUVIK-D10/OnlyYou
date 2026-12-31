package com.sopvlight.cloudchat_backend.WebSockets.Service;

import java.util.HashMap;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;

import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import com.sopvlight.cloudchat_backend.Message.DTO.MessageDTO;
import com.sopvlight.cloudchat_backend.Threads.DTO.DirectMessageThreadLightDTO;
import com.sopvlight.cloudchat_backend.WebSockets.DTO.ThreadEnvelopType;
import com.sopvlight.cloudchat_backend.WebSockets.DTO.ThreadUpdatesEnvelop;

@Service
public class BroadcastService {
    private final Logger log= LoggerFactory.getLogger(BroadcastService.class);
    @Autowired
    private SimpMessagingTemplate messagingTemplate;
    public void sendMessage(Long threadId, MessageDTO dto) {
        String destination = "/topic/thread/" + threadId;
        ThreadUpdatesEnvelop<MessageDTO> envelop = new ThreadUpdatesEnvelop<MessageDTO>(ThreadEnvelopType.MESSAGE_CREATED, dto);
        messagingTemplate.convertAndSend(destination, envelop);
    }
    public void newThreadNotification(String username, DirectMessageThreadLightDTO dto){
        String destination="/topic/"+username+"/new/thread";
        messagingTemplate.convertAndSend(destination,dto);
    }
    public void msgReadSignal(Long threadId, List<Long> ids){
        String destination = "/topic/thread/" + threadId;
        ThreadUpdatesEnvelop<List<Long>> envelop = new ThreadUpdatesEnvelop<List<Long>>(ThreadEnvelopType.READ_RECEIPT, ids);
        messagingTemplate.convertAndSend(destination, envelop);
    }
    public void msgDeleteSignal(Long threadId, Long id){
        String destination = "/topic/thread/" + threadId;
        ThreadUpdatesEnvelop<Long> envelop = new ThreadUpdatesEnvelop<>(ThreadEnvelopType.MESSAGE_DELETED, id);
        messagingTemplate.convertAndSend(destination, envelop);
    }
    // public <T> void msgStatusUpdateBroadcast(String field, T currentStatus, Long threadId){
    //     HashMap<String,Object> payload = new HashMap<>();
    //     payload.put("field", field);
    //     payload.put("status", currentStatus);
    //     String destination = "/topic/thread/" + threadId +"/updates";
    //     messagingTemplate.convertAndSend(destination, (Object) payload);
    // }
}
