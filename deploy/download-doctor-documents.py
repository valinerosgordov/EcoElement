"""Download the public document manifest into persistent storage (no database changes)."""
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from pathlib import Path
import json
import sys
from urllib.parse import urlparse
from urllib.request import urlopen


def download(item: dict[str, str], target: Path) -> dict[str, str | int]:
    url = item["originalUrl"]
    name = item["fileName"]
    if urlparse(url).hostname != "eco-element10.ru" or Path(name).name != name or not name.endswith(".pdf"):
        raise ValueError("Unexpected document source or filename")
    path = target / name
    if path.exists():
        data = path.read_bytes()
    else:
        with urlopen(url, timeout=120) as response:
            data = response.read(50 * 1024 * 1024)
            expected = response.headers.get("Content-Length")
            if expected and len(data) != int(expected):
                raise ValueError(f"Incomplete download: {name}")
        if not data.startswith(b"%PDF-") or b"%%EOF" not in data[-2048:]:
            raise ValueError(f"Invalid PDF: {name}")
        part = path.with_suffix(".pdf.part")
        part.write_bytes(data)
        part.replace(path)
    if not data.startswith(b"%PDF-"):
        raise ValueError(f"Not a PDF: {name}")
    print(f"SAVED {name} {len(data)}", flush=True)
    return {"file": name, "bytes": len(data), "sha256": sha256(data).hexdigest(), "sourceUrl": url}


def main() -> None:
    manifest = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    target = Path(sys.argv[2]).resolve()
    target.mkdir(parents=True, exist_ok=True)
    documents = [item for item in manifest if item.get("originalUrl")]
    with ThreadPoolExecutor(max_workers=3) as pool:
        results = list(pool.map(lambda item: download(item, target), documents))
    (target / "manifest.json").write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"COMPLETE {len(results)} documents, {sum(int(row['bytes']) for row in results)} bytes")


if __name__ == "__main__":
    main()
