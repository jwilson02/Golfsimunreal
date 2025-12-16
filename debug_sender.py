import socket
import json
import time

HOST = '127.0.0.1'
PORT = 921

def send_shot(data, label):
    print(f"Sending {label}...")
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            s.settimeout(2.0)
            s.connect((HOST, PORT))
            msg = json.dumps(data)
            s.sendall(msg.encode('utf-8'))
            time.sleep(0.5) 
            return True
    except Exception as e:
        print(f"FAILED: {e}")
        return False

def main():
    print("Testing Impact Keys...")
    
    # Shot with hypothetical Impact Keys
    shot = {
        "DeviceID": "DebugSender",
        "ShotNumber": 300,
        "BallData": { "Speed": 120.0, "VLA": 12.0, "HLA": 0.0, "TotalSpin": 3000, "SpinAxis": 0.0 },
        "ClubData": { 
            "Speed": 100.0, 
            "Path": 0.0, 
            "FaceToTarget": 0.0,
            "ImpactHorizontal": 0.1, # Hypothetical
            "ImpactVertical": -0.2   # Hypothetical
        },
        "ShotDataOptions": { "ContainsBallData": True, "ContainsClubData": True }
    }
    
    send_shot(shot, "Shot with Mock Impact Data")
    print("Done. Check logs for '[DEBUG] Keys:'")

if __name__ == "__main__":
    main()
