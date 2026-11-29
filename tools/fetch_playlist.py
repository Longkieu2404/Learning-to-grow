#!/usr/bin/env python3
"""Lấy toàn bộ video của một danh sách phát YouTube bằng YouTube Data API v3 và ghi vào public/js/videos-data.js.
Chỉ dùng thư viện có sẵn của Python.

Chuẩn bị (một lần):
  1) Google Cloud Console (dự án learning-to-grow) → APIs & Services → Library → bật "YouTube Data API v3".
  2) Khóa API: dùng khóa đã tạo (vào Credentials → mở khóa → API restrictions → tick thêm "YouTube Data API v3"),
     hoặc tạo khóa mới chỉ cho API này. KHÔNG đưa khóa lên GitHub.
Chạy:
  $env:GOOGLE_API_KEY="khóa-của-bạn"                       (Mac/Linux: export GOOGLE_API_KEY=...)
  python tools/fetch_playlist.py "https://www.youtube.com/playlist?list=PLxxxx"
Kết quả: in danh sách đánh số (tên video, thời lượng, nhúng được hay không) và ghi file dữ liệu.
Video riêng tư, đã xóa hoặc bị tắt nhúng sẽ bị bỏ qua (có báo cáo), vì không phát được trong trang web.
"""
import json, os, pathlib, re, sys, urllib.error, urllib.parse, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "public/js/videos-data.js"
API = "https://www.googleapis.com/youtube/v3"

def call(path, key, **params):
    url = f"{API}/{path}?{urllib.parse.urlencode({**params, 'key': key})}"
    try:
        with urllib.request.urlopen(url, timeout=30) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        hint = {403: " → Kiểm tra: đã bật YouTube Data API v3, và khóa API được phép dùng API này (API restrictions).",
                400: " → Kiểm tra lại khóa API hoặc mã danh sách phát.", 404: " → Không tìm thấy danh sách phát (riêng tư hoặc sai mã)."}.get(e.code, "")
        sys.exit(f"Lỗi HTTP {e.code}: {e.read().decode('utf8', 'replace')[:300]}{hint}")

def seconds(iso):                       # PT1H2M3S → giây
    m = re.fullmatch(r"P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?", iso or "")
    d, h, mi, s = (int(x or 0) for x in m.groups()) if m else (0, 0, 0, 0)
    return ((d * 24 + h) * 60 + mi) * 60 + s

def fetch(playlist_id, key):
    ids, token = [], None
    while True:                         # lấy theo trang 50 video
        r = call("playlistItems", key, part="contentDetails", maxResults=50, playlistId=playlist_id, **({"pageToken": token} if token else {}))
        ids += [i["contentDetails"]["videoId"] for i in r.get("items", [])]
        token = r.get("nextPageToken")
        if not token:
            break
    info = {}
    for k in range(0, len(ids), 50):    # chi tiết: tên, thời lượng, có nhúng được không
        r = call("videos", key, part="snippet,contentDetails,status", id=",".join(ids[k:k + 50]))
        for v in r.get("items", []):
            info[v["id"]] = v
    return ids, info

def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    m = re.search(r"list=([\w-]+)", sys.argv[1]); pid = m.group(1) if m else sys.argv[1]
    key = os.environ.get("GOOGLE_API_KEY", "")
    if not key:
        sys.exit("Chưa có khóa. Đặt biến môi trường GOOGLE_API_KEY (xem hướng dẫn ở đầu file).")
    ids, info = fetch(pid, key)
    keep, skipped = [], []
    for n, vid in enumerate(ids, 1):
        v = info.get(vid)
        if not v:
            skipped.append((n, vid, "đã xóa hoặc riêng tư")); continue
        st = v["status"]; title = v["snippet"]["title"]; sec = seconds(v["contentDetails"].get("duration"))
        ok = st.get("embeddable", False) and st.get("privacyStatus") in ("public", "unlisted")
        print(f"{n:>3}. {'✓' if ok else '✗'} {title}  ({sec // 60}:{sec % 60:02d})  [{vid}]")
        (keep if ok else skipped).append({"id": vid, "title": title, "sec": sec} if ok else (n, vid, "tắt nhúng hoặc không công khai"))
    OUT.write_text("// Tạo tự động bởi tools/fetch_playlist.py — có thể sửa tay (đổi tên bài, xóa video)\nexport const VIDEOS = "
                   + json.dumps(keep, ensure_ascii=False, indent=2) + ";\n", encoding="utf8")
    print(f"\nĐã ghi {len(keep)}/{len(ids)} video vào {OUT.relative_to(ROOT) if OUT.is_relative_to(ROOT) else OUT}")
    for n, vid, why in skipped:
        print(f"  bỏ qua #{n} [{vid}]: {why}")

if __name__ == "__main__":
    main()
