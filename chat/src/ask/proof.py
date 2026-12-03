from datetime import UTC, datetime, timedelta
from typing import Any

# altcha types a challenge's free-form data as a bare dict.
from altcha import Payload, create_challenge, verify_solution  # pyright: ignore[reportUnknownVariableType]
from cachetools import TTLCache

# ALTCHA's default proof of work: a visitor's browser spends about a second on it, a spammer that much per question.
ALGORITHM = "PBKDF2/SHA-256"
COST = 5_000
CHALLENGE_SECONDS = 600
# Spent challenges are kept until they expire; far more than the guards let through in that time.
MAX_SPENT = 100_000


class ProofOfWork:
    """ALTCHA challenges signed with the app's key; each solution is accepted once, before its challenge expires."""

    def __init__(self, key: str):
        self.key = key
        self.spent: TTLCache[str, bool] = TTLCache(maxsize=MAX_SPENT, ttl=CHALLENGE_SECONDS)

    def challenge(self) -> dict[str, Any]:
        expires = datetime.now(UTC) + timedelta(seconds=CHALLENGE_SECONDS)
        challenge = create_challenge(ALGORITHM, COST, expires_at=expires, hmac_secret=self.key)
        return challenge.to_dict()  # pyright: ignore[reportUnknownMemberType, reportUnknownVariableType]

    def refusal(self, solution: str) -> str | None:
        """Why the solution does not count, or None once it is spent."""
        result = verify_solution(solution, self.key)
        if result.expired:
            return "The proof of work has expired"
        if not result.verified:
            return "The proof of work is wrong"
        signature = Payload.from_base64(solution).challenge.signature
        if signature is None or signature in self.spent:
            return "The proof of work was used before"
        self.spent[signature] = True
        return None
