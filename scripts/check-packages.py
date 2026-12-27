"""Check the ZIPs and macOS app produced by the build scripts."""

import json
import os
from pathlib import Path
import subprocess
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
os.chdir(ROOT)


def go(*args):
    return subprocess.check_output(["go", *args], text=True).strip()


def require(condition, message):
    if not condition:
        raise SystemExit(message)


def check(label, binary, license_text, notices, terms):
    require(license_text and license_text == Path("LICENSE").read_bytes(), f"{label}: project license differs")
    require(terms == Path("web/MIKO_ASSET_TERMS.md").read_bytes(), f"{label}: Miko terms differ")
    require(Path("web/LICENSE-mesh.txt").read_bytes() in notices, f"{label}: missing Mesh Avatar license")
    header = Path("web/mesh.js").read_bytes().split(b"*/", 1)[0]
    require(b"fflate" in header and header in notices, f"{label}: missing fflate license")

    # Check the linked modules independently of the package list used by notices.sh.
    toolchain = f'Go toolchain ({go("env", "GOVERSION")})'
    licenses = {toolchain: Path(go("env", "GOROOT"))}
    for line in go("version", "-m", str(binary)).splitlines():
        fields = line.split()
        if fields[:1] == ["dep"]:
            name, version = fields[1:3]
            module = json.loads(go("list", "-mod=readonly", "-m", "-json", name))
            require(module["Version"] == version, f"{label}: version mismatch for {name}")
            licenses[f"{name} {version}"] = Path(module["Dir"])
    require(len(licenses) > 1, f"{label}: no linked module information")
    for name, directory in licenses.items():
        # Different modules can share identical license texts. Check each section.
        section = name.encode() + b"\n"
        for filename in ("LICENSE", "NOTICE", "NOTICE.txt", "PATENTS"):
            source = directory / filename
            if filename == "LICENSE" or source.is_file():
                data = source.read_bytes()
                if filename != "LICENSE":
                    section += f"\n{filename}\n".encode()
                section += data
                require(data and section in notices, f"{label}: missing {name} {filename}")
    print(f"{label}: verified project license, Go, {len(licenses)-1} modules, Mesh Avatar, fflate and Miko terms")


targets = [(os_name, arch) for os_name in ("linux", "windows") for arch in ("amd64", "arm64")]
mac = go("env", "GOHOSTOS") == "darwin"
if mac:
    targets.append(("darwin", go("env", "GOHOSTARCH")))
for system, arch in targets:
    name = f"os-pulse-avatar-{system}-{arch}"
    program = "os-pulse-avatar.exe" if system == "windows" else "os-pulse-avatar"
    folder = Path("build/packages") / name
    binary = folder / program
    with ZipFile(folder.with_suffix(".zip")) as archive:
        require(archive.read(program) == binary.read_bytes(), f"{name}: binary differs from ZIP")
        check(name, binary, archive.read("LICENSE"), archive.read("THIRD_PARTY.txt"),
              archive.read("MIKO_ASSET_TERMS.md"))

if mac:
    app = Path("build/OS Pulse Avatar.app/Contents")
    resources = app / "Resources"
    check("macOS menu bar", app / "MacOS/os-pulse-avatar",
          (resources / "LICENSE").read_bytes(),
          (resources / "THIRD_PARTY.txt").read_bytes(),
          (resources / "MIKO_ASSET_TERMS.md").read_bytes())
