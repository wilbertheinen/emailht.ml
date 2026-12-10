# Werken aan emailht.ml

## Werkafspraken

- Beperk wijzigingen tot de gevraagde taak. Begin met `git status --short --branch` en behoud wijzigingen van de eigenaar.
- Push of publiceer alleen met expliciete toestemming van de eigenaar. Vraag die toestemming ook voor wijzigingen aan GitHub Pages-instellingen, het domein of DNS.
- Behoud bestaande URL's, taalkeuzes en metadata bij wijzigingen aan content of thema. Controleer bij een bedoelde URL-wijziging ook navigatie, taglinks, RSS, sitemap en externe verwijzingen.
- Werk in bronbestanden. Laat gegenereerde uitvoer, caches, vendored libraries en wijzigingen aan de Git-submodule buiten de diff, tenzij de taak daar specifiek over gaat. Bewaar bestaande licentievermeldingen.

## Samenwerking met de eigenaar

- Communiceer standaard in het Nederlands.
- De eigenaar is een ervaren HTML-, CSS- en e-maildeveloper en werkt bij voorkeur via grafische interfaces, met zo min mogelijk gebruik van de terminal.
- Voer noodzakelijke terminalcommando's, builds, tests en Git-controles zelfstandig uit binnen de beschikbare machtigingen. Vraag de eigenaar alleen om een terminalhandeling als je die zelf niet kunt uitvoeren.
- Analyseer eerst het probleem en voer vervolgens de benodigde werkzaamheden uit. Los buildfouten die door je wijzigingen ontstaan zelfstandig op.
- Vraag alleen om verduidelijking wanneer een functionele keuze, ontbrekende informatie of een risicovolle wijziging dit noodzakelijk maakt.
- Gebruik bestaande componenten en conventies voordat je nieuwe introduceert. Voorkom onnodige complexiteit en afhankelijkheden.

## Git-workflow

- Werk bij functionele en technische wijzigingen op een afzonderlijke feature- of fixbranch.
- Controleer vooraf de bestaande Git-status en behoud wijzigingen van de eigenaar.
- Voer relevante tests uit voordat je wijzigingen ter beoordeling aanbiedt.
- Schrijf duidelijke, Engelstalige commitberichten.
- Vraag toestemming voordat je pusht, een pull request publiceert of merget.
- Voer destructieve Git-operaties alleen uit met expliciete toestemming.

## Oplevering

Rapporteer na iedere taak de volgende punten.

1. Wat is gewijzigd.
2. Welke bestanden zijn aangepast.
3. Welke tests zijn uitgevoerd en wat de resultaten zijn.
4. Eventuele risico's, beperkingen of openstaande aandachtspunten.
5. Hoe de eigenaar het resultaat visueel kan controleren.

Start waar mogelijk een lokale preview en geef de URL.

## Ontwikkelen met VS Code Tasks

Open de repositorymap in VS Code en kies **Terminal → Run Task…**. Selecteer een van de volgende taken.

| Taak | Gedrag |
| --- | --- |
| `Jekyll: Start local preview` | Bouwt de site, houdt bronwijzigingen in de gaten en opent de standaardbrowser zodra de homepage reageert. De lokale URL staat ook in het taakvenster. |
| `Jekyll: Stop local preview` | Stopt de beheerde preview van deze werkmap, ook als er andere Jekyll-servers draaien. |
| `Jekyll: Production build` | Bouwt met `JEKYLL_ENV=production` en toont het pad naar de uitvoer. Dit is ook de standaardtaak onder **Terminal → Run Build Task…**. |
| `Jekyll: Clean build` | Verwijdert de eerdere productie-uitvoer van deze taken en voert daarna een productiebuild uit. |
| `Jekyll: Check dependencies` | Controleert de geïnstalleerde gems met `bundle check`. |
| `Git: Check repository status` | Toont de actieve branch en lokale wijzigingen. |

