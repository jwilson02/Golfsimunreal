
import asyncio
import json
import socket
import websockets
import threading

# Bridge Configuration
UDP_IP = "127.0.0.1"
UDP_PORT = 5555 # Internal Relay Port
WS_PORT = 8765  # External Web Game Port

# Queue to pass data from UDP thread to WebSocket loop
shot_queue = asyncio.Queue()

connected_clients = set()

def udp_listener(loop):
    """Runs in a separate thread to listen for internal UDP updates from the Listener."""
    print(f"Bridge Relay listening on UDP {UDP_IP}:{UDP_PORT}...")
    
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sock:
        sock.bind((UDP_IP, UDP_PORT))
        
        while True:
            try:
                data, addr = sock.recvfrom(4096)
                try:
                    # Parse JSON
                    msg = json.loads(data.decode('utf-8'))
                    
                    # Put in queue for WS Broadcaster
                    loop.call_soon_threadsafe(shot_queue.put_nowait, msg)
                    print(f"Bridge received shot #{msg.get('ShotNumber', '?')}")
                    
                except json.JSONDecodeError:
                    print(f"Bridge JSON Error: {data}")
            except Exception as e:
                print(f"Bridge UDP Error: {e}")

async def ws_handler(websocket):
    """Handles new WebSocket clients (The Game)."""
    connected_clients.add(websocket)
    print(f"Game Client Connected. Total: {len(connected_clients)}")
    try:
        async for message in websocket:
            try:
                data = json.loads(message)
                if data.get('type') == 'perf':
                    # Optional: Log FPS from game
                    pass
            except Exception:
                pass
    except websockets.exceptions.ConnectionClosed:
        pass
    finally:
        connected_clients.remove(websocket)
        print(f"Game Client Disconnected. Total: {len(connected_clients)}")

async def broadcast_shots():
    """Reads from the queue and sends to all WS clients."""
    print(f"WebSocket Broadcaster Started on Port {WS_PORT}...")
    while True:
        shot = await shot_queue.get()
        if connected_clients:
            print(f"Broadcasting to {len(connected_clients)} clients...")
            formatted_msg = json.dumps({"type": "shot", "data": shot})
            # Create tasks for all sends
            background_tasks = set()
            for client in connected_clients:
                task = asyncio.create_task(client.send(formatted_msg))
                background_tasks.add(task)
                task.add_done_callback(background_tasks.discard)
        else:
            print("Shot received, but no game clients connected.")

async def main():
    # Get the current event loop
    loop = asyncio.get_running_loop()
    
    # Start UDP listener in a background thread
    t = threading.Thread(target=udp_listener, args=(loop,), daemon=True)
    t.start()
    
    # Start WS Server
    async with websockets.serve(ws_handler, "localhost", WS_PORT):
        print(f"Bridge Server Running!")
        await broadcast_shots()

if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("Stopping bridge...")
