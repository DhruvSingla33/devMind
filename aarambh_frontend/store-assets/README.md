# Aarambh — Store & app assets

Auto-captured from the live labs (`public/labs/*.html`) via headless Chrome (real GPU).
Regenerate with the capture scripts in the session scratchpad if labs change.

## Folders

| Folder | Size | Use |
|---|---|---|
| `heroes/` | 2560×1600 (16:10) | Source hero frames. Use for a feature graphic or wide banners. |
| `screenshots-phone/` | 1080×2322 (portrait) | **Play Store phone screenshots** — real mobile layout. Upload 2–8. |
| `thumbnails/` | 1200×750 (16:10) | In-app / website model-card banners. |

One image per lab: echo, heart-sounds, cardiac-cycle, ecg, liver-usg, lung, inguinal, abg, diagnose.

## Notes
- `inguinal` shows the lab's native dissection layout (3D canal + colour key). For a cleaner
  assembled-model shot, capture manually after rotating/zooming the model.
- These are **real in-app screenshots** (required by Play policy — no mock-ups).

## Still required for the Play listing (not generated here)
- **App icon 512×512** — resize `assets/icon.png` (already 1024×1024).
- **Feature graphic 1024×500** — can be built from `heroes/echo.png` + app name overlay.
- **Privacy policy URL** — mandatory (app collects Google accounts / user data).
- Short + full store description — see `listing.md`.
