import time
from dataclasses import dataclass, field
from fnmatch import fnmatch
from typing import Any

from community.api import Discord
from community.layout import MENTION, Access, Category, Channel, Layout

Json = dict[str, Any]

TEXT, VOICE, CATEGORY, ANNOUNCEMENT = 0, 2, 4, 5
TYPES = {"text": TEXT, "voice": VOICE, "announcement": ANNOUNCEMENT}
VIEW, SEND, EMBED, HISTORY = 1 << 10, 1 << 11, 1 << 14, 1 << 16
WRITE = SEND | 1 << 35 | 1 << 36 | 1 << 38  # messages, public and private threads, messages in threads
BOT = VIEW | SEND | EMBED | HISTORY
RISKY = 1 << 17 | 1 << 43 | 1 << 44  # @everyone may not ping everyone, create emoji and stickers, or create events
ROLE, MEMBER = 0, 1
COMMUNITY = "COMMUNITY"
# AutoMod's triggers, one rule each: Discord's word lists (profanity, sexual content, slurs), spam, mass mentions.
KEYWORD_PRESET, SPAM, MENTION_SPAM = 4, 3, 5
AUTOMOD: tuple[tuple[int, str, Json], ...] = (
    (KEYWORD_PRESET, "Block harmful words", {"presets": [1, 2, 3]}),
    (SPAM, "Block spam", {}),
    (MENTION_SPAM, "Block mention spam", {"mention_total_limit": 5, "mention_raid_protection_enabled": True}),
)
PINGS = "What should we ping you for?"
DISCORD_EPOCH_MS = 1420070400000


@dataclass(frozen=True, slots=True)
class Shaped:
    me: str
    # Layout keys to Discord ids.
    channels: dict[str, str]
    roles: dict[str, str]
    report: list[str]


def shape(discord: Discord, guild: str, layout: Layout) -> Shaped:
    """Makes the server match the layout; a second run writes nothing."""
    shaper = _Shaper(discord, guild, layout)
    shaper.run()
    return Shaped(shaper.me, shaper.channel_ids, shaper.role_ids, shaper.report)


def _overwrites(overwrites: list[Json]) -> set[tuple[str, int, int, int]]:
    return {(o["id"], int(o["type"]), int(o["allow"]), int(o["deny"])) for o in overwrites if int(o["allow"]) or int(o["deny"])}


def _same(current: Json, key: str, value: Any) -> bool:
    if key == "permission_overwrites":
        return _overwrites(current.get(key) or []) == _overwrites(value)
    return current.get(key) == value


