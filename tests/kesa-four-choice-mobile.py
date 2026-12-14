"""Run with Playwright and Chromium: python3 tests/kesa-four-choice-mobile.py."""
from collections import Counter
from datetime import datetime, timedelta, timezone
from fractions import Fraction
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
import re
from pathlib import Path
import shutil
from threading import Thread

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
DAY = "2026-12-14"
NOW = datetime(2026, 12, 14, 0, 0, tzinfo=timezone.utc)
PLAN = json.loads((ROOT / "kesa-plan.json").read_text())
SUBJECTS = ("kanji", "keisan", "shakai", "rika")
RUN = "kesa-run-v1"
LOG = "kesa-log-v1"


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def session(browser, base, *, sets=None, saved=None, plan=None, time=NOW):
    context = browser.new_context(
        viewport={"width": 390, "height": 844},
        is_mobile=True, has_touch=True, timezone_id="Asia/Tokyo",
    )
    context.route("**/*", lambda r: r.continue_() if r.request.url.startswith(base) else r.abort())
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.clock.install(time=time)
    if sets is not None:
        plan = {"days": {DAY: {"sets": sets}}}
    if plan is not None:
        page.route("**/kesa-plan.json", lambda r: r.fulfill(json=plan))
    if saved:
        page.add_init_script(
            "Object.entries(" + json.dumps(saved) + ").forEach(([key, val]) => {"
            "if (localStorage.getItem(key) === null) localStorage.setItem(key, JSON.stringify(val)); });"
        )
    page.goto(base + "kesa.html?go=kesa")
    expect(page.locator(".qtext")).to_be_visible()
    return page, errors


def stored(page, key=RUN):
    return page.evaluate("(key) => JSON.parse(localStorage.getItem(key))", key)


def go(page, action):
    page.locator(f'[data-go="{action}"]').click()


def fresh_full_pool(browser, base):
    # Load the exact current pool in one dated set to inspect the entire authored rotation.
    page, errors = session(browser, base, sets=PLAN["pool"])
    lists = stored(page)["lists"]
    for subject, originals in PLAN["pool"].items():
        actual = [q for q in lists[subject] if not (subject == "keisan" and q.get("hint"))]
        assert len(actual) == len(originals)
        right_indexes = set()
        for original, display in zip(originals, actual):
            if subject in ("shakai", "rika") and "a" in original:
                assert len(original["distractors"]) == 3
                right = original.get("choiceAnswer", original["a"])
                assert set(display["c"]) == {right, *original["distractors"]}
                assert display["c"][display["k"]] == right
                assert display["q"] == original["q"] and display["a"] == original["a"]
                assert display.get("e") == original.get("e") and display.get("t") == original.get("t")
                right_indexes.add(display["k"])
            else:
                assert display == original
        if subject == "shakai":
            assert len(right_indexes) == 4, "The correct answer should not have a fixed position"
    assert not errors, errors
    page.context.close()
    print("PASS: full authored rotation (110 conversions), original wording/answers/timing, other formats and subjects")


def real_entry(browser, base):
    # The same direct URL Mikke Room links to, without substituting the plan or app.
    page, errors = session(browser, base)
    expect(page.locator("#time")).to_have_text("10:00")
    lists = stored(page)["lists"]
    for subject in ("shakai", "rika"):
        assert len(lists[subject]) < len(PLAN["pool"][subject])
        assert any(len(item.get("c", [])) == 4 for item in lists[subject])
        assert all(item.get("c") for item in lists[subject])
    for _ in range(2):
        go(page, "skip")
        go(page, "nextsec")
    expect(page.locator("article.c-shakai [data-pick]")).to_have_count(4)
    assert page.locator(".choice").evaluate_all("(buttons) => buttons.every(b => b.offsetHeight >= 44)")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    if os.getenv("KESA_SCREENSHOT"):
        page.screenshot(path=os.environ["KESA_SCREENSHOT"], full_page=True)
    assert not errors, errors
    page.context.close()
    print("PASS: real plan/pool from Mikke's direct link and accessible four choices at 390px")


