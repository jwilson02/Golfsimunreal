import tkinter as tk
from tkinter import scrolledtext
import socket
import json
import threading
import queue
import time
from datetime import datetime

# Configuration
TCP_HOST = "0.0.0.0" # Listen on all interfaces
TCP_PORT = 921 # Standard GSPro Open Connect Port
BRIDGE_PORT = 5555 # Internal Bridge Port

class ShotMonitorApp:
    def __init__(self, root):
        self.root = root
        self.root.title("Fake GSPro Listener (Server 921)")
        self.root.geometry("600x450")
        
        # GUI Setup
        self.status_label = tk.Label(self.root, text="Initializing...", font=("Arial", 12))
        self.status_label.pack(pady=5)
        
        # Restart Button
        self.btn_frame = tk.Frame(self.root)
        self.btn_frame.pack(pady=5)
        self.btn_restart = tk.Button(self.btn_frame, text="RESTART SERVICES", bg="orange", command=self.restart_services)
        self.btn_restart.pack()
        
        self.text_area = scrolledtext.ScrolledText(self.root, width=70, height=15, font=("Consolas", 9))
        self.text_area.pack(padx=10, pady=10)
        
        # Queues
        self.msg_queue = queue.Queue() # For GUI updates
        
        # Flags
        self.server_running = threading.Event()
        
        # Deduction State
        self.last_shot_time = 0
        self.last_ball_data = None
        
        # Start Servers
        self.start_services()
        
        # Start GUI Update Loop
        self.root.after(100, self.process_queue)

    def restart_services(self):
        self.log("Restarting Services requested...")
        threading.Thread(target=self._restart_thread, daemon=True).start()

    def _restart_thread(self):
        self.stop_services()
        time.sleep(1.0) # Let sockets close
        self.start_services()

    def stop_services(self):
        self.msg_queue.put(("STATUS", "Stopping all servers..."))
        self.server_running.clear()
        
    def start_services(self):
        self.server_running.set()
        
        # Start TCP thread
        self.tcp_thread = threading.Thread(target=self.tcp_server, daemon=True)
        self.tcp_thread.start()

        # Start UDP thread
        self.udp_thread = threading.Thread(target=self.udp_server, daemon=True)
        self.udp_thread.start()


    def log(self, message):
        try:
            timestamp = datetime.now().strftime("%H:%M:%S")
            self.text_area.insert(tk.END, f"[{timestamp}] {message}\n")
            self.text_area.see(tk.END)
        except:
            pass # GUI might be closed

    def process_queue(self):
        try:
            while True:
                msg_type, data = self.msg_queue.get_nowait()
                
                if msg_type == "STATUS":
                    if "Listening" in data:
                        self.status_label.config(text=data, fg="blue")
                    elif "Connected" in data:
                        self.status_label.config(text=data, fg="green")
                    elif "Disconnected" in data:
                        self.status_label.config(text="Disconnected", fg="red")
                    self.log(f"System: {data}")
                
                elif msg_type == "DATA":
                    self.format_and_display_shot(data)
                    
        except queue.Empty:
            pass
        finally:
            self.root.after(100, self.process_queue)

    def format_and_display_shot(self, shot):
        try:
            # Check for Heartbeat
            options = shot.get("ShotDataOptions", {})
            if options.get("IsHeartBeat", False):
                return

            # Check if meaningful data exists
            # Use 'or {}' because .get() returns None if the JSON value is null
            ball = shot.get("BallData") or {}
            club = shot.get("ClubData") or {}
            
            # Extract key ball metrics for deduplication
            b_speed = ball.get("Speed", 0)
            b_vla = ball.get("VLA", 0)
            b_hla = ball.get("HLA", 0)
            b_spin = ball.get("TotalSpin", 0)
            b_axis = ball.get("SpinAxis", 0)

            # Some LMs send 0.0 speed for empty shots
            has_ball = ball and (b_speed > 0.1)
            has_club = club and (club.get("Speed", 0) > 0.1)
            is_raw = "RawDump" in shot
            
            if not (has_ball or has_club or is_raw):
                return

            # DEDUPLICATION LOGIC
            current_time = time.time()
            is_duplicate = False
            
            if self.last_ball_data and (current_time - self.last_shot_time < 2.0):
                # Compare Ball Data (Round to avoid float issues)
                last = self.last_ball_data
                if (abs(b_speed - last[0]) < 0.1 and
                    abs(b_vla - last[1]) < 0.1 and
                    abs(b_hla - last[2]) < 0.1 and
                    abs(b_spin - last[3]) < 5 and
                    abs(b_axis - last[4]) < 0.1):
                    is_duplicate = True

            if is_duplicate:
                self.log(f">> UPDATE to Shot #{shot.get('ShotNumber', '?')}")
            else:
                self.log("-" * 40)
                shot_num = shot.get("ShotNumber") or shot.get("ShotID", "?")
                dev_id = shot.get("DeviceID", "Unknown Device")
                self.log(f"SHOT RECEIVED #{shot_num} from {dev_id}")
                
                # Update State
                self.last_shot_time = current_time
                self.last_ball_data = (b_speed, b_vla, b_hla, b_spin, b_axis)

            # Ball Data (Only show if NOT duplicate, or if you want to verify)
            # usually duplicates are just adding club data, so maybe hide ball data on duplicate?
            if not is_duplicate and ball:
                self.log(f"   BALL DATA:")
                self.log(f"     Speed:     {b_speed:.1f} mph")
                self.log(f"     VLA/HLA:   {b_vla:.1f} / {b_hla:.1f} deg")
                self.log(f"     Spin:      {b_spin:.0f} rpm")
                self.log(f"     Axis:      {b_axis:.1f} deg")

            # Club Data
            if club and (options.get("ContainsClubData") or club.get("Speed")):
                cspeed = club.get("Speed", 0)
                path = club.get("Path", 0)
                face = club.get("FaceToTarget", 0)
                
                self.log(f"   CLUB DATA:")
                self.log(f"     Speed:     {cspeed:.1f} mph")
                self.log(f"     Path:      {path:.1f} deg")
                self.log(f"     Face:      {face:.1f} deg")
                
                # DEBUG: Full Raw Data Dump (Requested by User)
                self.log(f"RAW JSON: {json.dumps(shot)}")
                
            if "RawDump" in shot:
                 self.log(f"RAW DUMP: {shot['RawDump']}")
            
            # Forward to Bridge (Fire and Forget)
            try:
                with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as bridge_sock:
                    msg = json.dumps(shot).encode('utf-8')
                    bridge_sock.sendto(msg, ("127.0.0.1", BRIDGE_PORT))
            except Exception as e:
                self.log(f"Bridge Forward Error: {e}")

        except Exception as e:
            self.log(f"Error formulating shot display: {e}")

    def udp_server(self):
        try:
            with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as udp_sock:
                udp_sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
                udp_sock.settimeout(1.0) # Check exit flag every second
                try:
                    udp_sock.bind((TCP_HOST, TCP_PORT))
                    self.msg_queue.put(("STATUS", f"UDP Listening on {TCP_HOST}:{TCP_PORT}"))
                except OSError as e:
                    self.msg_queue.put(("STATUS", f"UDP Bind Failed: {e}"))
                    return
                
                while self.server_running.is_set():
                    try:
                        data, addr = udp_sock.recvfrom(4096)
                        # UDP packets are usually self-contained JSON in this context
                        try:
                             # Try pure JSON first
                             text = data.decode('utf-8', errors='ignore')
                             # Check if it looks like JSON
                             if text.strip().startswith('{') and text.strip().endswith('}'):
                                 obj = json.loads(text)
                                 self.msg_queue.put(("DATA", obj))
                             else:
                                 # Maybe binary?
                                 self.msg_queue.put(("STATUS", f"UDP Rx {len(data)}B from {addr}"))
                        except json.JSONDecodeError:
                             self.msg_queue.put(("STATUS", f"UDP Parse Error from {addr}"))
                        except Exception as e:
                             pass
                    except socket.timeout:
                        continue # Loop and check server_running
                    except Exception as e:
                        if self.server_running.is_set():
                            self.msg_queue.put(("STATUS", f"UDP Error: {e}"))
                            
        except Exception as e:
            self.msg_queue.put(("STATUS", f"UDP Socket Error: {e}"))

    def tcp_server(self):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as server:
            server.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
            server.settimeout(1.0)
            
            # Bind to localhost:921
            try:
                server.bind((TCP_HOST, TCP_PORT))
                server.listen(1)
                self.msg_queue.put(("STATUS", f"Listening on {TCP_HOST}:{TCP_PORT}..."))
            except Exception as e:
                self.msg_queue.put(("STATUS", f"Bind Error: {e}"))
                return
            
            while self.server_running.is_set():
                try:
                    conn, addr = server.accept()
                except socket.timeout:
                    continue
                except OSError:
                    break
                    
                with conn:
                    self.msg_queue.put(("STATUS", f"Connected by {addr}"))
                    conn.settimeout(None) # Blocking mode for data? Or timeout too?
                    # Let's use timeout for data too so we can kill connection on restart
                    conn.settimeout(1.0)
                    
                    buffer = ""
                    while self.server_running.is_set():
                        try:
                            data = conn.recv(4096)
                            if not data:
                                break
                            
                            raw_str = data.decode('utf-8', errors='ignore')
                            buffer += raw_str
                            
                            # JSON Splitting Logic (Brackets)
                            while '{' in buffer and '}' in buffer:
                                try:
                                    start_idx = buffer.find('{')
                                    json_found = False
                                    if '\n' in buffer:
                                         parts = buffer.split('\n')
                                         for part in parts[:-1]:
                                             if part.strip():
                                                 try:
                                                     obj = json.loads(part)
                                                     self.msg_queue.put(("DATA", obj))
                                                     json_found = True
                                                 except:
                                                     pass
                                         buffer = parts[-1]
                                         if json_found: continue

                                    depth = 0
                                    for i, char in enumerate(buffer):
                                        if char == '{': depth += 1
                                        elif char == '}': depth -= 1
                                        
                                        if depth == 0 and i > start_idx:
                                            candidate = buffer[start_idx:i+1]
                                            try:
                                                obj = json.loads(candidate)
                                                self.msg_queue.put(("DATA", obj))
                                                buffer = buffer[i+1:].lstrip()
                                                json_found = True
                                                break
                                            except json.JSONDecodeError as je:
                                                pass
                                    if not json_found:
                                        if len(buffer) > 2000:
                                             self.msg_queue.put(("DATA", {"RawDump": buffer[:500]}))
                                             buffer = ""
                                        break
                                        
                                except Exception as e:
                                    self.msg_queue.put(("STATUS", f"Parse Error: {e}"))
                                    buffer = buffer[1:]
                        except socket.timeout:
                            continue
                        except socket.error:
                            break
                    
                    self.msg_queue.put(("STATUS", "Disconnected"))

if __name__ == "__main__":
    root = tk.Tk()
    app = ShotMonitorApp(root)
    root.mainloop()
