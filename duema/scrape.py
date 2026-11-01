"""デュエマ公式カード検索から全カードを取得する。
使い方: python3 scrape.py list | detail | build
取得した生HTMLは raw/ に保存し、途中で止まっても続きから再開できる。"""
import gzip, json, os, re, sqlite3, sys, time, html, urllib.request, urllib.parse

BASE = "https://dm.takaratomy.co.jp"
HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, "raw")
WAIT = 1.0  # 公式サイトに負担をかけないよう1秒1リクエスト
UA = "Mozilla/5.0 (personal deck research; low rate)"

def fetch(url, data=None):
    for attempt in range(5):
        try:
            req = urllib.request.Request(url, data=data, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=30) as r:
                return r.read().decode("utf-8", "replace")
        except Exception as e:
            print("retry", url, e, file=sys.stderr)
            time.sleep(5 * (attempt + 1))
    raise RuntimeError(url)

def list_ids(params):
    # 途中経過を保存して、止まっても続きのページから再開する
    prog = os.path.join(HERE, "list_%s.json" % (params.get("format") or "all"))
    ids, page = [], 1
    if os.path.exists(prog):
        ids, page = json.load(open(prog))
    while True:
        body = urllib.parse.urlencode({"keyword": "", "pagenum": page, **params}).encode()
        t = fetch(BASE + "/card/", body)
        cl = t.split('id="cardlist"', 1)[-1]
        got = re.findall(r"data-href='/card/detail/\?id=([^']+)'><img", cl)
        if not got:
            break
        new = [g for g in dict.fromkeys(got) if g not in ids]
        if not new:
            break
        ids += new
        print(params, "page", page, len(ids), flush=True)
        page += 1
        json.dump([ids, page], open(prog, "w"))
        time.sleep(WAIT)
    return ids

def cmd_list():
    out = {}
    for label, params in [("all", {}), ("original", {"format": "original"})]:
        out[label] = list_ids(params)
    json.dump(out, open(os.path.join(HERE, "ids.json"), "w"), ensure_ascii=False)

def cmd_detail():
    # 3並列 x 各1秒待ち。応答に約2秒かかるので、全体でおよそ毎秒1リクエストになる
    from concurrent.futures import ThreadPoolExecutor
    os.makedirs(RAW, exist_ok=True)
    ids = json.load(open(os.path.join(HERE, "ids.json")))["all"]
    todo = [c for c in ids if not os.path.exists(os.path.join(RAW, c + ".html.gz"))]
    def one(cid):
        t = fetch(BASE + "/card/detail/?id=" + urllib.parse.quote(cid))
        tmp = os.path.join(RAW, cid + ".tmp")
        with gzip.open(tmp, "wt", encoding="utf-8") as f:
            f.write(t)
        os.replace(tmp, os.path.join(RAW, cid + ".html.gz"))
        time.sleep(WAIT)
    with ThreadPoolExecutor(3) as ex:
        for n, _ in enumerate(ex.map(one, todo)):
            if n % 200 == 0:
                print("detail", n, "/", len(todo), flush=True)

def text(s):
    s = re.sub(r"<br\s*/?>", "\n", s or "")
    return html.unescape(re.sub(r"<[^>]+>", "", s)).strip()

def td(block, cls):
    m = re.search(r"<td[^>]*class='%s[^']*'[^>]*>(.*?)</td>" % cls, block, re.S)
    return text(m.group(1)) if m else ""

def to_int(s):
    m = re.match(r"-?\d+", s.replace("∞", ""))
    return int(m.group()) if m else None

