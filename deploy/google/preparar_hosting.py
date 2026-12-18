"""Monta somente arquivos públicos versionados; não publica nem lê segredos."""
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[2]
PUBLIC = ROOT / "deploy/google/public"

def preparar():
    paths = subprocess.check_output(
        ["git", "ls-files", "-z", "--", "static"], cwd=ROOT
    ).decode().split("\0")
    allowed = {".html", ".css", ".js", ".mjs", ".json", ".svg", ".png",
               ".jpg", ".jpeg", ".webp", ".ico", ".woff", ".woff2", ".csv", ".txt", ".pdf"}
    # Não reaproveitar um artefato contendo caminhos que deixaram de ser públicos.
    expected = {
        path for path in filter(None, paths)
        if Path(path).suffix.lower() in allowed and not (ROOT / path).is_symlink()
    }
    if PUBLIC.exists():
        extra = {
            str(f.relative_to(PUBLIC)) for f in PUBLIC.rglob("*") if f.is_file()
        } - expected
        if extra:
            raise RuntimeError("Artefato contém arquivos fora da lista pública; use diretório de build limpo.")
    count = size = 0
    for path in filter(None, paths):
        src = ROOT / path
        if src.is_symlink() or src.suffix.lower() not in allowed:
            continue
        dst = PUBLIC / path
        dst.parent.mkdir(parents=True, exist_ok=True)
        data = src.read_bytes()
        dst.write_bytes(data)
        count += 1
        size += len(data)
    return count, size

if __name__ == "__main__":
    n, b = preparar()
    print(f"{n} arquivos públicos, {b} bytes. Nenhum recurso cloud criado.")
