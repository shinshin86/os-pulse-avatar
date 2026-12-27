"""Assemble the checked command-line packages, macOS app and viewer for GitHub Releases."""

import hashlib
import os
from pathlib import Path
import shutil
import subprocess
from zipfile import ZIP_DEFLATED, ZipFile

os.chdir(Path(__file__).resolve().parents[1])
build = Path("build")
out = build / "release"
targets = ("darwin-arm64", "linux-amd64", "linux-arm64", "windows-amd64", "windows-arm64")
packages = [f"os-pulse-avatar-{target}.zip" for target in targets]
menu = "os-pulse-avatar-menubar-darwin-arm64.zip"
viewer = "os-pulse-avatar-viewer.zip"
assets = sorted(packages + [menu, viewer])

host = subprocess.check_output(["go", "env", "GOHOSTOS", "GOHOSTARCH"], text=True).split()
if host != ["darwin", "arm64"]:
    raise SystemExit("Build release assets on an Apple Silicon Mac")
out.mkdir(exist_ok=True)
for path in out.iterdir():
    if path.is_symlink() or path.name not in assets + ["SHA256SUMS"]:
        raise SystemExit(f"Unexpected file in release directory: {path}")

for name in packages:
    shutil.copyfile(build / "packages" / name, out / name)

app = build / "OS Pulse Avatar.app"
subprocess.run(["codesign", "--verify", "--strict", app], check=True)
with ZipFile(out / menu, "w", ZIP_DEFLATED) as archive:
    for path in sorted(app.rglob("*")):
        if path.is_symlink() or path.name.startswith(".") or path.suffix == ".local":
            raise SystemExit(f"Unexpected file in app: {path}")
        if path.is_file():
            archive.write(path, path.relative_to(build))

js = (build / "viewer/viewer.js").read_bytes()
for notice in ("LICENSE", "web/LICENSE-mesh.txt", "web/MIKO_ASSET_TERMS.md"):
    if Path(notice).read_bytes() not in js:
        raise SystemExit(f"Missing {notice} in viewer.js")
# esbuild indents the bundled fflate notice.
header = Path("web/mesh.js").read_bytes().split(b"*/", 1)[0]
if b" ".join(header.split()) not in b" ".join(js.split()):
    raise SystemExit("Missing fflate license in viewer.js")

with ZipFile(out / viewer, "w", ZIP_DEFLATED) as archive:
    for name in ("index.html", "viewer.css", "viewer.js"):
        archive.write(build / "viewer" / name, name)
    archive.write("LICENSE")

checksums = []
for name in assets:
    path = out / name
    with ZipFile(path) as archive:
        if archive.testzip() is not None:
            raise SystemExit(f"Corrupt ZIP: {name}")
        prefix = "OS Pulse Avatar.app/Contents/Resources/" if name == menu else ""
        if archive.read(prefix + "LICENSE") != Path("LICENSE").read_bytes():
            raise SystemExit(f"Incorrect project license in {name}")
    checksums.append(f"{hashlib.sha256(path.read_bytes()).hexdigest()}  {name}\n")
(out / "SHA256SUMS").write_text("".join(checksums), encoding="ascii")
