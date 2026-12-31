"""Offline Mira draft. Run in a new local folder with Python 3 and FFmpeg/libass."""
import json
from pathlib import Path
import subprocess
import tempfile
import wave


def render():
    data = json.loads(Path("mira.json").read_text(encoding="utf8"))
    seconds = data["seconds"]
    shots = data["shots"]
    if (data["brand"] != "mira" or data["version"] != 1 or len(shots) != 6
            or type(seconds) is not int or seconds not in (3, 4, 5)):
        raise ValueError("Ungültiger Mira-Schnitt")
    duration = seconds * 6
    cues = []
    for i, shot in enumerate(shots):
        caption = shot["text"]
        if (not caption.strip() or len(caption) > 16 * seconds
                or any(c in caption for c in "<>{}\\\r\n")
                or (shot["start"], shot["end"]) != (i*seconds, (i+1)*seconds)):
            raise ValueError(f"Untertitel {i+1} prüfen")
        cues.append(f"{i+1}\n00:00:{i*seconds:02},000 --> 00:00:{(i+1)*seconds:02},000\n{caption}\n")
        image = Path(f"{i+1}.png")
        with image.open("rb") as stream:
            if stream.read(8) != b"\x89PNG\r\n\x1a\n":
                raise ValueError(image)
    audio = []
    if Path("voice.wav").exists():
        with wave.open("voice.wav") as voice:
            if voice.getnframes() > duration * voice.getframerate():
                raise ValueError("Ton länger als Film")
        audio = ["-i", "voice.wav", "-af", "apad", "-c:a", "aac"]
    with tempfile.TemporaryDirectory(dir=".") as tmp:
        subtitles = Path(tmp, "cut.srt")
        subtitles.write_text("\n".join(cues), encoding="utf8")
        filters = (
            "scale=720:1280:force_original_aspect_ratio=decrease,"
            "pad=720:1280:(ow-iw)/2:(oh-ih)/2:color=0x142235,setsar=1,fps=25,"
            "drawbox=y=960:w=720:h=320:color=0x142235:t=fill,"
            "drawtext=text='WERBUNG   /   KI-MODERATORIN':x=(w-tw)/2:y=1155:fontsize=25:fontcolor=0xEDD1A7,"
            f"subtitles={subtitles.as_posix()}:force_style='FontName=DejaVu Sans,FontSize=8,MarginV=34,Outline=0,Shadow=0',"
            f"drawbox=y=8:w=720:h=5:color=0xD7AC7A:t=fill"
        )
        subprocess.run(["ffmpeg", "-v", "error", "-n", "-framerate", f"1/{seconds}",
                        "-start_number", "1", "-i", "%d.png", *audio,
                        "-vf", filters, "-t", str(duration), "-pix_fmt", "yuv420p",
                        "-c:v", "libx264", "-threads", "3", "-movflags", "+faststart",
                        "Mira-Entwurf.mp4"], check=True)


if __name__ == "__main__":
    render()