def full_flow(browser, base):
    facts = {"q": "月の表面に見られる円形のくぼみは？", "a": "クレーター", "distractors": ["断層", "砂丘", "火山灰"]}
    dates = {"q": "日本国憲法が施行された日は？", "a": "1947年5月3日",
             "distractors": ["1946年5月3日", "1946年11月3日", "1947年11月3日"], "t": 30, "e": "公布とは別の日だよ。"}
    page, errors = session(browser, base, sets={
        "kanji": [{"q": "「先生」の読みは？", "a": "せんせい", "distractors": ["せいせい", "せんせ", "せんせう"]}],
        "keisan": [{"q": "1＋2＝？", "n": "3"}],
        "shakai": [dates],
        "rika": [facts],
    })
    expect(page.locator('[data-go="show"]')).to_be_visible()
    go(page, "show")
    expect(page.locator(".answer")).to_contain_text("せんせい")
    page.locator('[data-self="1"]').click()
    go(page, "next")
    go(page, "nextsec")
    page.locator('#typed').fill("3")
    page.locator('#typed').press("Enter")
    expect(page.locator(".verdict")).to_contain_text("せいかい")
    go(page, "next")
    go(page, "skip")
    go(page, "nextsec")

    choices = page.locator(".choice")
    expect(choices).to_have_count(4)
    expect(page.locator(".choice.right, .choice.wrong, .answer")).to_have_count(0)
    first = choices.all_text_contents()
    answer = stored(page)["lists"]["shakai"][0]["k"]
    wrong = (answer + 1) % 4
    choices.nth(wrong).click()
    expect(page.locator(".choice.wrong")).to_have_text(first[wrong])
    expect(page.locator(".choice.right")).to_have_text(dates["a"])
    expect(page.locator(".explain")).to_contain_text(dates["e"])
    expect(page.locator("#memo")).to_be_visible()
    page.reload()
    expect(page.locator(".choice.right")).to_have_text(dates["a"])
    assert choices.all_text_contents() == first
    assert stored(page)["wrong"]["shakai"] == [0]

    go(page, "next")
    go(page, "review-now")
    assert choices.all_text_contents() == first
    choices.nth(answer).click()
    expect(page.locator(".verdict")).to_contain_text("せいかい")
    go(page, "next")
    go(page, "nextsec")
    expect(page.locator("article.c-rika .choice")).to_have_count(4)
    choices.filter(has_text="クレーター").click()
    go(page, "next")
    expect(page.get_by_role("heading", name="40分おつかれさま！")).to_be_visible()
    assert (stored(page, LOG)[DAY]["answered"], stored(page, LOG)[DAY]["correct"]) == (5, 4)
    assert not errors, errors
    page.context.close()
    print("PASS: both subjects render, normal grading/review, refresh keeps picked option/order, handwritten memo, final score")


def old_in_progress(browser, base):
    q = {"q": "旧版の途中の問題", "a": "以前の答え"}
    unanswered = {"q": "前から未回答の問題", "a": "未回答分"}
    stamp = int(NOW.timestamp() * 1000)
    lists = dict.fromkeys(SUBJECTS, [])
    lists["shakai"] = [unanswered, q]
    run = {
        "v": 1, "date": DAY, "pid": None, "len": 600000, "phase": "run", "sec": 2,
        "start": stamp - 90000, "qStart": stamp - 10000, "studyAt": stamp,
        "paused": None, "lists": lists, "own": dict.fromkeys(SUBJECTS, True),
        "pos": {"kanji": 0, "keisan": 0, "shakai": 1, "rika": 0},
        "wrong": {"kanji": [], "keisan": [], "shakai": [0], "rika": []},
        "ans": None, "shown": True, "tally": [{"a": 0, "c": 0}, {"a": 0, "c": 0}, {"a": 1, "c": 0}, {"a": 0, "c": 0}],
        "work": {"i": None, "done": [True]},
    }
    log = {DAY: {"started": True, "work": [True]}}
    page, errors = session(
        browser, base,
        sets={"shakai": [{**q, "distractors": ["ひとつ", "ふたつ", "みっつ"]}]},
        saved={RUN: run, LOG: log},
    )
    expect(page.locator(".answer")).to_contain_text(q["a"])
    expect(page.locator(".choice")).to_have_count(0)
    assert stored(page) == run
    assert stored(page, LOG) == log
    assert not errors, errors
    page.context.close()
    print("PASS: opening the new app does not convert or overwrite an in-progress legacy run, answers, or work marks")


def special_formats(browser, base):
    written = {"q": "将来の記述", "a": "A", "written": True, "distractors": ["B", "C", "D"]}
    choices = {"q": "既存の2択", "c": ["東", "西"], "k": 0}
    duplicate = {"q": "重複した候補", "a": "A", "distractors": ["Ａ", "C", "D"]}
    missing = {"q": "候補なし", "a": "A"}
    numeric = {"q": "数字", "n": "5"}
    page, errors = session(browser, base, sets={"shakai": [written, choices, duplicate, missing, numeric]})
    assert stored(page)["lists"]["shakai"] == [written, choices, duplicate, missing, numeric]
    assert not errors, errors
    page.context.close()
    page, errors = session(browser, base, plan={})
    run = stored(page)
    assert all(q.get("c") for subject in ("shakai", "rika") for q in run["lists"][subject])
    assert not errors, errors
    page.context.close()
    print("PASS: later written opt-out, existing choices, safely missing/malformed options, and practice fallback")


