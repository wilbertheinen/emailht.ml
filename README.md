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

Catalog downloads are original source files. Browser previews are generated
from the generic `start.html` template, and code-view syntax highlighting is
generated with the site's existing Rouge dependency. Browser previews are not
evidence of rendering in any email client. Client compatibility and
accessibility remain unverified until those reviews are explicitly recorded.
