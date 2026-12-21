#!/usr/bin/env python3
"""检查 MV 网页：必需文件是否齐全、网页能否正常打开并渲染出画面。"""
import functools, http.server, json, os, pathlib, socket, sys, threading, time

ROOT = pathlib.Path(__file__).resolve().parent.parent
REQUIRED = ["index.html", "mv/mv.js", "scene.js", "song.json", "cues.json", "audio.mp3", "fonts/fonts.json"]
errors = []


def check_static():
    for rel in REQUIRED:
        p = ROOT / rel
        if not p.is_file() or p.stat().st_size == 0:
            errors.append(f"缺少文件或文件为空：{rel}")
    for rel in ["song.json", "cues.json", "fonts/fonts.json"]:
        try:
            json.loads((ROOT / rel).read_text(encoding="utf-8"))
        except Exception as e:
            errors.append(f"JSON 无法解析：{rel}（{e}）")
    try:
        fonts = json.loads((ROOT / "fonts/fonts.json").read_text(encoding="utf-8"))
        for name, url in fonts.items():
            if not (ROOT / url).is_file():
                errors.append(f"字体文件缺失：{name} -> {url}")
    except Exception:
        pass
    try:
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        for ref in ["mv/mv.js", "scene.js"]:
            if f'src="{ref}"' not in html:
                errors.append(f"index.html 没有引用 {ref}")
    except Exception:
        pass
    if errors:
        fail()


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    handler = functools.partial(Quiet, directory=str(ROOT))
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, httpd.server_address[1]


def check_page():
    from playwright.sync_api import sync_playwright
    httpd, port = serve()
    try:
        with sync_playwright() as p:
            try:
                browser = p.chromium.launch()
            except Exception:
                fallback = os.environ.get("CHROME_PATH") or r"C:\Program Files\Google\Chrome\Application\chrome.exe"
                browser = p.chromium.launch(executable_path=fallback)
            page = browser.new_page(viewport={"width": 1280, "height": 720})
            page_errors, bad_responses = [], []
            page.on("pageerror", lambda e: page_errors.append(str(e)))
            page.on("console", lambda m: page_errors.append(m.text) if m.type == "error" and "favicon" not in m.text else None)
            page.on("response", lambda r: bad_responses.append(f"{r.status} {r.url}") if r.status >= 400 else None)
            url = f"http://127.0.0.1:{port}/index.html"
            page.goto(url, wait_until="domcontentloaded", timeout=60000)
            t0 = time.time()
            while time.time() - t0 < 60:
                state = page.evaluate("[window.READY === true, window.MV_ERROR || null]")
                if state[1]:
                    errors.append(f"页面加载出错：{state[1]}")
                    break
                if state[0]:
                    break
                time.sleep(0.2)
            else:
                errors.append("等待 60 秒后页面仍未加载完成（READY 未置为 true）")
            if not errors:
                if page.query_selector("#loading"):
                    errors.append("加载提示 #loading 在页面就绪后仍未移除")
                # 渲染一帧，确认画布真的画出内容
                info = page.evaluate("""() => {
                    const log = window.render(12);
                    const c = document.getElementById('c');
                    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
                    let min = 255, max = 0, sum = 0, n = 0;
                    for (let i = 0; i < d.length; i += 4000) { const v = (d[i] + d[i+1] + d[i+2]) / 3; min = Math.min(min, v); max = Math.max(max, v); sum += v; n++; }
                    return { w: c.width, h: c.height, logLen: Array.isArray(log) ? log.length : -1, min, max, avg: sum / n };
                }""")
                if info["w"] < 1280 or info["h"] < 720:
                    errors.append(f"画布尺寸异常：{info['w']}x{info['h']}")
                if info["max"] - info["min"] < 20:
                    errors.append(f"画布内容看起来是空白/纯色：{info}")
                if info["logLen"] < 0:
                    errors.append("window.render(12) 没有返回歌词日志")
                print(f"页面已正常加载：画布 {info['w']}x{info['h']}，渲染 12s 帧亮度范围 {info['min']:.0f}–{info['max']:.0f}")
            if page_errors:
                errors.append("页面报错：" + " | ".join(page_errors[:5]))
            if bad_responses:
                errors.append("资源加载失败：" + " | ".join(bad_responses[:5]))
            browser.close()
    finally:
        httpd.shutdown()
    if errors:
        fail()


def fail():
    print("❌ 检查未通过：")
    for e in errors:
        print(" -", e)
    sys.exit(1)


if __name__ == "__main__":
    check_static()
    print("✅ 必需文件与 JSON 检查通过")
    check_page()
    print("✅ 自动检查全部通过")