def parse(cid, t):
    body = t.split("class='cardDetail'", 1)[1]
    detail, _, prod = body.partition('class="productCard"')
    blocks = detail.split("class='card-itself'")[1:]
    full_name = text(re.search(r"<h3 class='card-name'>(.*?)<span", blocks[0], re.S).group(1))
    pack = text((re.search(r"class='packname'>(.*?)</span>", blocks[0]) or [None, ""])[1])
    names = [n.strip() for n in full_name.split(" / ")]
    faces = []
    for i, b in enumerate(blocks):
        skills = re.search(r"class='skills full'>(.*?)</td>", b, re.S)
        abilities = [text(li) for li in re.findall(r"<li>(.*?)</li>", skills.group(1), re.S)] if skills else []
        power = td(b, "power")
        faces.append({
            "face": i,
            "name": names[i] if len(names) == len(blocks) else full_name,
            "type": td(b, "type"),
            "civs": [c for c in td(b, "civil").split("/") if c],
            "rarity": td(b, "rarelity"),
            "power_text": power, "power": to_int(power),
            "cost": to_int(td(b, "cost")), "mana": to_int(td(b, "mana")),
            "races": [r for r in td(b, "race").split("/") if r],
            "illustrator": td(b, "illusttxt"),
            "abilities": [a for a in abilities if a],
            "flavor": td(b, "flavor"),
        })
    products = re.findall(r"/product/([^/]+)/' target='_blank'>([^<]*)</a>", prod)
    return {"id": cid, "name": full_name, "pack": pack, "faces": faces,
            "products": [{"slug": s, "name": html.unescape(n)} for s, n in products]}

SCHEMA = """
CREATE TABLE cards(id TEXT PRIMARY KEY, name TEXT, pack TEXT, n_faces INT, legal_original INT);
CREATE TABLE faces(card_id TEXT, face INT, name TEXT, type TEXT, civs TEXT, rarity TEXT,
  power INT, power_text TEXT, cost INT, mana INT, races TEXT, illustrator TEXT, flavor TEXT,
  PRIMARY KEY(card_id, face));
CREATE TABLE abilities(card_id TEXT, face INT, idx INT, text TEXT, PRIMARY KEY(card_id, face, idx));
CREATE TABLE products(card_id TEXT, slug TEXT, name TEXT);
CREATE INDEX faces_name ON faces(name);
CREATE INDEX abil_text ON abilities(text);
"""

def cmd_build():
    ids = json.load(open(os.path.join(HERE, "ids.json")))
    legal = set(ids["original"])
    out_db = os.path.join(HERE, "cards.db")
    if os.path.exists(out_db):
        os.remove(out_db)
    db = sqlite3.connect(out_db)
    db.executescript(SCHEMA)
    jl = open(os.path.join(HERE, "cards.jsonl"), "w", encoding="utf-8")
    bad = 0
    for cid in ids["all"]:
        path = os.path.join(RAW, cid + ".html.gz")
        if not os.path.exists(path):
            continue
        try:
            c = parse(cid, gzip.open(path, "rt", encoding="utf-8").read())
        except Exception as e:
            bad += 1; print("parse fail", cid, e, file=sys.stderr); continue
        c["legal_original"] = cid in legal
        jl.write(json.dumps(c, ensure_ascii=False) + "\n")
        db.execute("INSERT INTO cards VALUES(?,?,?,?,?)", (cid, c["name"], c["pack"], len(c["faces"]), int(c["legal_original"])))
        for f in c["faces"]:
            db.execute("INSERT INTO faces VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)", (cid, f["face"], f["name"], f["type"],
                "/".join(f["civs"]), f["rarity"], f["power"], f["power_text"], f["cost"], f["mana"],
                "/".join(f["races"]), f["illustrator"], f["flavor"]))
            for k, a in enumerate(f["abilities"]):
                db.execute("INSERT INTO abilities VALUES(?,?,?,?)", (cid, f["face"], k, a))
        for p in c["products"]:
            db.execute("INSERT INTO products VALUES(?,?,?)", (cid, p["slug"], p["name"]))
    db.commit()
    print("built", db.execute("select count(*) from cards").fetchone()[0], "cards; parse failures:", bad)

if __name__ == "__main__":
    {"list": cmd_list, "detail": cmd_detail, "build": cmd_build}[sys.argv[1]]()
