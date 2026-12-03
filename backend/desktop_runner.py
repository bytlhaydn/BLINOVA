import sys
from threading import Thread
import uvicorn


def main():
    server = uvicorn.Server(uvicorn.Config("backend.main:app", host="127.0.0.1", port=8000, timeout_graceful_shutdown=5))

    def listen():
        for line in sys.stdin:
            if line.strip() == "STOP":
                break
        print("[SYSTEM] Graceful backend shutdown requested", flush=True)
        server.should_exit = True

    Thread(target=listen, daemon=True).start()
    server.run()
    if not server.started:
        raise SystemExit(1)

if __name__ == "__main__":
    main()
