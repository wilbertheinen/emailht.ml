# emailht.ml

## Email Component Library

The public library is generated from the manifest and original HTML files in
[wilbertheinen/Moby-Dick](https://github.com/wilbertheinen/Moby-Dick). The
website does not keep a second editable copy of component markup.

To build locally, build the Jekyll site first, then write the manifest,
source downloads, and standalone browser previews into its output directory:

```sh
bundle exec jekyll build --destination _site
bundle exec ruby scripts/build-email-component-library.rb \
  --source ../Moby-Dick \
  --destination _site
```

For reproducible publishing, pass a full Moby-Dick commit SHA with
`--source-revision`. The manual GitHub Actions workflow requires that pinned
revision. It does not change the repository's Pages configuration; GitHub Pages
must be configured to deploy from GitHub Actions before the workflow can
publish.

Release 1.1 (Security & Accessibility) uses the full Moby-Dick commit SHA
recorded as the default `moby_revision` in the
[publication workflow](.github/workflows/publish-email-component-library.yml).
Use that same revision for the release checkout and `--source-revision`.
Jekyll excludes `scripts/` from the published site.

Catalog downloads contain the original bytes and are served as `.txt`. The
previous `.html` download URLs offer a link that saves the source as HTML.
Rouge generates the syntax highlighting from the original source.

Browser previews combine the generic `start.html` template with a component.
Each standalone preview embeds its document in an opaque sandbox, including
when opened directly. The catalog also sandboxes the standalone preview and
selects separate light or dark documents. A document-level Content Security
Policy blocks active content and limits images and fonts to the sources used
by the examples. Preview links to external pages are neutralized for visual
testing. Changes to trusted catalog sources still require review before a
pinned revision is published. Browser previews demonstrate layout and theme
styles. Client rendering and accessibility of sent email require separate tests.
