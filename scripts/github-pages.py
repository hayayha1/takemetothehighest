"""Manage this portfolio's GitHub Pages deployment using existing Git credentials.

Credentials stay in memory and are never logged or written to disk.
"""
import json
import os
import subprocess
import sys
import urllib.error
import urllib.request

env = dict(os.environ, GCM_INTERACTIVE='never')
result = subprocess.run(['git', 'credential', 'fill'], input='protocol=https\nhost=github.com\n\n',
                        capture_output=True, text=True, env=env, check=True)
credential = dict(line.split('=', 1) for line in result.stdout.splitlines() if '=' in line)
if not credential.get('password'):
    raise SystemExit('No existing GitHub credential available.')
proxy = subprocess.run(['git', 'config', '--get', 'http.proxy'], capture_output=True, text=True).stdout.strip()
opener = urllib.request.build_opener(urllib.request.ProxyHandler({'https': proxy} if proxy else {}))

def api(method, endpoint, data=None, allowed=()):
    request = urllib.request.Request('https://api.github.com' + endpoint,
        data=json.dumps(data).encode() if data is not None else None, method=method,
        headers={'Authorization': 'Bearer ' + credential['password'], 'Accept': 'application/vnd.github+json',
                 'X-GitHub-Api-Version': '2022-11-28', 'Content-Type': 'application/json', 'User-Agent': 'Portfolio-Pages-Publisher'})
    try:
        with opener.open(request, timeout=45) as response:
            return json.load(response) if response.status != 204 else {}
    except urllib.error.HTTPError as error:
        body = json.loads(error.read())
        if error.code in allowed:
            return {'http_status': error.code, 'message': body.get('message')}
        raise SystemExit(f'GitHub API {error.code}: {body.get("message")}')

user = api('GET', '/user')['login']
name = 'takemetothehighest'
repository = f'{user}/{name}'
base = '/repos/' + repository
action = sys.argv[1] if len(sys.argv) > 1 else 'status'
if action == 'create':
    repo = api('GET', base, allowed=(404,))
    if repo.get('http_status') == 404:
        repo = api('POST', '/user/repos', {'name':name,'description':'takemetothehighest — 个人作品集 / AIGC Visual Archive', 'private':False, 'auto_init':False})
        print('Created:', repo['html_url'])
    else:
        print('Existing repository:', repo['html_url'], '| default branch:', repo['default_branch'])
    print('Remote:', repo['clone_url'])
elif action == 'enable':
    pages = api('GET', base + '/pages', allowed=(404,))
    if pages.get('http_status') == 404:
        pages = api('POST', base + '/pages', {'build_type':'workflow'})
    elif pages.get('build_type') != 'workflow':
        pages = api('PUT', base + '/pages', {'build_type':'workflow'})
    print('Pages:', pages.get('html_url'), '| status:', pages.get('status'), '| build:', pages.get('build_type'))
elif action == 'run':
    api('POST', base + '/actions/workflows/pages.yml/dispatches', {'ref':'main'})
    print('Pages deployment requested.')
elif action == 'status':
    pages = api('GET', base + '/pages', allowed=(404,))
    print('Pages:', pages.get('html_url'), '| status:', pages.get('status'))
    runs = api('GET', base + '/actions/runs?per_page=3')
    for run in runs.get('workflow_runs', []):
        print(json.dumps({k:run.get(k) for k in ['id','status','conclusion','html_url','head_sha']},ensure_ascii=True))
else:
    raise SystemExit('Use create, enable, run, or status.')