De taken gebruiken de bestaande Ruby en Bundler via de interactieve zsh-configuratie op macOS en draaien vanuit de repositoryroot. `.vscode/jekyll_tasks.rb` gebruikt standaardbibliotheken van Ruby. De preview bindt alleen aan `127.0.0.1` en laat het besturingssysteem een vrije poort kiezen. Herlaad in de browser na een bronwijziging. De preview en productiebuild hebben aparte uitvoermappen onder `/tmp` en gebruiken geen Jekyll-diskcache. Laat `_site/`, de historische uitvoer in `_pages/_site/` en andere servers buiten het bereik van deze taken. Vraag toestemming voor de installatie van ontbrekende afhankelijkheden.

## Architectuur en thema

emailht.ml is een statische Nederlandstalige site over e-mailontwikkeling, gebouwd met Jekyll, Liquid, Markdown en Sass. Atega 2.2.0 van Artem Sheludko staat als broncode in de repository. De upgrade en integratie zijn terug te vinden in commit `837279a`. Er is geen `theme` of `remote_theme` ingesteld en geen aparte Node-build.

| Pad | Rol |
| --- | --- |
| `_config.yml` | Bouwinstellingen, Kramdown, plugins, URL's, paginering, Sass en front-matterdefaults. |
| `_data/settings.yml` | Site-identiteit, lichte en donkere logo's, menu, auteur, hero, handige links, footergalerij, sociale links en optionele integraties. |
| `index.html`, `404.html` | Home met hero, optionele uitgelichte berichten, zes berichten per pagina en tags. De 404-pagina gebruikt de gewone paginalayout en toont recente berichten. |
| `_posts/`, `_pages/` | Gedateerde artikelen en vaste pagina's, waaronder Over mij, Contact, juridische pagina's, tags en Accessible Email Resources. |
| `_layouts/`, `_includes/` | `default` verzorgt de HTML-schil, head, navigatie, zoekinterface, footer en scripts. `about`, `page` en `post` bouwen daarop voort. De berichtlayout verzorgt ook auteur, tags, deelknoppen, berichtnavigatie en gerelateerde berichten. |
| `css/main.scss`, `css/_0-settings/` t/m `css/_4-layouts/` | Jekyll voegt de Sass-deelbestanden via Liquid `include_relative` samen tot gecomprimeerde `/css/main.css`. De mappen bevatten instellingen, hulpmiddelen, basisstijlen, componenten en layouts. |
| `js/scripts.js`, `js/common.js` | Bibliotheken in vaste laadvolgorde, gevolgd door eigen initialisatie voor menu, zoeken, themakeuze, video's, lazy loading, beeldzoom, kopiëren van code en terug naar boven. |
| `search.json`, `feed.xml` | Door Liquid gegenereerde zoekindex en RSS-feed. De sitemapplugin genereert `sitemap.xml` en `robots.txt`. |
| `images/`, faviconbestanden, `manifest.json`, `site.manifest` | Afbeeldingen en site-iconen. `head.html` verwijst naar `manifest.json` en beheert ook canonical, RSS en sociale metadata. |

## Content en lokaal maatwerk

