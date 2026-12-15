"""
Part 7: Report and Risks
Owner: Marwan Mohamed Badry Sayed (مروان محمد بدري سيد)
"""

import os
from datetime import datetime
import cv2


def add_edited_label_marwan_mohamed(frame):
    """Stamp 'EDITED VIDEO' on live output & recordings (Lab 8 rule)."""
    h, w = frame.shape[:2]
    cv2.putText(frame, "EDITED VIDEO", (w - 135, h - 32), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (255, 255, 255), 2)
    return frame


def log_failure_marwan_mohamed(mode, note="Lighting or colour error"):
    """Append a failure case note to outputs/failure_cases.txt for the report."""
    os.makedirs("outputs", exist_ok=True)
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    with open("outputs/failure_cases.txt", "a", encoding="utf-8") as f:
        f.write(f"{timestamp} | {mode} | {note}\n")
    print("Logged failure -> outputs/failure_cases.txt")


def confirm_consent_marwan_mohamed():
    """Verify participant consent before saving any test recording (Rule 6)."""
    answer = input("Did everyone in the video agree to be filmed? (yes/no): ").strip().lower()
    if answer != "yes":
        print("Cancelled: consent is required before keeping any recording.")
        return False
    os.makedirs("outputs", exist_ok=True)
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    with open("outputs/consent_log.txt", "a", encoding="utf-8") as f:
        f.write(f"{timestamp} | Consent: YES\n")
    return True
