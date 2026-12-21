"""Provera slika koje korisnici šalju (slika staze, slika u komentaru)."""

MAX_IMAGE_BYTES = 5 * 1024 * 1024   # 5 MB


def detect_image_type(data):
    """Prepoznaje sliku po prvim bajtovima fajla, a ne po imenu ili onome što kaže browser.

    PNG uvek počinje bajtovima 89 50 4E 47 0D 0A 1A 0A, JPEG sa FF D8 FF,
    a WEBP sa "RIFF" + 4 bajta dužine + "WEBP". Za sve ostalo vraća None.
    """
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if data.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp"
    return None


def read_image(file):
    """Pročita fajl iz forme i proveri ga. Vraća (bajtovi, mimetype, poruka_greske)."""
    data = file.read(MAX_IMAGE_BYTES + 1)
    if len(data) > MAX_IMAGE_BYTES:
        return None, None, "Slika može imati najviše 5 MB."
    mimetype = detect_image_type(data)
    if mimetype is None:
        return None, None, "Dozvoljene su samo PNG, JPEG i WEBP slike."
    return data, mimetype, None
