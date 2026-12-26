#!/usr/bin/env python3
"""Claude 가 고친 코드를 자동으로 검사한다. .claude/settings.json 의 훅이 부른다.

  edit : 파일 하나를 고친 직후. 포맷을 맞추고 lint 를 돌린다.
  stop : 턴이 끝날 때. 커밋 전인 코드 전체의 lint 와 타입을 본다.
         셸 명령으로 고친 파일은 edit 가 못 잡으므로 여기서 잡는다.
         사용자가 고치던 파일일 수 있어 파일을 바꾸지 않는다.

종료 코드: 0 통과 / 2 문제를 Claude 에게 돌려준다 / 1 검사 자체가 못 돌았다(막지 않는다)
"""
import json
import os
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(os.environ.get("CLAUDE_PROJECT_DIR") or Path(__file__).parents[2]).resolve()
BIN = ROOT / "node_modules" / ".bin"
CODE = {".ts", ".tsx", ".js", ".mjs", ".cjs"}
MAX_CHARS = 6000


def run(*args):
    done = subprocess.run(
        [str(a) for a in args], cwd=ROOT, capture_output=True, text=True
    )
    return done.returncode, (done.stdout + done.stderr).strip()


def is_code(path):
    """프로젝트 안에 지금 있는 코드 파일인가. 생성물은 ESLint 가 스스로 무시한다."""
    return (
        path.suffix in CODE
        and path.is_file()
        and ROOT in path.parents
        and "node_modules" not in path.parts
    )


def lint(paths):
    # --quiet: 경고는 돌려주지 않는다. 막을 것은 에러로 걸어 둔 규칙뿐이다.
    return run(BIN / "eslint", "--quiet", "--no-warn-ignored", *paths)


def typecheck():
    # 라우트를 더하거나 지웠으면 타입을 다시 만들어야 거짓 에러가 안 난다.
    code, out = run(BIN / "next", "typegen")
    return (code, out) if code else run(BIN / "tsc", "--noEmit", "--pretty", "false")


def changed_code():
    # -z: 한글이나 대괄호가 든 경로를 그대로 받는다.
    _, tracked = run("git", "diff", "HEAD", "--name-only", "--diff-filter=d", "-z")
    _, added = run("git", "ls-files", "--others", "--exclude-standard", "-z")
    names = {n for n in (tracked + "\0" + added).split("\0") if n}
    return sorted(p for p in (ROOT / n for n in names) if is_code(p))


def give_back(title, body):
    sys.stderr.write(f"{title}\n\n{body[:MAX_CHARS]}\n")
    sys.exit(2)


def on_edit(event):
    raw = (event.get("tool_input") or {}).get("file_path")
    path = Path(raw).resolve() if raw else None
    if not path or not is_code(path):
        return
    # 문법이 깨져 포맷이 실패하면 아래 lint 가 같은 문제를 더 잘 설명한다.
    run(BIN / "prettier", "--write", "--ignore-unknown", path)
    code, out = lint([path])
    if code == 1:
        give_back("방금 고친 파일이 lint 에 걸렸다. 규칙을 끄지 말고 코드를 고친다.", out)
    if code:
        sys.exit(f"lint 가 돌지 못했다:\n{out[:MAX_CHARS]}")


def on_stop(event):
    # 이 훅 때문에 이미 한 번 이어서 일한 턴이면 다시 막지 않는다. 끝없이 도는 것을 막는다.
    if event.get("stop_hook_active"):
        return
    paths = changed_code()
    if not paths:
        return
    with ThreadPoolExecutor() as pool:
        linting, typing = pool.submit(lint, paths), pool.submit(typecheck)
        results = [("lint", *linting.result()), ("타입", *typing.result())]
    failed = [f"[{name}]\n{out}" for name, code, out in results if code]
    if failed:
        give_back(
            "커밋 전인 코드에 문제가 있다. 이번에 네가 고친 것이면 고치고 끝낸다. "
            "네가 건드리지 않은 파일이면 고치지 말고 사용자에게 알린다.",
            "\n\n".join(failed),
        )


if __name__ == "__main__":
    if not (BIN / "eslint").exists():
        sys.exit("node_modules 가 없어 코드 검사를 건너뛴다. pnpm install 이 필요하다.")
    {"edit": on_edit, "stop": on_stop}[sys.argv[1]](json.load(sys.stdin))
