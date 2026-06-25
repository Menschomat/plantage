class Pin:
    IN: int
    OUT: int
    PULL_UP: int
    PULL_DOWN: int

    def __init__(self, id: int, mode: int | None = None, pull: int | None = None) -> None: ...
    def value(self, value: int | None = None) -> int: ...


class ADC:
    ATTN_0DB: int
    ATTN_2_5DB: int
    ATTN_6DB: int
    ATTN_11DB: int
    WIDTH_9BIT: int
    WIDTH_10BIT: int
    WIDTH_11BIT: int
    WIDTH_12BIT: int

    def __init__(self, pin: Pin) -> None: ...
    def atten(self, attenuation: int) -> None: ...
    def width(self, width: int) -> None: ...
    def read(self) -> int: ...
    def read_u16(self) -> int: ...


def reset() -> None: ...
