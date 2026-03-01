import urllib.request
import json
import traceback

def fetch_json(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    resp = urllib.request.urlopen(req)
    return json.loads(resp.read().decode('utf-8'))

out = {}

try:
    sl = fetch_json('https://api.sansekai.my.id/api/shortmax/latest')['data'][0]
    out['shortmax_id'] = sl['shortPlayId']
    sd = fetch_json(f'https://api.sansekai.my.id/api/shortmax/episode?shortPlayId={sl["shortPlayId"]}&episodeNumber=1')
    out['shortmax_stream'] = sd
except Exception as e:
    out['shortmax_err'] = traceback.format_exc()

try:
    rl = fetch_json('https://api.sansekai.my.id/api/reelshort/foryou')['data'][0]
    out['reelshort_id'] = rl['id']
    rd = fetch_json(f'https://api.sansekai.my.id/api/reelshort/episode?id={rl["id"]}&episode=1')
    out['reelshort_stream'] = rd
except Exception as e:
    out['reelshort_err'] = traceback.format_exc()

with open('debug_streams.json', 'w') as f:
    json.dump(out, f, indent=2)
