"""
Part 6: Fading Clones
Owner: Marwa Abdelkader Hassan Abdelhamid (مروة عبدالقادر حسن عبدالحميد)
"""


def fade_weight_marwa_abdelkader(age, fade_seconds=8.0):
    """Linear fade formula: 1.0 when new, drops smoothly to 0.0 after fade_seconds."""
    if fade_seconds <= 0:
        return 0.0
    weight = 1.0 - (age / fade_seconds)
    return max(0.0, min(1.0, weight))


def get_fade_weights_marwa_abdelkader(clones, now, fade_seconds=8.0, fading_on=True):
    """Return visibility weight for each clone and remove clones that faded away."""
    if not fading_on:
        return [1.0] * len(clones)

    alive = []
    weights = []
    for clone in clones:
        age = now - clone["time"]
        w = fade_weight_marwa_abdelkader(age, fade_seconds)
        if w > 0.02:
            alive.append(clone)
            weights.append(w)

    clones[:] = alive
    return weights


def average_fade_marwa_abdelkader(weights):
    """Return average clone visibility percentage (0 to 100%) for debugging."""
    if not weights:
        return 0.0
    return round(100.0 * sum(weights) / len(weights), 1)
