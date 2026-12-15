"""game8's two M8S pages (part 1 = the first half, part 2 = the second half), xivjpraids' page and the pictures, into
.work/m8s/dl (imgs.txt = the strategy pictures in page order, k = dl/img/kk; 1-N1 from part 1, then part 2).
usage (from the worktree root): python -I scripts/guides/builders/m8s/m8s/tools/fetch.py
first:  the pages (curl or this script) and parse.py on each:
  python -I scripts/guides/builders/m8s/m8s/tools/parse.py scripts/guides/.work/m8s/dl/game8-1.html > scripts/guides/.work/m8s/dl/game8-1.txt
  python -I scripts/guides/builders/m8s/m8s/tools/parse.py scripts/guides/.work/m8s/dl/game8-2.html > scripts/guides/.work/m8s/dl/game8-2.txt
then:   node scripts/guides/builders/m8s/m8s/tools/topng.cjs scripts/guides/.work/m8s/dl/img"""
import sys, re, os, urllib.request
sys.stdout.reconfigure(encoding="utf-8")
W = r"scripts/guides/.work/m8s"
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"}
os.makedirs(W + "/dl/img", exist_ok=True)


def get(url, f):
    if not os.path.exists(f):
        open(f, "wb").write(urllib.request.urlopen(urllib.request.Request(url, headers=UA)).read())


get("https://game8.jp/ff14/681843", W + "/dl/game8-1.html")
get("https://game8.jp/ff14/681846", W + "/dl/game8-2.html")
get("https://xivjpraids.com/7.0_dawntrail/savage_raids/m8s/", W + "/dl/xjr-m8s.html")
get("https://xivjpraids.com/images/7.0_dawntrail/m8s/markers.jpg", W + "/dl/xjr-markers.jpg")
get("https://xivjpraids.com/images/7.0_dawntrail/m8s/markers2.jpg", W + "/dl/xjr-markers2.jpg")
get("https://xivjpraids.com/images/7.0_dawntrail/m8s/revolutionary_reign.jpg", W + "/dl/xjr-revolutionary.jpg")
urls = []
# part 1: from the first strategy section (Extraplanar Pursuit) to "what to keep in mind for the second half";
# part 2: from Quake III to the timeline. game8's team icon and the two 40 px debuff icons are left out.
for f, a, b in (("game8-1.txt", "##h3 空間斬り", "##h2 後半にいくために"), ("game8-2.txt", "##h3 クエイガ", "##h2 クルーザー級零式4層後半のタイムライン")):
    txt = open(f"{W}/dl/{f}", encoding="utf-8").read()
    body = txt[txt.index(a): txt.index(b)]
    for u, w in re.findall(r"\[\[IMG (\S+) \| [^|]* \| (\S+)\]\]", body):
        if "5365350/" in u or w.startswith("40x"):
            continue
        urls.append(u)       # a picture game8 shows twice keeps both places (the same file)
    print(f, len(urls))
open(W + "/imgs.txt", "w", encoding="utf-8").write("\n".join(urls) + "\n")
for k, u in enumerate(urls, 1):
    get(u, f"{W}/dl/img/{k:02d}.raw")
    print(k, u)