- Gebruik de projectskill [content-editor](.agents/skills/content-editor/SKILL.md) voor onderwerpvoorstellen, brononderzoek, factchecks en artikelredactie. Lever nieuwe artikelen standaard aan onder `_drafts/`. Verplaats een concept alleen na expliciete toestemming naar `_posts/`.
- Volg voor artikelen `_posts/JJJJ-MM-DD-slug.md` met `layout: post` en passende `title`, `description`, `date`, `image` en `tags`. Gebruik `featured: true` wanneer een artikel op de home uitgelicht moet worden. Berichten gebruiken `/:title/`. Bestaande vaste pagina's gebruiken expliciete permalinks. Gepagineerde overzichten gebruiken `/page/:num`.
- De inhoudsopgave gebruikt `_includes/table-of-contents.html` en de lokale Liquid-implementatie `_includes/toc.html`. Ze verwerken de gerenderde koppen vanaf H2 en tonen het blok zodra er items zijn. Berichten krijgen standaard `toc: true` en kunnen met `toc: false` afwijken. De resourcepagina zet `toc: true` expliciet. De titel volgt `page.language` voor Engels en gebruikt anders Nederlands. Gebruik een logische koppenhiërarchie en behoud ankers waarnaar wordt gelinkt.
- `_pages/accessibility.md` voegt het README van `_includes/accessible-email-documentation` in. Initialiseer de submodule voor een nieuwe checkout. De hoofdrepo legt een specifieke commit vast. `.gitmodules` geeft `master` als upstreambranch op. Werk het vastgelegde commit alleen bij als de taak om een update van de resourcepagina vraagt.
- De huisstijl gebruikt aparte logo's voor licht en donker, ook in de footergalerij waar beschikbaar. Controleer bij thematische wijzigingen de samenhang tussen `head.html`, `header.html`, `color-scheme.scss`, de galerij en `common.js`. De instelling `auto` biedt een schakelaar en bewaart de donkere keuze in `localStorage`.
- `/tags/?tag=…` selecteert een taggroep via JavaScript in `_pages/tags.html`. Behoud de samenhang tussen hoofdlettergebruik, URL-encoding en de ID van de groep. Gebruik bij nieuwe interne links waar passend `relative_url` en voor publieke metadata `absolute_url`. Onder meer de zoekindex-URL in `common.js` gaat uit van de domeinroot.
- De contactpagina gebruikt een mailto-link. Formspree komt voor in thema-instellingen en opmerkingen. Mailchimp staat uit en Google Analytics en Disqus hebben geen ID. Laat de activering van externe diensten binnen de gevraagde scope.
- Behoud bij UI-wijzigingen de toetsenbordbediening, zichtbare focus, semantische structuur, contrast en betekenisvolle alternatieve tekst. Controleer aanpassingen op mobiel en desktop, in lichte en donkere weergave.

## Afhankelijkheden en lokale controle

- `Gemfile` gebruikt Bundler, Jekyll, `jekyll-paginate`, `jekyll-sitemap` en WEBrick. De lockfile legt de exacte versies en de macOS- en Linux-platformen vast. De lokale build is geverifieerd met Ruby 3.1.2. Controleer platform en lockfile-diff bij dependencywerk.
- De lokale JS-bundel bevat Lightense Images 1.0.10, Reframe.js 3.0.2, Simple Jekyll Search 1.9.2 en Vanilla Lazyload 17.3. Inter komt van Google Fonts en de Font Awesome 6.7.2-webfonts van cdnjs. De sectie Handige links haalt voorbeeldafbeeldingen bij externe sites op.

Voer vanuit de repositoryroot de volgende opdrachten uit. Gebruik na toestemming `bundle install` als `bundle check` ontbrekende gems meldt. Gebruik `bundle exec jekyll serve` voor een handmatige lokale preview.

```sh
git submodule update --init --recursive
bundle check
build_dir=$(mktemp -d)
JEKYLL_ENV=production bundle exec jekyll build --destination "$build_dir" --disable-disk-cache --strict_front_matter
```

Controleer de relevante HTML en assets in de bouwmap. Loop bij gedeelde wijzigingen de home, een artikel, de resourcepagina, tags, zoeken en 404 na. Controleer bij wijzigingen aan inhoudsopgaven ook de ankers en bij wijzigingen aan URL's of metadata de zoekindex, RSS en sitemap. De repository bevat geen aparte testsuite. Controleer voor overdracht `git diff --check` en `git status --short`. Onder `_pages/_site/` en op enkele andere plekken staan historische buildbestanden en `.DS_Store`-bestanden in Git. Houd opruiming ervan buiten inhoudelijke wijzigingen.

## GitHub Pages

