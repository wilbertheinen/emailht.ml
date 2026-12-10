# Redactionele richtlijnen

## Technische onderbouwing

- Maak clientclaims precies. Noem productvariant, platform, versie of accounttype waar die het resultaat beïnvloeden. Onderscheid aangekondigde ondersteuning, uitrol, waarneming en afgeleide gevolgen. Koppel beleidsdata voor deliverability of automation aan de provider en de doelgroep waarop ze van toepassing zijn.
- Gebruik voor een voorbeeld een klein, kopieerbaar codeblok met taalmarkering. Leg uit waar de code hoort, welke clientvarianten en instellingen relevant zijn en wat lezers zonder ondersteuning krijgen. Controleer bij impact op toegankelijkheid onder meer leesvolgorde, alternatieve tekst en contrast, afhankelijk van het voorbeeld. Een succesvolle Jekyll-build verifieert de weergave van het artikel. E-mailgedrag vergt een test in de betreffende client of herleidbare externe testdata.
- Citeer bij beslissende of veranderlijke claims de specifieke documentatie, test of uitspraak. Voeg bij langere stukken zo nodig een sectie `## Bronnen` toe. Geef links betekenisvolle tekst en benoem onzekerheden bij de claim waarop ze betrekking hebben.

## Concept in Jekyll

- Gebruik `_drafts/korte-slug.md`, zonder datum in de bestandsnaam. Laat de publicatiedatum weg zolang die niet is afgesproken. Leg bij geautoriseerde omzetting naar een post de afgesproken datum vast volgens `AGENTS.md` en behoud de slug waar mogelijk.
- Gebruik geldige YAML-frontmatter met `layout: post`, `title`, `description` en `tags` als lijst. Schrijf een unieke beschrijving die de kern dekt. Quote tekst met YAML-gevoelige tekens. Zoek bestaande tags op en hergebruik de schrijfwijze. Voeg een `image` toe als er een passend goedgekeurd bestand onder `/images/` bestaat. Benoem een ontbrekend beeld bij de oplevering en laat een verzonnen pad weg. Gebruik `featured: true` alleen als uitlichten is gevraagd.
- De layout levert de H1 vanuit de titel. Begin de inhoudelijke secties met H2 en gebruik H3 voor subsecties. Controleer of de automatische inhoudsopgave naar de juiste ankers leidt. Gebruik beschrijvende alternatieve tekst voor betekenisvolle afbeeldingen.
- Controleer interne links tegen de werkelijke permalinks en ankers. Gebruik `post_url` waar passend voor bestaande berichten en `relative_url` waar passend voor vaste pagina's en assets, volgens `AGENTS.md`. Link vanuit openbare content alleen naar gepubliceerde routes.

## Lokale controle en overdracht

- Voor een opdracht die om een artikelbestand vraagt, controleer je de productiebuild zonder draftopties in een tijdelijke uitvoermap. Het concept hoort buiten de geproduceerde routes, zoekindex, RSS en sitemap te blijven.
- Controleer de gerenderde draft met `bundle exec jekyll build --drafts --destination "$build_dir" --disable-disk-cache --strict_front_matter` in een aparte tijdelijke map. Beoordeel titel, beschrijving, taglinks, inhoudsopgave, afbeeldingen en codeblokken. De gewone VS Code-preview gebruikt geen `--drafts`. Gebruik voor een visuele draftcontrole desgewenst een aparte lokale preview met `--drafts` en een vrije poort.
- Lever het conceptpad en relevante bronnen op, met de uitgevoerde controles en openstaande redactionele keuzes. Wacht met publicatie tot de eigenaar die expliciet heeft goedgekeurd.

Voor de verwerking van concepten en `post_url`, zie [Jekyll Posts](https://jekyllrb.com/docs/posts/).
