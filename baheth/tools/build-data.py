#!/usr/bin/env python3
"""يحوّل data/*.json إلى ملفات JS تشتغل من index.html مباشرة (file://) من غير سيرفر.

- data/projects.js : فهرس المشاريع (خفيف) — أول حاجة الموقع محتاجها.
- data/research/_core.js : الافتراضات والبلوكات المشتركة لكل مادة.
- data/research/<subject>.js : ملفات مشاريع مادة واحدة، بتتحمّل لما تُفتح مادة/مشروع.
- data/research/manifest.js : خريطة مشروع → مادة، عشان المحمّل يعرف يجيب أي ملف.

التشغيل: python3 tools/build-data.py
عدّل الـ JSON دائمًا، وبعدها شغّل السكربت ده.
"""
import json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
D = ROOT / "data"
RD = D / "research"
RD.mkdir(exist_ok=True)

def write(path, var, body, header):
    path.write_text(header + "window.%s = %s;\n" % (var, body), encoding="utf-8")
    print("wrote %s (%d bytes)" % (path.relative_to(ROOT), len(body)))

projects = json.loads((D / "projects.json").read_text(encoding="utf-8"))
research = json.loads((D / "research.json").read_text(encoding="utf-8"))

write(D / "projects.js", "PROJECTS", json.dumps(projects, ensure_ascii=False),
      "/* ملف بيانات — متولّد من projects.json. عدّل الـJSON وشغّل tools/build-data.py */\n")

core = {k: research[k] for k in ("_defaults", "_shared") if k in research}
write(RD / "_core.js", "RESEARCH", json.dumps(core, ensure_ascii=False),
      "/* مشترك: افتراضات كل مادة وبلوكاتها. متولّد من research.json */\n")

# subject key for every project id (from the catalogue)
subj_of = {}
for key, subj in (projects.get("subjects") or {}).items():
    for p in subj.get("projects") or []:
        subj_of[p["id"]] = key

manifest, orphans, written = {}, [], 0
for pid, doc in research.items():
    if pid.startswith("_"):
        continue
    if pid not in subj_of:
        orphans.append(pid)
        continue
    body = json.dumps({pid: doc}, ensure_ascii=False)
    (RD / (pid + ".js")).write_text(
        "/* مشروع %s. متولّد من research.json */\n"
        "window.RESEARCH = window.RESEARCH || {};\n"
        "Object.assign(window.RESEARCH, %s);\n" % (pid, body), encoding="utf-8")
    print("wrote data/research/%s.js (%d bytes)" % (pid, len(body)))
    manifest[pid] = "research/" + pid + ".js"
    written += 1

write(RD / "manifest.js", "RESEARCH_MANIFEST", json.dumps(manifest, ensure_ascii=False),
      "/* خريطة: معرّف المشروع → ملفه */\n")

print("project files:", written, "| orphans:", orphans)
