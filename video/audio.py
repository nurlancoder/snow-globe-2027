"""Orijinal musiqi və səs effektləri: hamısı riyaziyyatla yaradılır, hazır nümunə yoxdur.
python video/audio.py video/out/sound.wav        (120 BPM, 18 saniyə)"""
import sys
import wave
import numpy as np

SR, LENGTH = 48000, 18.0
rng = np.random.default_rng(2027)
dry, wet = (np.zeros((int(SR * (LENGTH + 3)), 2)) for _ in range(2))


def axis(seconds):
    return np.arange(int(SR * seconds)) / SR


def put(sound, at, gain=1.0, pan=0.0, room=0.2):
    i = int(at * SR)
    if i < 0 or i >= len(dry):
        return
    sound = sound[:len(dry) - i]
    stereo = np.stack([sound * np.cos((pan + 1) * np.pi / 4), sound * np.sin((pan + 1) * np.pi / 4)], 1) * gain
    dry[i:i + len(sound)] += stereo
    wet[i:i + len(sound)] += stereo * room


def hz(note):
    return 440 * 2 ** ((note - 69) / 12)


def band(sound, low, high):
    f = np.fft.rfftfreq(len(sound), 1 / SR)
    shape = 1 / (1 + (low / np.maximum(f, 1)) ** 4) / (1 + (f / high) ** 4)
    return np.fft.irfft(np.fft.rfft(sound) * shape, len(sound))


def noise(seconds, low, high):
    s = band(rng.standard_normal(int(SR * seconds)), low, high)
    return s / np.abs(s).max()


def bell(note, seconds=1.6):                      # musiqi qutusu
    t, f = axis(seconds), hz(note)
    return sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-d * t)
               for m, a, d in ((1, .7, 3.2), (2, .22, 5), (3.01, .16, 8), (5.4, .1, 16))) * np.minimum(1, t * 900)


def pluck(note, seconds=.5):
    t, f = axis(seconds), hz(note)
    return (np.sin(2 * np.pi * f * t) + .35 * np.sin(4 * np.pi * f * t) * np.exp(-9 * t)) * np.exp(-7 * t) * np.minimum(1, t * 500)


def pad(notes, seconds):
    t = axis(seconds)
    s = sum(np.sin(2 * np.pi * hz(n) * k * t + p) / h for n in notes for k, h, p in ((1, 1, 0), (1.004, 1, 1), (.997, 1, 2), (2, 5, 0)))
    return s / len(notes) / 3 * np.minimum(1, t / .3) * np.minimum(1, (seconds - t) / .35)


def bass(note, seconds):
    t = axis(seconds)
    return np.tanh(1.6 * (np.sin(2 * np.pi * hz(note) * t) + .3 * np.sin(4 * np.pi * hz(note) * t))) * np.minimum(1, t * 120) * np.minimum(1, (seconds - t) / .06)


def kick():
    t = axis(.38)
    return np.sin(2 * np.pi * (48 * t + 110 / 28 * (1 - np.exp(-28 * t)))) * np.exp(-8.5 * t)


def clap():
    t = axis(.24)
    return noise(.24, 900, 7000) * (np.exp(-22 * t) + .6 * np.exp(-90 * np.abs(t - .012)))


def hat(seconds=.05):
    return noise(.12, 7500, 16000) * np.exp(-axis(.12) / seconds * 2)


def whoosh(seconds, low=300, high=5000, peak=.6):
    t = axis(seconds) / seconds
    return noise(seconds, low, high) * np.where(t < peak, (t / peak) ** 2, ((1 - t) / (1 - peak)) ** 1.5)


def pop(f=520, up=2.4):                           # yumşaq "pop"
    t = axis(.14)
    return np.sin(2 * np.pi * np.cumsum(f * (1 + up * np.minimum(1, t / .05))) / SR) * np.exp(-30 * t) * np.minimum(1, t * 700)


def bang():                                       # şarın partlaması
    t = axis(.3)
    return noise(.3, 250, 9000) * np.exp(-38 * t) + .7 * np.sin(2 * np.pi * (210 * t - 180 * t ** 2)) * np.exp(-22 * t)


def click(strong=False):
    t = axis(.05)
    body = noise(.05, 1800, 9000) * np.exp(-170 * t) + .6 * np.sin(2 * np.pi * rng.uniform(170, 260) * t) * np.exp(-90 * t)
    return body * (1.8 if strong else 1)


C, G, A, F = (60, 64, 67, 71), (59, 62, 67, 71), (57, 60, 64, 67), (53, 57, 60, 64)

# 0-2: giriş
put(kick(), 0, .5, room=.4)
for i, n in enumerate((76, 79, 84, 83, 79, 76, 79, 88)):
    put(bell(n + 0), i * .25, .3, pan=(-1) ** i * .35, room=.6)
put(pad(C, 2.1), 0, .22, room=.5)
put(whoosh(.7), 1.45, .24, room=.4)

# 2-8: qurulma (yüngül ritm + klaviatura)
for bar, chord in enumerate((A, F, C)):
    at = 2 + bar * 2
    put(pad(chord, 2.1), at, .17, room=.5)
    put(bass(chord[0] - 24, .42), at, .2)
    put(bass(chord[0] - 24, .3), at + 1.25, .16)
    for step in range(8):
        put(pluck(chord[(step * 3) % 4] + 12), at + step * .25, .15 + .03 * (step % 4 == 0), pan=.4 * np.sin(step), room=.45)
        put(hat(.03), at + step * .25 + .125, .05, pan=.3)
    for beat in (0, 1):
        put(kick(), at + beat, .34)
        put(clap(), at + beat + .5, .1, room=.35)
