"""GitHub REST API로 로컬 저장소 내용을 커밋한다 (git CLI push가 차단된 환경 우회용).

usage: python3 scripts/gh_push.py <token> [--message "..."]
"""
import base64
import json
import os
import sys
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor

REPO = "kail-pickle-hyun/dopaminpia-roguelike"
API = "https://api.github.com"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXCLUDE_DIRS = {".git", "node_modules", ".next", "raw", "out", ".turbo"}


def req(method, path, token, payload=None):
    url = API + path
    data = json.dumps(payload).encode() if payload is not None else None
    r = urllib.request.Request(url, data=data, method=method)
    r.add_header("Authorization", f"Bearer {token}")
    r.add_header("Accept", "application/vnd.github+json")
    r.add_header("Content-Type", "application/json")
    r.add_header("User-Agent", "dopaminpia-push")
    try:
        with urllib.request.urlopen(r, timeout=60) as resp:
            body = resp.read()
            return json.loads(body) if body else {}
    except urllib.error.HTTPError as e:
        print(f"HTTP {e.code} on {method} {path}: {e.read()[:400]!r}")
        raise


def collect():
    out = []
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in EXCLUDE_DIRS]
        for name in filenames:
            if name.endswith(".log"):
                continue
            full = os.path.join(dirpath, name)
            rel = os.path.relpath(full, ROOT).replace(os.sep, "/")
            out.append((rel, full))
    return sorted(out)


def main():
    token = sys.argv[1]
    message = "도파민피아: 룰브레이커 — 도트 덱빌딩 로그라이크 1차 프로토타입"
    if "--message" in sys.argv:
        message = sys.argv[sys.argv.index("--message") + 1]

    files = collect()
    print(f"{len(files)} files")

    def blob(item):
        rel, full = item
        with open(full, "rb") as f:
            content = base64.b64encode(f.read()).decode()
        res = req("POST", f"/repos/{REPO}/git/blobs", token, {"content": content, "encoding": "base64"})
        return rel, res["sha"]

    with ThreadPoolExecutor(max_workers=4) as ex:
        blobs = list(ex.map(blob, files))
    print("blobs done")

    tree = {
        "tree": [
            {"path": rel, "mode": "100755" if os.access(full, os.X_OK) and not rel.endswith((".png", ".jpg", ".md")) else "100644", "type": "blob", "sha": sha}
            for (rel, sha), (_, full) in zip(blobs, files)
        ]
    }
    tree_res = req("POST", f"/repos/{REPO}/git/trees", token, tree)
    print("tree", tree_res["sha"])

    refs = req("GET", f"/repos/{REPO}/git/ref/heads/main", token) if False else None
    parents = []
    try:
        ref = req("GET", f"/repos/{REPO}/git/ref/heads/main", token)
        parents = [ref["object"]["sha"]]
    except urllib.error.HTTPError:
        parents = []

    commit = req("POST", f"/repos/{REPO}/git/commits", token, {"message": message, "tree": tree_res["sha"], "parents": parents})
    print("commit", commit["sha"])

    if parents:
        req("PATCH", f"/repos/{REPO}/git/refs/heads/main", token, {"sha": commit["sha"], "force": False})
    else:
        req("POST", f"/repos/{REPO}/git/refs", token, {"ref": "refs/heads/main", "sha": commit["sha"]})
    print("ref updated")


if __name__ == "__main__":
    main()
