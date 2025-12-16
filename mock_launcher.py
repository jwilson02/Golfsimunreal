
import socket
import json
import time
import random
import sys

HOST = '127.0.0.1'
PORT = 921

def generate_shot():
    # Randomize shot data slightly
    speed = round(random.uniform(100.0, 160.0), 1)
    vla = round(random.uniform(10.0, 15.0), 1)
    hla = round(random.uniform(-2.0, 2.0), 1)
    spin = round(random.uniform(2000, 4000), 0)
    
    return {
        "DeviceID": "MockLM",
        "Units": "Imperial",
        "ShotNumber": random.randint(1, 1000),
        "APIversion": "1",
        "BallData": {
            "Speed": speed,
            "SpinAxis": 0,
            "TotalSpin": spin,
            "BackSpin": spin, # Simplified
            "SideSpin": 0,
            "HLA": hla,
            "VLA": vla,
            "Carry": 0
        },
        "ClubData": {
            "Speed": speed / 1.5
        },
        "ShotDataOptions": {
            "ContainsBallData": True,
            "ContainsClubData": True,
            "IsHeartBeat": False
        }
    }

def send_shot(sock):
    shot = generate_shot()
    print(f"🏌️‍♂️ Sending Shot: {shot['BallData']['Speed']} mph, {shot['BallData']['VLA']} deg")
    msg = json.dumps(shot)
    sock.sendall(msg.encode('utf-8'))
    
    # Wait for response
    try:
        data = sock.recv(1024)
        print(f"✅ Server Response: {data.decode('utf-8')}")
    except socket.timeout:
        print("⚠️ No response from server")

def main():
    print(f"Connecting to {HOST}:{PORT}...")
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
            sock.connect((HOST, PORT))
            sock.settimeout(2.0)
            print("Connected! Press Enter to send a shot, or 'q' to quit.")
            
            while True:
                user_input = input("Press [Enter] to hit ball > ")
                if user_input.lower() == 'q':
                    break
                
                send_shot(sock)
                
    except ConnectionRefusedError:
        print("❌ Could not connect. Is bridge_server.py running?")
    except Exception as e:
        print(f"❌ Error: {e}")

if __name__ == "__main__":
    main()