for start, end in ((2.1, 2.9), (3.4, 4.35), (4.9, 5.85), (6.4, 7.35), (8.15, 8.8)):
    at = start
    while at < end:
        put(click(), at, rng.uniform(.13, .22), pan=rng.uniform(-.3, .3), room=.08)
        at += rng.uniform(.045, .085) if start < 8 else .055
for cue, f in ((2.3, 260), (2.95, 420), (4.4, 380), (5.9, 520), (7.4, 460), (7.5, 520), (7.6, 580), (7.7, 660)):
    put(pop(f), cue, .4, room=.3)
for i, n in enumerate((79, 84, 88)):
    put(bell(n), 5.95 + i * .07, .16, room=.6)
put(whoosh(.45), 4.1, .16, room=.3)

# 8-12: Enter, silkələnmə, fırtına
put(pad((57, 62, 65, 69), 2.1), 8, .16, room=.5)
put(click(True), 9.0, .85, room=.2)
put(kick(), 9.0, .55, room=.4)
rise = axis(2.6) / 2.6
put(np.sin(2 * np.pi * np.cumsum(180 * 4 ** rise) / SR) * rise ** 2 * (.6 + .4 * np.sin(2 * np.pi * np.cumsum(5 + 16 * rise) / SR)), 9.2, .1, room=.5)
put(whoosh(3.0, 250, 3800, .72), 9.1, .42, room=.4)
for i in range(16):
    put(bell(96 + rng.integers(0, 9), .3), 9.12 + i * .085, .05, pan=rng.uniform(-.7, .7), room=.3)
for i in range(4):
    put(bang(), 10.5 + i * .25, .42, pan=-.45 + i * .3, room=.4)
for i in range(6):
    put(clap(), 11.0 + i * .125, .03 + i * .014, room=.2)

# 12-18: 2027
t = axis(1.6)
put(np.sin(2 * np.pi * (38 * t + 3.4 * (1 - np.exp(-16 * t)))) * np.exp(-2.6 * t), 12, .62, room=.3)
put(noise(1.8, 2500, 15000) * np.exp(-2.8 * axis(1.8)), 12, .13, room=.6)
for i in range(4):
    put(pop(300 + i * 90, 3.2), 12 + i * .125, .38, pan=-.4 + i * .27, room=.3)
melody = ((0, 84), (.25, 88), (.5, 91), (1, 88), (1.25, 86), (1.5, 84), (2, 83), (2.25, 86), (2.5, 91), (3, 86),
          (3.25, 83), (3.5, 79), (4, 81), (4.25, 84), (4.5, 88), (4.75, 91), (5, 96))
for at, n in melody:
    put(bell(n), 12 + at, .3, pan=.25 * np.sin(at * 5), room=.6)
    put(bell(n - 12), 12 + at, .1, room=.5)
for bar, chord in enumerate((C, G, F)):
    at = 12 + bar * 2
    long = 2.1 if bar < 2 else 2.6
    put(pad(chord if bar < 2 else C, long), at, .24, room=.5)
    if bar == 2:
        put(pad(F, 1.0), at, .1, room=.5)
    for beat in range(4 if bar < 2 else 2):
        put(kick(), at + beat * .5, .6)
        put(bass(chord[0] - 24, .22), at + beat * .5 + .25, .27)
        put(hat(), at + beat * .5 + .25, .1, pan=.25)
        if beat % 2:
            put(clap(), at + beat * .5, .24, room=.35)
        for k in (0, .25):
            put(pluck(chord[(beat + int(k * 4)) % 4] + 12), at + beat * .5 + k, .12, pan=-.35, room=.4)
put(kick(), 17, .55, room=.4)
put(bass(36, .8), 17, .22)
put(pop(420), 15.2, .22, room=.4)

# Otağın əks-sədası
size = int(SR * 1.7)
space = rng.standard_normal((size, 2)) * np.exp(-axis(1.7)[:size, None] * 4.2)
space[:, 0], space[:, 1] = band(space[:, 0], 250, 6500), band(space[:, 1], 250, 6500)
space /= np.sqrt((space ** 2).sum(0))
n = len(wet) + size
echo = np.stack([np.fft.irfft(np.fft.rfft(wet[:, c], n) * np.fft.rfft(space[:, c], n), n)[:len(wet)] for c in (0, 1)], 1)
mix = (dry + echo * .55)[:int(SR * LENGTH)]
mix = np.tanh(mix * 1.15)
mix[-int(SR * .25):] *= np.linspace(1, 0, int(SR * .25))[:, None]
mix *= .92 / np.abs(mix).max()
with wave.open(sys.argv[1], 'wb') as out:
    out.setnchannels(2)
    out.setsampwidth(2)
    out.setframerate(SR)
    out.writeframes((mix * 32767).astype('<i2').tobytes())
print('peak', np.abs(mix).max().round(3), 'rms by 1s', [round(float(np.sqrt((mix[i * SR:(i + 1) * SR] ** 2).mean())), 3) for i in range(18)])
