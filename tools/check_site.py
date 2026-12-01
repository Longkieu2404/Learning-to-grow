#!/usr/bin/env python3
"""Kiểm tra bộ file của trang web trước khi đẩy lên GitHub: mọi `import ... from "./x.js"` phải có file x.js,
và mọi tên được import phải được file đó export. Bắt lỗi "đã cập nhật thiếu/lệch file" làm trang kẹt ở màn hình đăng nhập.
Chạy:  python tools/check_site.py          (đứng ở thư mục gốc dự án)
"""
import pathlib, re, sys

JS = pathlib.Path(__file__).resolve().parent.parent / "public/js"
IMPORT = re.compile(r'import\s+(?:\{([^}]*)\}|\*\s+as\s+\w+|\w+)\s+from\s+"(\./[^"]+)"')
EXPORT = re.compile(r'export\s+(?:async\s+)?(?:const|let|var|function\*?|class)\s+([A-Za-z_$][\w$]*)')

def exports(path):
    return set(EXPORT.findall(path.read_text(encoding="utf8")))

problems, files = [], sorted(JS.glob("*.js"))
for f in files:
    for names, mod in IMPORT.findall(f.read_text(encoding="utf8")):
        target = (f.parent / mod).resolve()
        if not target.exists():
            problems.append(f"{f.name}: thiếu file {mod[2:]}"); continue
        if names:
            have = exports(target)
            for n in [x.strip().split(" as ")[0].strip() for x in names.split(",") if x.strip()]:
                if n not in have:
                    problems.append(f"{f.name}: {target.name} chưa có `{n}` (file {target.name} đang là bản cũ?)")
print(f"Đã kiểm tra {len(files)} file trong public/js: " + ", ".join(p.name for p in files))
if problems:
    print("\nCÓ LỖI — chép lại các file sau từ bản zip mới nhất rồi chạy lại:")
    for p in problems: print("  ✗", p)
    sys.exit(1)
print("\nOK — các file khớp nhau.")
