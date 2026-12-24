# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Fetches photos from the links that contributors send, and makes safe copies to look at.

usage: python tools/look_at_photos.py LINK [LINK ...]     prints the folder with the safe copies and what was skipped
       python tools/look_at_photos.py --done FOLDER       deletes that folder

Read docs/PHOTO_LINKS.md first. Run it only in a throwaway environment without keys or accounts. It never prints file
names, folder names or other text from the sender. Needs requests and Pillow, which pipeline/requirements.txt brings.
"""
import html.parser, json, os, re, resource, shutil, subprocess, sys, tempfile, time
from pathlib import Path
from urllib.parse import parse_qs, quote, unquote, urljoin, urlsplit

SITES = json.loads(Path(__file__).with_name("photo-sites.json").read_text())
PHOTOS, EACH_MB, ALL_MB, SECONDS = 40, 25, 300, 60   # the most photos, the largest file, the largest total, the longest download
PIXELS, WIDTH = 120_000_000, 2048                    # the largest photo we decode, and the longest side of the copy
PREFIX = "photos-to-look-at-"
ID = r"[-\w]{20,80}"


class Skip(Exception):
    """A link or file that we don't open. The message is our own text and never the sender's."""


def allowed(url, site):
    u = urlsplit(url)
    return u.scheme == "https" and u.port in (None, 443) and not u.username and any(
        u.hostname == h or h[0] == "." and (u.hostname or "").endswith(h) for h in SITES[site]["files"])


def fetch(session, url, site, most):
    """Downloads at most `most` bytes. Every redirect must stay on the site's own hosts."""
    end = time.monotonic() + SECONDS
    for _ in range(6):
        if not allowed(url, site):
            raise Skip("it leads to a site that is not on our list, or to a sign-in page")
        with session.get(url, stream=True, allow_redirects=False, timeout=15) as r:
            if r.is_redirect:
                url = urljoin(url, r.headers["location"])
                continue
            if r.status_code in (429, 503):
                raise Skip("the site asks us to wait. Try again later")
            if r.status_code != 200:
                raise Skip(f"it can't be opened without signing in, or it is gone (code {r.status_code})")
            data = bytearray()
            for part in r.iter_content(65536):
                data += part
                if len(data) > most:
                    raise Skip(f"it is larger than {most // 1_000_000} MB")
                if time.monotonic() > end:
                    raise Skip("the download takes too long")
            return bytes(data)
    raise Skip("it redirects too often")


def kind(data):
    """The real type of a file, from its first bytes. The name and what the server says don't count."""
    if data[:3] == b"\xff\xd8\xff":
        return "JPEG"
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return "PNG"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "WEBP"
    if data[4:8] == b"ftyp":
        raise Skip("it is a video or an iPhone HEIC photo. Ask for a JPEG")
    if data[:200].lstrip()[:1] == b"<":
        raise Skip("it is a web page, a sign-in page or an SVG and not a photo")
    raise Skip("it is not a JPEG, PNG or WebP photo")


def as_json(data):
    try:
        return json.loads(data)
    except ValueError:
        raise Skip("the site didn't answer as expected") from None


class Folder(html.parser.HTMLParser):
    """The file links in the plain list view of a shared Drive folder."""

    def __init__(self):
        super().__init__()
        self.files, self.other = [], 0

    def handle_starttag(self, tag, attrs):
        link = dict(attrs).get("href") or "" if tag == "a" else ""
        if m := re.match(rf"https://drive\.google\.com/file/d/({ID})/", link):
            self.files.append(m[1])
        elif re.match(r"https://(drive|docs)\.google\.com/", link):
            self.other += 1


def drive_file(i):
    return f"https://drive.google.com/uc?export=download&id={i}"


