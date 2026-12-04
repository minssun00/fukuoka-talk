"""하나은행 고시 엔화 환율(네이버 증권 경유)을 받아 rate.json 에 적는다. 값이 그대로면 파일을 건드리지 않는다."""
import json
import pathlib
import urllib.request

URL = "https://m.stock.naver.com/front-api/marketIndex/productDetail?category=exchange&reutersCode=FX_JPYKRW"
OUT = pathlib.Path(__file__).with_name("rate.json")

req = urllib.request.Request(URL, headers={"User-Agent": "Mozilla/5.0"})
with urllib.request.urlopen(req, timeout=15) as r:
    d = json.load(r)["result"]

per100 = float(d["closePrice"].replace(",", ""))
if d["symbolCode"] != "JPY" or not 500 < per100 < 1500:  # 엉뚱한 값이 올라가느니 실패가 낫다
    raise SystemExit(f"이상한 응답 {d.get('symbolCode')} {per100}")

new = {"rate": round(per100 / 100, 6), "per100": per100, "at": d["localTradedAt"],
       "round": d.get("degreeCount"), "src": "하나은행 고시"}
old = json.loads(OUT.read_text(encoding="utf-8")) if OUT.exists() else {}
if (old.get("per100"), old.get("at")) == (new["per100"], new["at"]):
    print("변동 없음", new)
else:
    OUT.write_text(json.dumps(new, ensure_ascii=False) + "\n", encoding="utf-8")
    print("갱신", new)
