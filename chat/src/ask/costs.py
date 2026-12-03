from agentic_data_analyst import Limits

# Claude Haiku 4.5: the cheapest model agentic-data-analyst 0.4.0 knows the price and request options of.
MODEL = "claude-haiku-4-5"
# The cost guards. Worst case per day: DAILY_BUDGET_USD plus one model round per running answer.
MAX_QUESTION_CHARS = 300
MAX_MODEL_ROUNDS = 4
# Docs-only mode runs no SQL; the library still wants a positive bound.
MAX_QUERIES = 1
ANSWER_BUDGET_USD = 0.05
DAILY_BUDGET_USD = 2.00
VISITOR_RATE = "10/hour"
# One host rotating its addresses within a network, and a flood from many visitors at once.
NETWORK_RATE = "30/hour"
BURST_RATE = "20/minute"
CACHE_SIZE = 500
# The pages change only with a new image; the expiry bounds the memory of rare questions.
CACHE_SECONDS = 24 * 3600

LIMITS = Limits(
    max_question_chars=MAX_QUESTION_CHARS,
    max_model_rounds=MAX_MODEL_ROUNDS,
    max_queries=MAX_QUERIES,
    answer_budget_usd=ANSWER_BUDGET_USD,
)
