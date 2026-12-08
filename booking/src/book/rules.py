from datetime import time, timedelta
from zoneinfo import ZoneInfo

import holidays

# Martin's working hours in his own time zone: the calendar's slots and its all-day and floating events are read in it.
ZONE = ZoneInfo("Africa/Johannesburg")
WORKDAYS = frozenset({0, 1, 2, 3, 4})
# Public holidays where Martin lives and where most clients are offer no slots; Germany counts its nationwide holidays only.
HOLIDAYS = holidays.country_holidays("ZA") + holidays.country_holidays("DE")
DAY_START = time(10)
DAY_END = time(16)
CALL = timedelta(minutes=30)
NOTICE = timedelta(hours=24)
HORIZON = timedelta(weeks=4)
# Free time kept around every busy event, so a call never directly follows or precedes another appointment.
BUFFER = timedelta(minutes=15)

# A meeting is an event whose location is a room here; its room runs from ROOM_OPENS before until ROOM_CLOSES after it.
MEET_URL = "https://meet.datenwissenschaften.com/"
ROOM_OPENS = timedelta(minutes=10)
ROOM_CLOSES = timedelta(minutes=15)

SITE_URL = "https://www.datenwissenschaften.com"
HOST = "Dr. Martin Franke"

# Per visitor address, and for all visitors together, so no one can fill the calendar.
SLOTS_RATE = "60/minute"
BOOKING_RATE = "3/hour"
BOOKINGS_PER_DAY = "10/day"