- De remote `origin` is `wilbertheinen/emailht.ml` en de lokale `main` volgt `origin/main`. `CNAME` bevat `www.emailht.ml`. `_config.yml` gebruikt `https://www.emailht.ml` met een lege `baseurl`.
- De openbare GitHub Actions-historie toont een geslaagde, door GitHub beheerde `pages-build-deployment` vanaf `main` naar het aangepaste domein. In de checkout ontbreekt een eigen workflow, een `docs/`-publicatiemap en een `.nojekyll`. Dit wijst op publicatie vanaf de root van `main`. Controleer vóór deploymentwerk de actuele bronmap, instellingen voor HTTPS en laatste run in GitHub onder Settings → Pages en Actions. [Openbare Pages-run](https://github.com/wilbertheinen/emailht.ml/actions/runs/40889269537)
- Die geslaagde Pages-run meldt een incompatibiliteitswaarschuwing tussen de `github-pages`-gem en de `Gemfile`. Een geslaagde lokale Jekyll 4-build bewijst daarom geen buildgelijkheid met Pages. Controleer bij wijzigingen aan gems, plugins, Liquid, Sass of de submodule de Pages-run en de gegenereerde site. [GitHub-handleiding voor publicatiebronnen](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
- Jekyll kan documentatie uit de root meenemen als statisch bestand. Houd `AGENTS.md` en `.agents/` uitgesloten via `exclude` in `_config.yml` en controleer bij wijzigingen aan de bouwconfiguratie of de agentinstructies buiten het deploy-artifact blijven. Houd de instructies vrij van geheimen en privégegevens.

## Security-by-design

- Gebruik release 1.1 — Security & Accessibility (sitecommit `2d700e87809613ff506f035e679c790b08f089ec`, Moby-Dick `8f09d9658710224942d184cbed40e1dec2b14414`) als minimale beveiligingsbaseline. Bepaal bij het ontwerp welke data een vertrouwensgrens overgaan, welke code ze verwerkt en wat een onbevoegde invoer kan beïnvloeden. Kies standaard voor de kleinste uitvoerbare scope en de minste rechten. Gebruik de [security-engineer-skill](.agents/skills/security-engineer/SKILL.md) bij werk aan deze grenzen.
- Behandel componentbron, gebruikersinvoer, gegenereerde HTML en externe metadata als onbetrouwbaar. Gebruik voor tekst `textContent`, voor markup DOM-opbouw uit toegestane elementen, en voor gerenderde voorbeelden de geïsoleerde preview. Houd bronweergave beperkt tot tekst en toegestane syntax-spans. Valideer URL-schema, bestemming en pad voor dynamische links en requests. Controleer XSS en HTML-injectie bij elke gewijzigde verwerking of uitvoercontext.
- Behoud de lege `sandbox=""` en `referrerpolicy="no-referrer"` op de catalogusframes en de frames van zelfstandige previews. Behoud de CSP in de `head` van de wrapper en van `srcdoc`, vóór resources. Blokkeer scripts, formulieren, topnavigatie, nieuwe vensters en same-origin-toegang. Houd de lijst van toegestane HTTPS-resources per context klein en controleer netwerkverzoeken, redirects, referrer en ongewenste tracking in de browser. Beoordeel uitbreidingen van de lijst expliciet en leg ze vast.
- Lever originele e-mailbron bytegetrouw via `.txt`. Laat historische `.html`-downloadroutes uitsluitend verwijzen naar het tekstbestand. Ook rechtstreeks geopende previewroutes blijven geïsoleerd. Controleer CSS-interactie, fragmentlinks en statische fallbacks nadat je een preview wijzigt.
- Gebruik fictieve gegevens in voorbeelden. Houd persoonlijke gegevens, credentials, API-sleutels en platformgeheimen buiten bron, templates, logging, URL's en publicatie-artifacts. Meld scannerbevindingen met pad en type. Laat bij een gelekt geheim de eigenaar het geheim intrekken of roteren en beoordeel welke bronversies, CI-logs en artifacts het bevatten.
- Houd Bundler-versies, submodulecommits, externe Actions en catalogusbronrevisies vastgelegd. De volledige Moby-Dick-SHA staat in de workflow. Wijzig die via een afzonderlijk beoordeelde diff en controleer herkomst, manifest, verwacht bestandenbereik en de downloadbytes. Een handmatig opgegeven revisie moet exact overeenkomen met de beoordeelde pin. Gebruik actuele RubySec-data voor de lockfilecontrole, leg de database-SHA vast in de buildlog en voer alleen de lokale controlescripts uit. Beoordeel ook vendored JavaScript en CDN-versies bij wijzigingen en releases.
- Gebruik in GitHub Actions expliciete leesrechten voor build en controle, checkouts zonder opgeslagen credentials en volledige commit-SHA's voor externe Actions. Reserveer Pages- en OIDC-schrijfrechten voor de geïsoleerde deployjob. Gebruik workflowinvoer als gevalideerde data via omgevingsvariabelen. Houd interne bouwscripts, agentinstructies, caches, Git-bestanden en ongewenste bestanden buiten het publicatie-artifact.
- Controleer het volledige uiteindelijke artifact na Jekyll én catalogusgeneratie. De scan controleert publicatiepaden en bestandstypen, herkenbare geheimen, HTML- en CSS-resourceverwijzingen en alle catalogusvarianten. De controles zijn aanvullend op diffreview, browsernetwerkcontrole en controle van de GitHub-instellingen. De lokale secretscan is patroongebonden en scant de actuele bronboom. Controleer bij vermoeden van een lek ook Git-historie en publicatiegeschiedenis.

### Lokale en CI-controles

```sh
python3 scripts/check_source_security.py .
python3 scripts/check_source_security.py ../Moby-Dick --catalog
ruby scripts/check_workflow_security.rb .github/workflows
PYTHONDONTWRITEBYTECODE=1 python3 scripts/test_security_gate.py
ruby scripts/check_ruby_advisories.rb Gemfile.lock /pad/naar/ruby-advisory-db
python3 -B scripts/check_publication_security.py /pad/naar/artifact /pad/naar/moby-checkout VOLLEDIGE_SHA
```

Bouw voor de laatste controle vanuit de releasecommit met de vastgelegde bronrevisie, `JEKYLL_ENV=production` en een verse uitvoermap. Draai `scripts/build-email-component-library.rb` daarna tegen diezelfde uitvoermap. Gebruik voor de broncheckout een werkboom zonder wijzigingen aan catalogusbronnen. De broncontrole in Moby-Dick staat lokaal gespiegeld. Houd de twee broncheckers en workflowcheckers bij beleidwijzigingen gelijk.

De workflow **Check and publish email component library** draait de controles op pull requests. Alleen een geslaagde handmatige run vanaf `main` kan vervolgens het gecontroleerde artifact uploaden en deployen. Controleer vóór ingebruikname of **Settings → Pages → Source** op **GitHub Actions** staat. Een alternatieve publicatieroute zoals **Deploy from a branch** valt buiten deze gate. Laat de eigenaar vereiste PR-checks en eventuele bescherming van de `github-pages`-omgeving instellen via GitHub.

## Definition of Done

- Functionele acceptatie, relevante toegankelijkheidscontroles en beveiligingsacceptatie zijn verplicht voor elke release. Leg sitecommit, bronrevisies, auditresultaten en bevindingen vast.
- Voer bij wijzigingen rond previews, downloads, HTML-verwerking, assets of deployment ook beveiligingsregressietests uit. Controleer catalogusframes en directe previewroutes, beide kleurmodi, toegestane CSS-interactie, geblokkeerde ongewenste navigatie en requests, correcte downloadroutes en bytegelijke bronbestanden.
- Vereis een volledig en succesvol gecontroleerd productie-artifact en beoordeel eventuele bevindingen vóór publicatie. Beveiligingsfouten of ontbrekend bewijs voor een kritieke controle blokkeren de release. Vraag expliciete toestemming voordat je pusht, merget of publiceert.
