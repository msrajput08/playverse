package playverse;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.*;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.*;
import org.springframework.web.socket.config.annotation.*;
import org.springframework.web.socket.handler.TextWebSocketHandler;

// Private, casual two-seat rooms. Only numeric actions cross the wire.
// Clients apply identical game rules to the same ordered event stream.
@Configuration
@EnableWebSocket
class Rooms extends TextWebSocketHandler implements WebSocketConfigurer {
    private final ObjectMapper json = new ObjectMapper();
    private final Map<String, List<WebSocketSession>> rooms = new HashMap<>();

    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        registry.addHandler(this, "/room/*/*");
    }

    private String key(WebSocketSession session) {
        return session.getUri().getPath();
    }

    @Override
    public synchronized void afterConnectionEstablished(WebSocketSession s) throws Exception {
        String path = key(s);
        if (!path.matches("/room/[a-z]{2,20}/[a-f0-9]{24}") || rooms.size() >= 2000 && !rooms.containsKey(path)) {
            s.close(CloseStatus.POLICY_VIOLATION);
            return;
        }
        var seats = rooms.computeIfAbsent(path, ignored -> new ArrayList<>());
        if (seats.size() >= 2) {
            s.close(CloseStatus.POLICY_VIOLATION);
            return;
        }
        s.setTextMessageSizeLimit(128);
        s.sendMessage(new TextMessage("{\"seat\":" + seats.size() + "}"));
        seats.add(s);
        if (seats.size() == 2) for (var peer : seats) peer.sendMessage(new TextMessage("{\"ready\":true}"));
    }

    @Override
    protected synchronized void handleTextMessage(WebSocketSession s, TextMessage m) throws Exception {
        var peers = rooms.get(key(s));
        if (peers == null || peers.size() != 2 || !peers.contains(s)) return;
        var action = json.readTree(m.getPayload());
        if (action == null || !action.isInt() || action.asInt() < -1 || action.asInt() > 99999) return;
        var event = new TextMessage("{\"from\":" + peers.indexOf(s) + ",\"move\":" + action.asInt() + "}");
        for (var peer : peers) peer.sendMessage(event);
    }

    @Override
    public synchronized void afterConnectionClosed(WebSocketSession s, CloseStatus status) throws Exception {
        var peers = rooms.get(key(s));
        if (peers == null || !peers.contains(s)) return;
        rooms.remove(key(s));
        for (var peer : peers) if (peer != s && peer.isOpen()) peer.close(CloseStatus.NORMAL);
    }
}
