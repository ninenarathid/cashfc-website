"""game8's M7S page, xivjpraids' page and their pictures, into .work/m7s/dl (imgs.txt = the strategy pictures in page order, k = dl/img/kk).
usage (from the worktree root): python -I scripts/guides/builders/m7s/m7s/tools/fetch.py
then: python -I scripts/guides/builders/m7s/m7s/tools/parse.py scripts/guides/.work/m7s/dl/game8.html > scripts/guides/.work/m7s/dl/game8.txt (once, before this)
and:  node scripts/guides/builders/m7s/m7s/tools/topng.cjs scripts/guides/.work/m7s/dl/img"""
import sys, re, os, urllib.request
sys.stdout.reconfigure(encoding="utf-8")
W = r"scripts/guides/.work/m7s"
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"}
os.makedirs(W + "/dl/img", exist_ok=True)


def get(url, f):
    if not os.path.exists(f):
        open(f, "wb").write(urllib.request.urlopen(urllib.request.Request(url, headers=UA)).read())


get("https://game8.jp/ff14/681274", W + "/dl/game8.html")
get("https://xivjpraids.com/7.0_dawntrail/savage_raids/m7s/", W + "/dl/xjr-m7s.html")
get("https://xivjpraids.com/images/7.0_dawntrail/m7s/markers.jpg", W + "/dl/xjr-markers.jpg")
txt = open(W + "/dl/game8.txt", encoding="utf-8").read()   # parse.py's output
# from the first strategy picture (Blade) to the last (Stoneringer 2, the second time, 6); game8's team icon left out
body = txt[txt.index("##h3 ストーンウェポン+ファーorニア・スマッシュ"): txt.index("⑥範囲が終わった後、ブルートダイブが来る")]
urls = []
for u in re.findall(r"\[\[IMG (\S+) \|", body):
    if "5365350/" in u or u in urls:
        continue
    urls.append(u)
open(W + "/imgs.txt", "w", encoding="utf-8").write("\n".join(urls) + "\n")
for k, u in enumerate(urls, 1):
    get(u, f"{W}/dl/img/{k:02d}.raw")
    print(k, u)
