# Focumori – Artwork V2 | original style, integration review

Logo locked: `references/Focumori Forest Spirit Logo.webp` is an exact byte-for-byte copy of the user-supplied file. SHA256 `71fbfccd3dcfa60dca1252816d8aa2fcd4374a68c592d3fbc3556178b6aed65e`. This patch contains no `assets/focumori/branding/` files and must not replace any logo, icon or splash branding automatically.

- `assets/focumori/`: 52 replacement candidates (Mori, walk frames, buildings, scenery, icons, effects). Review before merging.
- `review-candidates/`: 85 additional PNGs, mainly plant stages and terrain. Do not bulk-copy them over working assets; native detail is low or projection needs validation.
- `rejected-candidates/`: 5 rejected crops, retained for audit only. Never use at runtime.
- `asset-manifest.json`: source crop pixel sizes, output canvas, normalized ground anchor, status. Canvas resampling does not create new source detail.
- `preview-*.jpg`: visual inspection on dark and cream backgrounds.
- `references/`: the three actual approved images.
- `CODEX_PHASE_3_5C.md`: integration instructions.

This is not a commercial HD asset pack. Artwork was extracted from existing sheets; native detail varies widely. Some edge residue or softened details may remain. 12 read/water/celebrate animation frames were not regenerated; do not present them as new animations. Use approved static poses if the existing sequences are visibly defective. Retain remaining runtime assets until a genuine replacement passes visual inspection. Never replace the continuous procedural garden surface with individual block tiles.