def fraction_rotation(browser, base):
    math = PLAN["pool"]["keisan"]
    seen = set()
    for i in range(14):
        page, errors = session(browser, base, time=NOW + timedelta(days=i))
        run = stored(page)
        added = [q for q in run["lists"]["keisan"] if q.get("hint")]
        assert len(added) == 8
        assert run["lists"]["keisan"][1] == added[0] and run["lists"]["keisan"][3] == added[1]
        assert [q for q in run["lists"]["keisan"] if not q.get("hint")] == math[:len(run["lists"]["keisan"]) - 8]
        assert sum([q.get("t", 60) for q in run["lists"]["keisan"]]) <= 600
        ops = Counter()
        for q in added:
            l, op, r = re.fullmatch(r"([0-9/]+) ([＋−×÷]) ([0-9/]+) ＝ ？", q["q"]).groups()
            a, b = Fraction(l), Fraction(r)
            assert 0 < a < 1 and 0 < b < 1 and max(a.denominator, b.denominator) <= 10
            expected = {"＋": a + b, "−": a - b, "×": a * b, "÷": a / b}[op]
            assert expected > 0 and q["a"] == str(expected)
            assert q["q"] not in seen
            seen.add(q["q"])
            ops[op] += 1
        assert ops == Counter({"＋": 2, "−": 2, "×": 2, "÷": 2})
        assert not errors, errors
        page.context.close()
    assert len(seen) == 112
    print("PASS: 14 days, 112 unique simple examples, two examples of each operation per day, and time kept")


def fraction_flow_and_pool_cursor(browser, base):
    ordinary = [{"q": f"練習 {i} 番", "n": str(i), "t": 30} for i in range(24)]
    page, errors = session(browser, base, plan={"days": {}, "pool": {"keisan": ordinary}})
    go(page, "skip")
    go(page, "nextsec")
    assert stored(page)["lists"]["keisan"][0] == ordinary[0]
    page.locator('#typed').fill("0")
    page.locator('#typed').press("Enter")
    go(page, "next")
    exercise = stored(page)["lists"]["keisan"][1]
    assert exercise["hint"]
    hint = page.locator(".question-hint")
    expect(hint).not_to_have_attribute("open", "")
    expect(hint.locator("p")).not_to_be_visible()
    expect(page.locator(".answer")).to_have_count(0)
    hint.locator("summary").click()
    expect(hint.locator("p")).to_have_text(exercise["hint"])
    expect(page.locator(".answer")).to_have_count(0)
    expect(page.locator("#memo")).to_be_visible()
    page.reload()
    assert stored(page)["lists"]["keisan"][1] == exercise
    go(page, "show")
    expect(page.locator(".answer")).to_be_visible()
    page.locator('[data-self="1"]').click()
    expect(page.locator(".verdict")).to_contain_text("せいかい")
    assert stored(page)["tally"][1] == {"a": 2, "c": 2}

    # The eight extra questions use four minutes; the original items are not skipped in the pool.
    assert stored(page, "kesa-pool-v1")["keisan"]["n"] == 12
    page.clock.set_system_time(NOW + timedelta(days=1))
    page.goto(base + "kesa.html?go=kesa")
    expect(page.locator("article.c-kanji")).to_be_visible()
    assert stored(page)["lists"]["keisan"][0] == ordinary[12]
    assert not errors, errors
    page.context.close()
    print("PASS: hints are opt-in and reveal no answer, memo/self-score, refresh and next day's continuous pool")


def fraction_campaign_boundaries(browser, base):
    for utc_date, scheduled in [
        ("2026-12-13T14:59:59+00:00", False),
        ("2026-12-13T15:00:00+00:00", True),
        ("2026-12-27T14:59:59+00:00", True),
        ("2026-12-27T15:00:00+00:00", False),
    ]:
        page, errors = session(browser, base, time=datetime.fromisoformat(utc_date))
        run = stored(page)
        assert sum(bool(q.get("hint")) for q in run["lists"]["keisan"]) == (8 if scheduled else 0)
        assert any(q.get("distractors") is None and len(q.get("c", [])) == 4 for q in run["lists"]["shakai"])
        assert not errors, errors
        page.context.close()
    print("PASS: extra fraction window starts and ends at exact JST midnight, without expiring science/social choices")


def main():
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=str(ROOT))) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        base = f"http://127.0.0.1:{server.server_port}/"
        with sync_playwright() as p:
            executable = os.environ.get("CHROMIUM_PATH") or shutil.which("chromium")
            browser = p.chromium.launch(executable_path=executable)
            for check in (fresh_full_pool, real_entry, full_flow, old_in_progress, special_formats,
                          fraction_rotation, fraction_flow_and_pool_cursor, fraction_campaign_boundaries):
                check(browser, base)
            browser.close()
        server.shutdown()


if __name__ == "__main__":
    main()
