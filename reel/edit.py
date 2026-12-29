"""Cut the 1080p trailer from seven native sequences and the painted cover."""

from pathlib import Path
import subprocess
import os
from fontTools.ttLib import TTFont
from sequence import shots, FPS
import numpy as np
from scipy.io.wavfile import write
from scipy.signal import butter, sosfilt

root = Path(__file__).resolve().parent.parent
os.chdir(root)
work = Path("reel/work")
work.mkdir(exist_ok=True)
for family, weight in [("cormorant-garamond", 500)]:
    font = TTFont(
        f"node_modules/@fontsource/{family}/files/{family}-latin-{weight}-normal.woff2"
    )
    font.flavor = None
    font.save(work / (family + ".ttf"))


def fx():
    # Short, diegetic bell, footfall, and ripple effects. The music is the
    # existing OpenAI Sound instrumental from the game.
    rate = 48000
    signal = np.zeros((rate * 30, 2))
    rng = np.random.default_rng(654)

    def add(t, s, pan):
        k = round(t * rate)
        signal[k : k + len(s)] += s[:, None] * np.array([1 - pan, 1 + pan])

    def bell(t, f, level, duration=1.4, pan=0):
        x = np.arange(round(duration * rate)) / rate
        a = sum(
            np.sin(2 * np.pi * f * r * x) * np.exp(-x * (4 + r) / duration) / r
            for r in (1, 2.74, 4.18)
        )
        a *= level * np.minimum(1, x / 0.005)
        add(t, a, pan)
        add(t + 0.14, 0.16 * a, -pan)

    def water(t, pan):
        x = np.arange(rate) / rate
        noise = rng.normal(0, 1, rate)
        for band, vol, delay in [([75, 310], 0.024, 0), ([650, 3600], 0.009, 0.08)]:
            w = sosfilt(butter(2, band, btype="bandpass", fs=rate, output="sos"), noise)
            add(t + delay, w / np.std(w) * np.sin(np.pi * x**0.61) ** 3 * vol, pan)

    bell(5.01, 440, 0.09, 1.1, 0.35)
    bell(5.82, 585, 0.09, 1.1, 0.35)
    bell(7.55, 614, 0.06, 0.36)
    bell(14.96, 614, 0.07, 0.36)
    for i, t in enumerate(
        [1.5, 3.38, 9.54, 10.96, 12.21, 14.08, 16.91, 19.38, 20.96, 22.5, 23.84]
    ):
        pan = [-0.22, 0.23, 0, 0.21, -0.13, -0.23, -0.28, 0.19, -0.29, 0.31, -0.2][i]
        bell(t, 610 if i in (1, 3) else 776, 0.066, 1.03, pan)
        water(t - 0.08, pan)
    for t in (0.09, 0.45, 0.84, 1.19, 2.12, 2.47, 2.84, 17.58, 18.06, 18.53, 19):
        bell(t, 161, 0.054, 0.19)
    water(26.62, 0.04)
    write(work / "fx.wav", rate, signal.astype(np.float32))


def caption(text, begin, end, y=943, size=75):
    # Draw from a UTF-8 file to keep punctuation out of FFmpeg's filter syntax.
    filename = work / f"line{begin}.txt"
    filename.write_text(text, encoding="utf-8")
    return (
        f"drawtext=fontfile={work}/cormorant-garamond.ttf:textfile={filename}:"
        f"fontsize={size}:fontcolor=0xfff2cd:x=(w-tw)/2:y={y}-th/2:"
        f"shadowx=2:shadowy=3:shadowcolor=0x130721@0.85:"
        f"alpha='clip(min((t-{begin})/.18,({end}-t)/.22),0,1)'"
    )


def cut():
    index = 0
    for name, _, total in shots:
        if name == "signal":
            name = "delivery"
        for j in range(total):
            source = Path("reel/frames") / f"{name}-{j:03}.jpg"
            target = work / f"{index:04}.jpg"
            assert source.exists(), source
            target.unlink(missing_ok=True)
            os.link(source, target)
            index += 1
    assert index == 648
    # The difference between the two angles is deliberate. The first is
    # a replay, then play is shown from the aiming camera with the UI hidden.
    lines = [
        ("I sent three lights to find my sister.", 3.48, 6.48),
        ("Turn the sun. Walk on your shadow.", 6.5, 10.98),
        ("Every stone sinks behind you.", 11, 14.12),
        ("Now cross the gap you made.", 14.15, 17.00),
        ("My sister takes the next step.", 19.53, 23.99),
        ("“Two cardamom pods. No sugar.”", 24, 26.98),
    ]
    filters = [
        "[0:v]scale=1920:1080:out_color_matrix=bt709,setsar=1,format=yuv420p[story]",
        "[1:v]scale=1920:1080:out_color_matrix=bt709:flags=lanczos,setsar=1,format=yuv420p,trim=end_frame=72,setpts=PTS-STARTPTS[title]",
        "[story][title]concat=n=2:v=1:a=0,fps=24,format=yuv420p[base]",
        "gradients=s=1920x336:r=24:d=30:c0=0x140d21@0:c1=0x140d21@0.93:x0=0:y0=0:x1=0:y1=258:speed=0,format=yuva420p[shade]",
        "[base][shade]overlay=x=0:y=744:enable='between(t,3.5,6.49)+between(t,24,26.99)',"
        + ",".join(caption(*line) for line in lines)
        + ",fade=t=out:st=29.5:d=0.5[v]",
        "[2:a]aresample=48000,atrim=end=30,afade=t=in:d=0.15,afade=t=out:st=27.6:d=2.38,volume=1.46[music]",
        "[music][3:a]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.879:level=false:latency=1[a]",
    ]
    args = [
        "ffmpeg",
        "-v",
        "error",
        "-y",
        "-filter_complex_threads",
        "2",
        "-threads",
        "2",
        "-framerate",
        str(FPS),
        "-i",
        str(work / "%04d.jpg"),
        "-loop",
        "1",
        "-framerate",
        str(FPS),
        "-i",
        str(work / "title.jpg"),
        "-i",
        "artwork/two-tugs.mp3",
        "-i",
        str(work / "fx.wav"),
        "-filter_complex",
        ";".join(filters),
        "-map",
        "[v]",
        "-map",
        "[a]",
        "-t",
        "30",
        "-c:v",
        "libx264",
        "-preset",
        "fast",
        "-crf",
        "22",
        "-threads",
        "4",
        "-pix_fmt",
        "yuv420p",
        "-colorspace",
        "bt709",
        "-color_primaries",
        "bt709",
        "-color_trc",
        "bt709",
        "-c:a",
        "aac",
        "-b:a",
        "192k",
        "-movflags",
        "+faststart",
        "-metadata",
        "title=Parchhai | A light across the lake",
        "docs/gameplay.mp4",
    ]
    subprocess.run(args, check=True)


if __name__ == "__main__":
    fx()
    cut()
