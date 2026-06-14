"""Shared rate-limit state for the Groq tagging background task
(see main._tag_photos_task and ai_service.predict_categories).

Two independent concerns live here, both module-level singletons so they're
shared across every `_tag_photos_task` invocation - the free-tier quota is per
Groq account, not per upload batch:

- `groq_rpm_limiter`: a sliding-window limiter that paces calls. Groq's free tier
  for llama-4-scout allows 30 RPM and 30,000 TPM; at ~1,540 tokens/image the token
  cap is the binding per-minute constraint (~19 calls/minute), so we pace to 15.
  The first `max_calls` calls in any 60s window return immediately (a "burst"), so
  a typical small/medium upload gets tagged almost instantly; only batches larger
  than the burst size pay a cooldown.
- `mark_daily_quota_exhausted` / `is_daily_quota_exhausted`: a same-day flag set
  when the API reports a per-day cap is hit, so later batches (today) skip straight
  to "rate_limited" without wasting a call. The binding daily cap is tokens/day
  (500,000 TPD ~= 324 images at ~1,540 tokens each), reached well before the 1,000
  requests/day cap. It "resets" the moment `date.today()` advances - no explicit
  midnight timer needed.
"""

from __future__ import annotations

import threading
import time
from collections import deque
from datetime import date

# Free tier for llama-4-scout: 30 RPM / 30,000 TPM. Each image costs ~1,540
# input tokens, so the token cap allows ~19 calls/minute (just under the 30 RPM
# cap); pace to 15/minute for headroom (15 x ~1,540 = ~23k tokens, under 30k).
GROQ_RPM_LIMIT = 15
GROQ_RPM_PERIOD_SECONDS = 60.0


class SlidingWindowLimiter:
    """Thread-safe sliding-window rate limiter.

    The first `max_calls` calls to `acquire()` return immediately. Once that
    many calls have happened within the last `period_seconds`, a further call
    blocks until the oldest of them ages out of the window.
    """

    def __init__(self, max_calls: int, period_seconds: float):
        self._max_calls = max_calls
        self._period = period_seconds
        self._calls: deque[float] = deque()
        self._lock = threading.Lock()

    def acquire(self) -> None:
        while True:
            with self._lock:
                now = time.monotonic()
                while self._calls and now - self._calls[0] >= self._period:
                    self._calls.popleft()

                if len(self._calls) < self._max_calls:
                    self._calls.append(now)
                    return

                sleep_for = self._period - (now - self._calls[0])

            # Sleep outside the lock so other threads can still check/trim the
            # window; re-check afterwards in case calls aged out while we slept.
            if sleep_for > 0:
                time.sleep(sleep_for)


groq_rpm_limiter = SlidingWindowLimiter(GROQ_RPM_LIMIT, GROQ_RPM_PERIOD_SECONDS)

_daily_quota_exhausted_date: date | None = None
_daily_quota_lock = threading.Lock()


def mark_daily_quota_exhausted() -> None:
    global _daily_quota_exhausted_date
    with _daily_quota_lock:
        _daily_quota_exhausted_date = date.today()


def is_daily_quota_exhausted() -> bool:
    with _daily_quota_lock:
        return _daily_quota_exhausted_date == date.today()
