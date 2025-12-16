
import asyncio
import json
import socket
import websockets
import threading

# Standard GSPro Open Connect Port
TCP_HOST = '0.0.0.0'
TCP_PORT = 921
WS_PORT = 8765

# Queue to pass data from TCP thread to WebSocket loop
shot_queue = asyncio.Queue()

connected_clients = set()

def tcp_listener(loop):
    """Runs in a separate thread to listen for TCP connections from the Launch Monitor."""
    print(f"⛳ TCP Server listening on {TCP_HOST}:{TCP_PORT}...")
    
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as server_socket:
        server_socket.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        try:
            server_socket.bind((TCP_HOST, TCP_PORT))
            server_socket.listen()
            
            while True:
                conn, addr = server_socket.accept()
                print(f"🔌 LM Connected: {addr}")
                with conn:
                    buffer = ""
                    while True:
                        try:
                            data = conn.recv(4096)
                            if not data:
                                break
                            
                            buffer += data.decode('utf-8')
                            
                            # Simple parsing strategy: 
                            # If connection stays open, we might need a delimiter. 
                            # For GSPro JSON usually comes in blocks. We'll try to parse whenever valid.
                            try:
                                # Start fresh for every chunk for simplicity in this bridge 
                                # (In prod, you'd want a proper frame buffer)
                                msg = json.loads(buffer)
                                
                                # Put in queue for WS broadcast
                                loop.call_soon_threadsafe(shot_queue.put_nowait, msg)
                                
                                # Respond to LM
                                response = json.dumps({"Code": 200, "Message": "Shot Received"})
                                conn.sendall(response.encode('utf-8'))
                                
                                buffer = "" # Clear buffer on success
                                
                            except json.JSONDecodeError:
                                # Keep reading
                                continue
                                
                        except Exception as e:
                            print(f"TCP Connection Error: {e}")
                            break
                print(f"🔌 LM Disconnected: {addr}")
                        
        except Exception as e:
            print(f"TCP Server Error: {e}")

async def ws_handler(websocket):
    """Handles new WebSocket clients (The Game)."""
    connected_clients.add(websocket)
    print(f"🎮 Game Client Connected. Total: {len(connected_clients)}")
    try:
        async for message in websocket:
            try:
                data = json.loads(message)
                if data.get('type') == 'perf':
                    print(f"📊 PERF: {data.get('fps')} FPS")
            except Exception:
                pass # Ignore malformed messages
    except websockets.exceptions.ConnectionClosed:
        pass
    finally:
        connected_clients.remove(websocket)
        print(f"🎮 Game Client Disconnected. Total: {len(connected_clients)}")

async def broadcast_shots():
    """Reads from the queue and sends to all WS clients."""
    print("📡 WebSocket Broadcaster Started...")
    while True:
        shot = await shot_queue.get()
        if connected_clients:
            print(f"🏌️‍♂️ Broadcasting Shot: Speed={shot.get('BallData', {}).get('Speed')} mph")
            formatted_msg = json.dumps({"type": "shot", "data": shot})
            # Create tasks for all sends
            background_tasks = set()
            for client in connected_clients:
                task = asyncio.create_task(client.send(formatted_msg))
                background_tasks.add(task)
                task.add_done_callback(background_tasks.discard)
        else:
            print("Received shot, but no game clients connected.")

async def main():
    # Get the current event loop
    loop = asyncio.get_running_loop()
    
    # Start TCP listener in a background thread
    t = threading.Thread(target=tcp_listener, args=(loop,), daemon=True)
    t.start()
    
    # Start WS Server
    async with websockets.serve(ws_handler, "localhost", WS_PORT):
        print(f"📡 WebSocket Server running on ws://localhost:{WS_PORT}")
        await broadcast_shots()

if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("Stopping servers...")
