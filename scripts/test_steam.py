import urllib.request
import json

req = urllib.request.Request('https://www.gamerpower.com/api/giveaways?platform=steam', headers={'User-Agent': 'Mozilla/5.0'})
with urllib.request.urlopen(req) as resp:
    gp = json.loads(resp.read().decode('utf-8'))

print(f"Total items from Gamerpower: {len(gp)}")
for g in gp:
    desc = g.get('description', '').lower()
    inst = g.get('instructions', '').lower()
    title = g.get('title', '')
    url = g.get('open_giveaway_url') or g.get('open_giveaway', '')
    
    # Check indicators of direct official Steam giveaways vs third-party keys
    is_direct = (
        'directly via steam' in inst or 
        'free via steam' in desc or 
        'free on steam' in desc or 
        'store.steampowered.com' in url or 
        'steampowered.com' in url
    )
    is_key = 'key' in title.lower() or 'key' in inst or 'alienware' in inst
    
    print(f"[{g['id']}] direct={is_direct} is_key={is_key} | {title}")

