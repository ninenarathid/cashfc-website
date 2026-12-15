"""game8's M6S page and its pictures, into .work/m6s/dl (imgs.txt = the strategy pictures in page order, k = dl/img/kk).
usage (from the worktree root): python -I scripts/guides/builders/m6s/m6s/tools/fetch.py
then: node scripts/guides/builders/m6s/m6s/tools/topng.cjs scripts/guides/.work/m6s/dl/img"""
import sys, re, os, urllib.request
sys.stdout.reconfigure(encoding="utf-8")
W = r"scripts/guides/.work/m6s"
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"}
os.makedirs(W + "/dl/img", exist_ok=True)
page = W + "/dl/game8.html"
if not os.path.exists(page):
    open(page, "wb").write(urllib.request.urlopen(urllib.request.Request("https://game8.jp/ff14/681086", headers=UA)).read())
txt = open(W + "/dl/game8.txt", encoding="utf-8").read()   # parse.py's output
# from the first strategy picture (Color Riot) to the last (the 8 towers screenshot); the check marks left out
body = txt[txt.index("カラーライオット　判断") - 120: txt.index("8塔は実際このような形で出る")]
urls = []
for u in re.findall(r"\[\[IMG (\S+) \|", body):
    if "4186217/" in u or u in urls:
        continue
    urls.append(u)
open(W + "/imgs.txt", "w", encoding="utf-8").write("\n".join(urls) + "\n")
for k, u in enumerate(urls, 1):
    f = f"{W}/dl/img/{k:02d}.raw"
    if not os.path.exists(f):
        open(f, "wb").write(urllib.request.urlopen(urllib.request.Request(u, headers=UA)).read())
    print(k, u)