def photos_in(session, link):
    """Turns one link into (site, addresses of single files, how many other things the folder holds)."""
    u = urlsplit(link.strip())
    site, path, query = (u.hostname or "").lower(), u.path, parse_qs(u.query)
    site = {"flickr.com": "www.flickr.com", "dropbox.com": "www.dropbox.com", "mapillary.com": "www.mapillary.com"}.get(site, site)
    if u.scheme != "https" or u.username or u.port not in (None, 443) or site not in SITES or site[0] == "_":
        raise Skip("this site is not on our list. Shortened links are not opened either")
    if why := SITES[site].get("by_hand"):
        raise Skip(why)
    if site == "drive.google.com":
        if m := re.fullmatch(rf"/drive/(?:u/\d/)?folders/({ID})/?", path):
            view = Folder()
            view.feed(fetch(session, f"https://drive.google.com/embeddedfolderview?id={m[1]}", site, 5_000_000).decode("utf-8", "replace"))
            if not view.files:
                raise Skip("the folder is empty, holds no photos, or isn't shared with everyone")
            return site, [drive_file(i) for i in dict.fromkeys(view.files)], view.other
        m = re.fullmatch(rf"/file/d/({ID})(?:/\w*)?", path) or path in ("/open", "/uc") and re.fullmatch(f"({ID})", query.get("id", [""])[0])
        if m:
            return site, [drive_file(m[1])], 0
    if site == "www.dropbox.com":
        if re.match(r"/(scl/fo|sh)/", path):
            raise Skip("Dropbox gives a folder only as a ZIP file, which we don't open. Ask for a link to each photo")
        if re.match(r"/(scl/fi|s)/[\w-]+/", path):
            key = query.get("rlkey", [""])[0]
            return site, [f"https://www.dropbox.com{quote(unquote(path))}?{f'rlkey={quote(key)}&' if key else ''}dl=1"], 0
    if site == "commons.wikimedia.org" and (m := re.fullmatch(r"/wiki/(File:.+)", unquote(path))):
        a = as_json(fetch(session, f"https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url&iiurlwidth={WIDTH}&titles={quote(m[1])}", site, 1_000_000))
        try:
            info = next(iter(a["query"]["pages"].values()))["imageinfo"][0]
            return site, [info.get("thumburl") or info["url"]], 0
        except (KeyError, IndexError, StopIteration):
            raise Skip("this photo doesn't exist on Wikimedia Commons") from None
    if site == "www.flickr.com" and re.fullmatch(r"/photos/[\w@-]+/\d+(/.*)?", path):
        a = as_json(fetch(session, f"https://www.flickr.com/services/oembed/?format=json&url={quote('https://www.flickr.com' + path, safe='')}", site, 1_000_000))
        if a.get("type") == "photo" and isinstance(a.get("url"), str):
            return site, [a["url"]], 0
    raise Skip("this is not a link to a photo or, on Google Drive, to a folder")


def decode(source, target):
    """Runs in a process of its own with little memory and time. Only the pixels are kept: no location, comments or hidden data."""
    resource.setrlimit(resource.RLIMIT_AS, (1_500_000_000,) * 2)
    resource.setrlimit(resource.RLIMIT_CPU, (20, 20))
    resource.setrlimit(resource.RLIMIT_FSIZE, (20_000_000,) * 2)
    from PIL import Image, ImageOps
    Image.MAX_IMAGE_PIXELS = PIXELS
    im = Image.open(source, formats=["JPEG", "PNG", "WEBP"])
    if im.width * im.height > PIXELS:
        raise ValueError("too large")
    im.draft("RGB", (WIDTH, WIDTH))
    im.thumbnail((WIDTH, WIDTH))
    im = ImageOps.exif_transpose(im).convert("RGB")
    Image.frombytes("RGB", im.size, im.tobytes()).save(target, "JPEG", quality=88)


def safe_copy(data, folder, number):
    kind(data)
    raw, copy = folder / "raw", folder / f"{number:02d}.jpg"
    raw.write_bytes(data)
    try:
        ok = subprocess.run([sys.executable, "-I", __file__, "--decode", raw, copy], env={}, capture_output=True, timeout=40).returncode == 0
    except subprocess.TimeoutExpired:
        ok = False
    finally:
        raw.unlink()
    if not ok:
        copy.unlink(missing_ok=True)
        raise Skip("the photo is damaged or far too large")


def look(links, session):
    folder, count, left = Path(tempfile.mkdtemp(prefix=PREFIX)), 0, ALL_MB * 1_000_000
    for n, link in enumerate(links, 1):
        try:
            site, files, other = photos_in(session, link)
        except Skip as e:
            print(f"link {n}: skipped, {e}")
            continue
        except OSError:
            print(f"link {n}: skipped, the site didn't answer")
            continue
        if other:
            print(f"link {n}: {other} subfolders or documents not opened")
        for f, address in enumerate(files, 1):
            if count == PHOTOS or left <= 0:
                print(f"link {n}: stopped at file {f} of {len(files)}, the limit is {PHOTOS} photos or {ALL_MB} MB")
                break
            try:
                data = fetch(session, address, site, min(EACH_MB * 1_000_000, left))
                left -= len(data)
                safe_copy(data, folder, count + 1)
                count += 1
                print(f"link {n}, file {f}: {folder.name}/{count:02d}.jpg")
            except Skip as e:
                print(f"link {n}, file {f}: skipped, {e}")
            except OSError:
                print(f"link {n}, file {f}: skipped, the site didn't answer")
    print(f"{count} safe copies in {folder}\nWhen you are finished: python tools/look_at_photos.py --done {folder}")
    return folder


def done(folder):
    folder = Path(folder).resolve()
    if folder.parent != Path(tempfile.gettempdir()).resolve() or not folder.name.startswith(PREFIX):
        sys.exit("This is not a folder that this program made.")
    shutil.rmtree(folder)
    print("Deleted.")


def main(args):
    if args[:1] == ["--decode"]:
        return decode(*args[1:3])
    if args[:1] == ["--done"] and len(args) == 2:
        return done(args[1])
    if not args or args[0].startswith("-"):
        sys.exit(__doc__)
    import requests
    with requests.Session() as session:
        session.auth = lambda r: r   # never send a saved password
        session.headers["User-Agent"] = "photo-link-check/1.0"
        look(args, session)


if __name__ == "__main__":
    main(sys.argv[1:])
