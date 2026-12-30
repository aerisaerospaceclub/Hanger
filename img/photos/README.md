# Real photos (optional)

Every card shows its 3D model. To add a real photo beside it:

1. Put the picture here, for example `sr71.jpg`. About 1600 px wide is plenty.
2. Add it to `manifest.json` under the card's `id` (see `js/data/`), with a credit:

```json
{
  "sr71": { "file": "sr71.jpg", "credit": "Photo: name of the photographer, licence" }
}
```

A **Photo** button then appears on that card.

Only use photos you are allowed to publish: your own, public domain, or a licence that permits it.