@dataclass
class _Shaper:
    discord: Discord
    guild_id: str
    layout: Layout
    me: str = ""
    guild: Json = field(default_factory=dict[str, Any])
    channels: dict[str, Json] = field(default_factory=dict[str, Json])
    channel_ids: dict[str, str] = field(default_factory=dict[str, str])
    role_ids: dict[str, str] = field(default_factory=dict[str, str])
    report: list[str] = field(default_factory=list[str])

    def call(self, method: str, path: str, body: object = None, params: dict[str, str] | None = None) -> Any:
        return self.discord.call(method, path, body, params)

    def run(self) -> None:
        g = self.guild_id
        self.me = self.call("GET", "/users/@me")["id"]
        self.guild = self.call("GET", f"/guilds/{g}")
        self.channels = {c["id"]: c for c in self.call("GET", f"/guilds/{g}/channels")}
        self.roles()
        self.place()
        self.order()
        self.community()
        # Announcement channels exist only on community servers.
        self.place()
        self.welcome()
        self.automod()
        self.onboarding()
        self.leftovers()

    def roles(self) -> None:
        current = self.call("GET", f"/guilds/{self.guild_id}/roles")
        for role in self.layout.roles:
            want = {"name": role.name, "color": role.color, "hoist": role.hoist, "mentionable": False}
            found = next((r for r in current if r["name"] == role.name and not r.get("managed")), None)
            if found is None:
                found = self.call("POST", f"/guilds/{self.guild_id}/roles", {**want, "permissions": "0"})
                self.report.append(f"created role {role.name}")
            elif any(not _same(found, key, value) for key, value in want.items()):
                found = self.call("PATCH", f"/guilds/{self.guild_id}/roles/{found['id']}", want)
                self.report.append(f"updated role {role.name}")
            self.role_ids[role.key] = found["id"]
        everyone = next(r for r in current if r["id"] == self.guild_id)
        if int(everyone["permissions"]) & RISKY:
            allowed = str(int(everyone["permissions"]) & ~RISKY)
            self.call("PATCH", f"/guilds/{self.guild_id}/roles/{self.guild_id}", {"permissions": allowed})
            self.report.append("members can no longer ping everyone, add emoji or stickers, or create events")

    def permissions(self, access: Access) -> list[Json]:
        def overwrite(id: str, kind: int, allow: int = 0, deny: int = 0) -> Json:
            return {"id": id, "type": kind, "allow": str(allow), "deny": str(deny)}

        team, bot = self.role_ids["team"], overwrite(self.me, MEMBER, allow=BOT)
        if access == "readonly":
            return [overwrite(self.guild_id, ROLE, deny=WRITE), overwrite(team, ROLE, allow=WRITE), bot]
        if access == "team":
            return [overwrite(self.guild_id, ROLE, deny=VIEW), overwrite(team, ROLE, allow=VIEW), bot]
        if access == "private":  # the owner sees every channel anyway
            return [overwrite(self.guild_id, ROLE, deny=VIEW), bot]
        return []

    def find(self, entry: Category | Channel, kinds: tuple[int, ...]) -> Json | None:
        if isinstance(entry, Channel) and entry.id:
            return self.channels.get(entry.id)
        names = {entry.name, *(entry.was if isinstance(entry, Channel) else ())}
        taken = set(self.channel_ids.values())
        return next((c for c in self.channels.values() if c["name"] in names and c["type"] in kinds and c["id"] not in taken), None)

    def ensure(self, entry: Category | Channel, want: Json, kinds: tuple[int, ...]) -> None:
        found = self.channels.get(self.channel_ids[entry.key]) if entry.key in self.channel_ids else self.find(entry, kinds)
        if found is None:
            found = self.call("POST", f"/guilds/{self.guild_id}/channels", want)
            self.report.append(f"created {entry.name}")
        else:
            changed = {key: value for key, value in want.items() if not _same(found, key, value)}
            if changed:
                found = self.call("PATCH", f"/channels/{found['id']}", changed)
                self.report.append(f"updated {entry.name}: {', '.join(sorted(changed))}")
        self.channels[found["id"]] = found
        self.channel_ids[entry.key] = found["id"]

    def place(self) -> None:
        community = COMMUNITY in self.guild["features"]
        for category in self.layout.categories:
            want = {"name": category.name, "type": CATEGORY, "permission_overwrites": self.permissions(category.access)}
            self.ensure(category, want, (CATEGORY,))
            for channel in category.channels:
                kind = TYPES[channel.type]
                if kind == ANNOUNCEMENT and not community:
                    kind = TEXT
                want = {
                    "name": channel.name,
                    "type": kind,
                    "parent_id": self.channel_ids[category.key],
                    "permission_overwrites": self.permissions(channel.access),
                }
                if channel.topic is not None:
                    want["topic"] = channel.topic
                self.ensure(channel, want, (VOICE,) if kind == VOICE else (TEXT, ANNOUNCEMENT))

    def order(self) -> None:
        def ranked(ids: list[str]) -> list[str]:
            return sorted(ids, key=lambda id: (self.channels[id]["position"], int(id)))

        categories = [self.channel_ids[c.key] for c in self.layout.categories]
        children = [[self.channel_ids[ch.key] for ch in c.channels] for c in self.layout.categories]
        if ranked(categories) == categories and all(ranked(ids) == ids for ids in children):
            return
        moves: list[Json] = [{"id": id, "position": index} for index, id in enumerate(categories)]
        # place() has already put each channel in its category; Discord takes only one parent_id per bulk move.
        for ids in children:
            moves += [{"id": id, "position": index} for index, id in enumerate(ids)]
        self.call("PATCH", f"/guilds/{self.guild_id}/channels", moves)
        for move in moves:
            self.channels[move["id"]] = {**self.channels[move["id"]], **move}
        self.report.append("reordered the channels")

    def community(self) -> None:
        server, ids = self.layout.server, self.channel_ids
        want: Json = {
            "description": server.description,
            "verification_level": server.verification_level,
            "explicit_content_filter": server.explicit_content_filter,
            "default_message_notifications": server.default_message_notifications,
            "preferred_locale": server.preferred_locale,
            "rules_channel_id": ids[server.rules],
            "public_updates_channel_id": ids[server.updates],
            "safety_alerts_channel_id": ids[server.updates],
            "system_channel_id": ids[server.joins],
        }
        changed = {key: value for key, value in want.items() if not _same(self.guild, key, value)}
        if COMMUNITY not in self.guild["features"]:
            changed["features"] = [*self.guild["features"], COMMUNITY]
        if changed:
            self.guild = self.call("PATCH", f"/guilds/{self.guild_id}", changed)
            self.report.append(f"updated the server: {', '.join(sorted(changed))}")

    def mentions(self, text: str) -> str:
        return MENTION.sub(lambda match: f"<#{self.channel_ids[match.group(1)]}>", text)

    def welcome(self) -> None:
        channel = self.channel_ids[self.layout.server.rules]
        embeds = [{"title": c.title, "description": self.mentions(c.text), "color": self.layout.color} for c in self.layout.welcome]
        messages = self.call("GET", f"/channels/{channel}/messages", params={"limit": "50"})
        own = [m for m in messages if m["author"]["id"] == self.me]
        if not own:
            self.call("POST", f"/channels/{channel}/messages", {"embeds": embeds, "allowed_mentions": {"parse": []}})
            self.report.append("posted the welcome")
            return
        post = own[-1]
        if [(e.get("title"), e.get("description"), e.get("color")) for e in post["embeds"]] != [
            (e["title"], e["description"], e["color"]) for e in embeds
        ]:
            self.call("PATCH", f"/channels/{channel}/messages/{post['id']}", {"embeds": embeds})
            self.report.append("updated the welcome")

    def automod(self) -> None:
        path = f"/guilds/{self.guild_id}/auto-moderation/rules"
        current = {rule["trigger_type"]: rule for rule in self.call("GET", path)}
        alert: Json = {"type": 2, "metadata": {"channel_id": self.channel_ids[self.layout.server.updates]}}
        for trigger, name, metadata in AUTOMOD:
            want: Json = {"name": name, "event_type": 1, "actions": [{"type": 1, "metadata": {}}, alert], "enabled": True}
            found = current.get(trigger)
            if found is None:
                self.call("POST", path, {**want, "trigger_type": trigger, "trigger_metadata": metadata})
                self.report.append(f"created AutoMod rule {name}")
                continue
            if found.get("creator_id") != self.me:
                # Discord answers 404 when a bot edits another creator's rule (Discord's own AutoMod made one in 2022).
                self.report.append(f"kept AutoMod rule {found['name']} (not made by the bot)")
                continue
            actions = [(a["type"], a.get("metadata", {}).get("channel_id")) for a in found["actions"]]
            current_metadata = {key: found.get("trigger_metadata", {}).get(key) for key in metadata}
            if (found["name"], found["enabled"], actions, current_metadata) != (
                name,
                True,
                [(1, None), (2, alert["metadata"]["channel_id"])],
                metadata,
            ):
                self.call("PATCH", f"{path}/{found['id']}", {**want, "trigger_metadata": metadata})
                self.report.append(f"updated AutoMod rule {name}")

    def onboarding(self) -> None:
        path = f"/guilds/{self.guild_id}/onboarding"
        current = self.call("GET", path)
        defaults = [
            self.channel_ids[ch.key]
            for category in self.layout.categories
            for ch in category.channels
            if ch.type != "voice" and ch.access != "team" and category.access != "team"
        ]
        options = [(p.title, p.description, [self.role_ids[p.role]]) for p in self.layout.pings]

        def seen(onboarding: Json) -> tuple[Any, ...]:
            prompts = [
                (p["title"], [(o["title"], o.get("description"), o["role_ids"]) for o in p["options"]]) for p in onboarding["prompts"]
            ]
            return onboarding["enabled"], sorted(onboarding["default_channel_ids"]), prompts

        if seen(current) == (True, sorted(defaults), [(PINGS, options)]):
            return
        # New prompts and options need ids from the client; existing ones keep theirs.
        fresh = (str((int(time.time() * 1000) - DISCORD_EPOCH_MS) << 22 | n) for n in range(1000))
        none: Json = {"options": []}
        old_prompt: Json = next((p for p in current["prompts"] if p["title"] == PINGS), none)
        old_options: dict[str, str] = {o["title"]: o["id"] for o in old_prompt["options"]}
        prompt: Json = {
            "id": old_prompt.get("id") or next(fresh),
            "type": 0,
            "title": PINGS,
            "single_select": False,
            "required": False,
            "in_onboarding": True,
            "options": [
                {"id": old_options.get(title) or next(fresh), "title": title, "description": text, "role_ids": roles, "channel_ids": []}
                for title, text, roles in options
            ],
        }
        self.call("PUT", path, {"prompts": [prompt], "default_channel_ids": defaults, "enabled": True, "mode": 0})
        self.report.append("updated onboarding")

    def leftovers(self) -> None:
        managed = set(self.channel_ids.values())
        # Categories last, so one whose leftover channels went is empty by then.
        for channel in sorted(self.channels.values(), key=lambda c: c["type"] == CATEGORY):
            if channel["id"] in managed:
                continue
            name = channel["name"]
            listed = any(fnmatch(name, pattern) for pattern in self.layout.server.remove)
            empty = not any(c.get("parent_id") == channel["id"] for c in self.channels.values())
            # Text channels hold history, so they are never removed here, and neither is a category that still holds one.
            if listed and channel["type"] in (VOICE, CATEGORY) and (channel["type"] == VOICE or empty):
                self.call("DELETE", f"/channels/{channel['id']}")
                del self.channels[channel["id"]]
                self.report.append(f"removed {name}")
            else:
                self.report.append(f"not in the layout: {name}")
