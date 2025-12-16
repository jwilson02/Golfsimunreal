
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
    vla = round(random.uniform(10.0, 45.0), 1)
    hla = round(random.uniform(-10.0, 10.0), 1) # Wider spray
    spin = round(random.uniform(2000, 4000), 0)
    
    return {
        "DeviceID": "StressTest",
        "Units": "Imperial",
        "ShotNumber": random.randint(1, 1000),
        "APIversion": "1",
        "BallData": {
            "Speed": speed,
            "SpinAxis": 0,
            "TotalSpin": spin,
            "BackSpin": spin, 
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

def main():
    print(f"🔥 STARTING STRESS TEST on {HOST}:{PORT}")
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
            sock.connect((HOST, PORT))
            
            # Fire 20 shots rapidly
            for i in range(20):
                shot = generate_shot()
                print(f"🚀 Shot {i+1}/20")
                msg = json.dumps(shot)
                sock.sendall(msg.encode('utf-8'))
                
                # Small delay to allow react to at least process the state update request
                # Too fast and they might just batch or get ignored by logic
                time.sleep(0.2) 
                
    except ConnectionRefusedError:
        print("❌ Could not connect. Is bridge_server.py running?")
    except Exception as e:
        print(f"❌ Error: {e}")

if __name__ == "__main__":
    main()
