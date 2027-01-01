"""Story time -> film time. plan["edit"]: ["u", from, to] plays story time, [name, seconds] is an inserted scene.
A time is a number (story time) or "sky+1.5" (seconds into that scene)."""
def film(plan, x):
    a = 0; name, t = x.split("+") if isinstance(x, str) else ("u", x); t = float(t)
    for e in plan["edit"]:
        d = e[2] - e[1] if e[0] == "u" else e[1]
        if name == e[0] and (name != "u" or e[1] <= t <= e[2]): return a + t - (e[1] if name == "u" else 0)
        a += d
    raise ValueError(x)
def total(plan): return sum(e[2] - e[1] if e[0] == "u" else e[1] for e in plan["edit"])
