"""Check release archives, their certificates, ELF page alignment and APK permissions."""
import os
import struct
import subprocess
import zipfile
from pathlib import Path

tools = Path(os.environ["ANDROID_HOME"]) / "build-tools/36.0.0"
apk = Path("dist/GPSMapCamera.apk")
aab = Path("dist/GPSMapCamera.aab")


def run(*cmd):
    return subprocess.check_output(cmd, text=True)


def check_elf(blob, name):
    if blob[:4] != b"\x7fELF":
        raise ValueError(name)
    bits64 = blob[4] == 2
    ph = struct.unpack_from("<Q" if bits64 else "<I", blob, 32 if bits64 else 28)[0]
    size, count = struct.unpack_from("<HH", blob, 54 if bits64 else 42)
    for i in range(count):
        entry = ph + i * size
        if struct.unpack_from("<I", blob, entry)[0] == 1:
            alignment = struct.unpack_from("<Q" if bits64 else "<I", blob, entry + (48 if bits64 else 28))[0]
            if alignment < 16384:
                raise ValueError(f"{name} has PT_LOAD alignment {alignment}")


for package in (apk, aab):
    with zipfile.ZipFile(package) as archive:
        if archive.testzip():
            raise ValueError("Archive integrity failed")
        libraries = [name for name in archive.namelist() if name.endswith(".so")]
        abis = {name.split("/")[-2] for name in libraries}
        if "arm64-v8a" not in abis:
            raise ValueError("No arm64 build")
        for lib in libraries:
            if lib.split("/")[-2] in {"arm64-v8a", "x86_64"}:
                check_elf(archive.read(lib), lib)
        print(package, len(libraries), "native libraries", sorted(abis))
run(tools / "zipalign", "-c", "-P", "16", "4", apk)
cert = run(tools / "apksigner", "verify", "--print-certs", apk)
if "Android Debug" in cert:
    raise ValueError("Debug signing detected")
fingerprint = cert.split("SHA-256 digest: ")[1].splitlines()[0].upper()
if fingerprint not in run("keytool", "-printcert", "-jarfile", aab).replace(":", "").upper():
    raise ValueError("Bundle certificate mismatch")
if "jar verified" not in run("jarsigner", "-verify", aab):
    raise ValueError("Bundle signature invalid")
permissions = run(tools / "aapt", "dump", "permissions", apk)
if "android.permission.RECORD_AUDIO" not in permissions:
    raise ValueError("Missing optional video audio permission")
legacy = [line for line in permissions.splitlines() if 'WRITE_EXTERNAL_STORAGE' in line]
if len(legacy) != 1 or "maxSdkVersion='28'" not in legacy[0]:
    raise ValueError("Gallery write permission must be limited to Android 9 and earlier")
for permission in ["ACCESS_BACKGROUND_LOCATION", "READ_EXTERNAL_STORAGE", "AD_ID"]:
    if permission in permissions:
        raise ValueError(permission)
print("Verified both archives, 64-bit ELF alignment, APK zip alignment and permissions.")
print("Signer SHA-256", fingerprint)
