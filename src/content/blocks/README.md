# Content blocks

Blocks the owner adds at `/admin/manage/content` (worker/admin/manage-content.ts):
text, picture with text, call to action, or cards. Each block is two files,
`vi/<id>.yml` and `en/<id>.yml`, written by one commit. The schema is in
`src/content.config.ts` (`blocks`); pages render them with
`src/components/shared/Block.astro`. Text in a block is edited on the page like any
other text (worker/editing/live.ts).
