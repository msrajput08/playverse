package playverse;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import java.util.*;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import org.springframework.dao.DuplicateKeyException;

@SpringBootApplication(exclude = UserDetailsServiceAutoConfiguration.class)
@RestController
@RequestMapping("/api")
public class Playverse {
    public static void main(String[] args) {
        SpringApplication.run(Playverse.class, args);
    }

    @Bean
    SecurityFilterChain security(HttpSecurity http) throws Exception {
        // Keep Spring's session CSRF protection for every write.
        return http.authorizeHttpRequests(auth -> auth.anyRequest().permitAll()).build();
    }

    private final JdbcTemplate db;
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder(11);
    private final ObjectMapper json;

    public Playverse(JdbcTemplate db, ObjectMapper json) {
        this.db = db;
        this.json = json;
        db.execute("create table if not exists players (handle varchar(24) primary key, hash varchar(100) not null, progress text not null)");
    }

    @GetMapping("/me")
    Map<String,Object> me(HttpServletRequest request, CsrfToken csrf) throws Exception {
        String name = (String) request.getSession().getAttribute("player");
        var result = new HashMap<String,Object>();
        result.put("token", csrf.getToken());
        if (name != null) {
            result.put("name", name);
            result.put("data", json.readTree(db.queryForObject("select progress from players where handle=?", String.class, name)));
        }
        return result;
    }

    record Credentials(String name, String password, boolean register) {}

    @PostMapping("/login")
    void login(@RequestBody Credentials input, HttpServletRequest request) {
        String name = Objects.toString(input.name, "").toLowerCase(Locale.ROOT);
        if (!name.matches("[a-z0-9_]{3,24}") || input.password == null ||
            input.password.length() < 10 || input.password.getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        if (input.register) {
            try {
                db.update("insert into players values(?,?,?)", name, encoder.encode(input.password), "{}");
            } catch (DuplicateKeyException e) {
                throw new ResponseStatusException(HttpStatus.CONFLICT);
            }
        } else {
            var hashes = db.queryForList("select hash from players where handle=?", String.class, name);
            if (hashes.isEmpty() || !encoder.matches(input.password, hashes.getFirst()))
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }
        request.getSession();
        request.changeSessionId();
        request.getSession().setAttribute("player", name);
    }

    @PostMapping("/progress")
    void save(@RequestBody Map<String, Object> data, HttpServletRequest request) throws Exception {
        String name = (String) request.getSession().getAttribute("player");
        if (name == null || !name.equals(data.remove("name"))) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        String state = json.writeValueAsString(data);
        if (state.length() > 64000) throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE);
        db.update("update players set progress=? where handle=?", state, name);
    }

    @PostMapping("/logout")
    void logout(HttpServletRequest request) {
        request.getSession().invalidate();
    }

    @DeleteMapping("/me")
    void delete(HttpServletRequest request) {
        db.update("delete from players where handle=?", request.getSession().getAttribute("player"));
        request.getSession().invalidate();
    }
}
