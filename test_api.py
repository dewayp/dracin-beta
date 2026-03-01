import urllib.request
import json
import traceback

def fetch_json(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    resp = urllib.request.urlopen(req)
    return json.loads(resp.read().decode('utf-8'))

out = {}

try:
    nl = fetch_json('https://api.sansekai.my.id/api/netshort/foryou')
    out['netshort'] = list(nl.keys())
    if 'data' in nl: out['netshort_data'] = nl['data'][0] if type(nl['data']) is list else list(nl['data'].keys())

    ml = fetch_json('https://api.sansekai.my.id/api/melolo/foryou')
    out['melolo'] = list(ml.keys())
    if 'data' in ml: out['melolo_data'] = ml['data'][0] if type(ml['data']) is list else list(ml['data'].keys())

    sl = fetch_json('https://api.sansekai.my.id/api/shortmax/latest')
    out['shortmax'] = list(sl.keys())
    if 'data' in sl: out['shortmax_data'] = sl['data'][0] if type(sl['data']) is list else list(sl['data'].keys())
    
except Exception as e:
    out['err'] = traceback.format_exc()

with open('debug3.json', 'w') as f:
    json.dump(out, f, indent=2)
