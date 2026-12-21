#!/usr/bin/env python3
"""يحوّل data/*.json إلى data/*.js حتى يشتغل الموقع من index.html مباشرة (file://)
من غير سيرفر. التشغيل:  python3 tools/build-data.py
عدّل الـ JSON دائمًا، وبعدها شغّل السكربت ده."""
import json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
PAIRS = [("projects.json", "projects.js", "PROJECTS"), ("research.json", "research.js", "RESEARCH")]

for src, dst, var in PAIRS:
    data = json.loads((ROOT / "data" / src).read_text(encoding="utf-8"))
    body = json.dumps(data, ensure_ascii=False)
    (ROOT / "data" / dst).write_text(
        "/* ملف بيانات — متولّد من %s. عدّل الـJSON وشغّل tools/build-data.py */\n"
        "window.%s = %s;\n" % (src, var, body), encoding="utf-8")
    print("wrote data/%s (%d bytes)" % (dst, len(body)))
