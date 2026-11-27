import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.file.Files;
import java.nio.file.Path;

public class Main {
    public static void main(String[] args) throws IOException {
        if (!Files.isRegularFile(Path.of("index.html"))
                || !Files.isRegularFile(Path.of("atlas.js"))) {
            throw new IOException("Run java Main.java from the orbit-atlas folder.");
        }

        var server = HttpServer.create(
            new InetSocketAddress("127.0.0.1", 8000), 0
        );

        server.createContext("/", exchange -> {
            try (exchange) {
                if (!exchange.getRequestMethod().equals("GET")) {
                    exchange.getResponseHeaders().set("Allow", "GET");
                    exchange.sendResponseHeaders(405, -1);
                    return;
                }

                String filename;
                String contentType;

                switch (exchange.getRequestURI().getPath()) {
                    case "/", "/index.html" -> {
                        filename = "index.html";
                        contentType = "text/html; charset=utf-8";
                    }
                    case "/atlas.js" -> {
                        filename = "atlas.js";
                        contentType = "text/javascript; charset=utf-8";
                    }
                    default -> {
                        exchange.sendResponseHeaders(404, -1);
                        return;
                    }
                }

                byte[] content = Files.readAllBytes(Path.of(filename));
                exchange.getResponseHeaders().set("Content-Type", contentType);
                exchange.sendResponseHeaders(200, content.length);
                exchange.getResponseBody().write(content);
            }
        });

        server.start();
        System.out.println("Orbit Atlas is running at http://127.0.0.1:8000");
    }
}