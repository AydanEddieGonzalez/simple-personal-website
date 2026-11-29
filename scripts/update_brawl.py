"""
pulls my brawl stars stats and saves them to brawl.json for the website.

runs on github actions every few hours (see .github/workflows/brawl.yml).
the api key comes from the BRAWL_API_KEY secret, so it never ends up in the code.
supercell keys are locked to one ip, so this goes through royaleapi's proxy
(make the key for ip 45.79.218.79).
"""

import json
import os
import re
import urllib.error
import urllib.request
from datetime import datetime, timezone

TAG = "YRCVUCCLQ"
API = "https://bsproxy.royaleapi.dev/v1"
KEY = "".join(os.environ["BRAWL_API_KEY"].split())  # strips any spaces or line breaks from pasting
RECENT = 5  # how many battles to show


def get(path):
    req = urllib.request.Request(
        f"{API}/{path}",
        headers={"Authorization": f"Bearer {KEY}", "Accept": "application/json"},
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as res:
            return json.load(res)
    except urllib.error.HTTPError as e:
        raise SystemExit(f"brawl api error {e.code}: {e.read().decode()[:300]}")


def words(s):
    # "brawlBall" -> "brawl ball", "SHELLY" -> "shelly"
    return re.sub(r"(?<!^)(?=[A-Z])", " ", s or "").lower().strip()


def pick_rank(player, peak):
    # supercell doesn't document ranked fields, so grab anything top-level with "rank" in the name
    for key, value in player.items():
        k = key.lower()
        if "rank" not in k:
            continue
        is_peak = any(w in k for w in ("highest", "best", "peak", "max"))
        if is_peak == peak:
            if isinstance(value, dict):
                value = value.get("name") or value.get("rankName") or value.get("value")
            return value
    return None


def find_me(battle):
    for team in battle.get("teams") or []:
        for p in team:
            if p.get("tag", "").upper() == "#" + TAG:
                return p
    for p in battle.get("players") or []:
        if p.get("tag", "").upper() == "#" + TAG:
            return p
    return {}


player = get(f"players/%23{TAG}")
log = get(f"players/%23{TAG}/battlelog").get("items", [])

# shows up in the action log, so we can see exactly what the api gives us
print("player fields:", sorted(player.keys()))
print("rank-like fields:", {k: v for k, v in player.items() if "rank" in k.lower()})

battles = []
for item in log[:RECENT]:
    battle, event = item.get("battle", {}), item.get("event", {})
    me = find_me(battle)
    brawler = (me.get("brawler") or {}).get("name") or ((me.get("brawlers") or [{}])[0]).get("name", "")
    if "result" in battle:
        result = {"victory": "win", "defeat": "loss"}.get(battle["result"], battle["result"])
    elif "rank" in battle:
        result = f"#{battle['rank']}"
    else:
        result = ""
    when = datetime.strptime(item["battleTime"], "%Y%m%dT%H%M%S.%fZ").replace(tzinfo=timezone.utc)
    battles.append({
        "mode": words(event.get("mode") or battle.get("mode")),
        "map": (event.get("map") or "").lower(),
        "brawler": (brawler or "").lower(),
        "result": result,
        "trophy_change": battle.get("trophyChange"),
        "time": when.isoformat(),
    })

out = {
    "updated": datetime.now(timezone.utc).isoformat(),
    "name": player.get("name"),
    "trophies": player.get("trophies"),
    "highest_trophies": player.get("highestTrophies"),
    "rank": pick_rank(player, peak=False),
    "peak_rank": pick_rank(player, peak=True),
    "battles": battles,
}

# only save when something changed, so we don't commit (and redeploy) for nothing
try:
    with open("brawl.json") as f:
        old = json.load(f)
except (FileNotFoundError, json.JSONDecodeError):
    old = {}

if {k: v for k, v in old.items() if k != "updated"} == {k: v for k, v in out.items() if k != "updated"}:
    print("nothing new, leaving brawl.json alone")
    raise SystemExit(0)

with open("brawl.json", "w") as f:
    json.dump(out, f, indent=2)

print(f"saved: {out['trophies']} trophies (best {out['highest_trophies']}), {len(battles)} battles")
