"""Shot lengths at 24 frames per second. Every crossing follows the chapter solution."""

FPS = 24


def film(sequence):
    # step, time, fraction of a real, legal move, camera, and optional sun angle.
    def crossing(i, a, b, step, camera=True, t0=0):
        return dict(
            step=step, at=t0 + i / FPS, film=camera, f=max(0, min(1, (i - a) / (b - a)))
        )

    name, chapter, length = sequence
    for i in range(length):
        if name == "water":
            yield crossing(i, -6, 35, 0) if i < 36 else crossing(i, 44, 81, 1)
        elif name == "signal":
            yield dict(at=0.54 + i / 24, scene="signal")
        elif name == "aim":
            if i < 25:
                yield dict(at=2 + i / 24, step=0, film=False, aim=0)
            elif i < 73:
                yield crossing(i, 44, 72, 0, False, 2)
            else:
                yield crossing(i, 80, 107, 1, False, 2)
        elif name == "drop":
            if i < 29:
                yield crossing(i, 0, 28, 1, False)
            elif i < 74:
                yield crossing(i, 44, 73, 2, False)
            elif i < 95:
                yield dict(at=i / 24, step=3, film=False, aim=0)
            else:
                yield crossing(i, 110, 141, 3, False)
        elif name == "stretch":
            yield crossing(i, 4, 57, 5, True, 0.5)
        elif name == "sisters":
            if i < 35:
                yield crossing(i, 9, 34, 0, False)
            elif i < 72:
                yield crossing(i, 45, 71, 1, False)
            elif i < 105:
                yield crossing(i, 78, 103, 2, False)
            else:
                yield crossing(i, 108, 136, 3, False)
        elif name == "teahouse":
            yield dict(at=0.1 + i / 24, scene="tea")
        else:
            raise ValueError(name)


# 648 frames of gameplay and story, followed by 72 frames of title.
shots = [
    ("water", 1, 84),
    ("signal", 1, 72),
    ("aim", 1, 108),
    ("drop", 11, 144),
    ("stretch", 11, 60),
    ("sisters", 13, 108),
    ("teahouse", 1, 72),
]
assert sum(q[2] for q in shots) == 27 * FPS
