import socket
import sys
import time

def check_port(host, port, protocol_name):
    print(f"Testing {protocol_name} on {host}:{port} ... ", end="")
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
            sock.settimeout(2.0)
            result = sock.connect_ex((host, port))
            if result == 0:
                print("CONNECTED")
                return True
            else:
                print(f"FAILED (Error Code: {result})")
                return False
    except Exception as e:
        print(f"ERROR: {e}")
        return False

def main():
    print("Bridge Server Connection Debugger")
    print("====================================")
    
    tcp_ok = check_port("127.0.0.1", 921, "TCP (Launch Monitor)")
    ws_ok = check_port("127.0.0.1", 8765, "WebSocket (Game Client)")
    
    print("====================================")
    
    if tcp_ok and ws_ok:
        print("Bridge Server appears to be fully running!")
    elif tcp_ok or ws_ok:
        print("Partial connectivity detected. Is the server starting up?")
    else:
        print("No connectivity. Is 'bridge_server.py' running?")

if __name__ == "__main__":
    main()
