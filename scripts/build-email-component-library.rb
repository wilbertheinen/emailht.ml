#!/usr/bin/env ruby

require "fileutils"
require "cgi"
require "json"
require "open3"
require "optparse"
require "rouge"
require "yaml"

class EmailComponentLibraryBuilder
  PREVIEW_MARKER = "<!-- EMAIL_COMPONENT_PREVIEW_SLOT -->"
  SOURCE_PATTERN = /\Aobject(?:0[1-9]|1[0-8])[ab]?\.html\z/
  ID_PATTERN = /\A[a-z0-9]+(?:-[a-z0-9]+)*\z/
  PREVIEW_POLICY = [
    "default-src 'none'", "script-src 'none'", "form-action 'none'", "base-uri 'none'",
    "style-src 'unsafe-inline' https://fonts.googleapis.com",
    "font-src https://fonts.gstatic.com",
    "img-src data: https://picsum.photos https://fastly.picsum.photos"
  ].join("; ").freeze
  PREVIEW_LINK_TAG = /<(?:a|area)\b(?:[^>"']|"[^"]*"|'[^']*')*>/i
  PREVIEW_LINK_ATTRIBUTE = /\s+href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i
  PREVIEW_STYLES = <<~HTML.freeze
    <style id="email-component-library-preview-styles">
      html[data-preview-mode="light"] { color-scheme: light; }
      html[data-preview-mode="light"] body,
      html[data-preview-mode="light"] .body,
      html[data-preview-mode="light"] .wrapper {
        background: #f9f9fc !important;
        background-image: none !important;
        color: #17181e !important;
      }
      html[data-preview-mode="light"] .content {
        background: #fff !important;
        background-image: none !important;
      }
      html[data-preview-mode="light"] .content h1:not([class^="x_"]),
      html[data-preview-mode="light"] .content h2:not([class^="x_"]),
      html[data-preview-mode="light"] .content h3:not([class^="x_"]),
      html[data-preview-mode="light"] .content p:not([class^="x_"]),
      html[data-preview-mode="light"] .content a:not([class^="x_"]) {
        color: #17181e !important;
      }
      html[data-preview-mode="light"] .button:not([class^="x_"]),
      html[data-preview-mode="light"] .button:not([class^="x_"]) a {
        background: #2445ff !important;
        color: #fff !important;
      }
      html[data-preview-mode="light"] img { filter: none !important; }
    </style>
  HTML

  class BuildError < StandardError; end

  def initialize(source_root:, destination:, source_revision: nil)
    @source_root = File.expand_path(source_root)
    @destination = File.expand_path(destination)
    @requested_revision = source_revision
  end

  def build!
    ensure_paths_are_separate!
    manifest = load_manifest
    validate_manifest!(manifest)
    revision, dirty = source_revision
    output_root = File.join(@destination, "email-component-library")
    FileUtils.mkdir_p(output_root)

    variants = []
    manifest.fetch("entries").each do |entry|
      entry.fetch("variants").each do |variant|
        source = variant.fetch("source")
        html = File.binread(source_file(source))
        file_id = "#{entry.fetch("id")}--#{variant.fetch("id")}"
        download_path = "downloads/#{file_id}.txt"
        preview_path = "previews/#{file_id}.html"
        dark_preview_path = "previews/dark/#{file_id}.html"
        highlight_path = "highlighted/#{file_id}.html"

        write_output(output_root, download_path, html)
        write_output(output_root, "downloads/#{file_id}.html", legacy_download(file_id))
        preview = compose_preview(manifest, html, source)
        write_output(output_root, preview_path, preview_document(preview, "light", entry, variant))
        write_output(output_root, dark_preview_path, preview_document(preview, "dark", entry, variant))
        write_output(output_root, highlight_path, highlighted_source(html, source))

        variants << variant.merge(
          "download_path" => download_path,
          "preview_path" => preview_path,
          "dark_preview_path" => dark_preview_path,
          "highlight_path" => highlight_path
        )
      end
    end

    catalog = catalog_data(manifest, variants, revision, dirty)
    write_output(output_root, "catalog.json", JSON.pretty_generate(catalog) + "\n")
    write_output(output_root, "LICENSE.txt", File.binread(source_file(manifest.dig("license", "file"))))
    puts "Generated #{variants.length} downloads, previews, and highlighted sources in #{output_root}"
    puts "Moby-Dick revision: #{revision}#{dirty ? ' (catalog sources have local changes)' : ''}"
  end

  private

  def ensure_paths_are_separate!
    if @destination == @source_root || @destination.start_with?("#{@source_root}/")
      raise BuildError, "destination must be outside the Moby-Dick source checkout"
    end
  end

  def load_manifest
    manifest_path = File.join(@source_root, "catalog/components.yml")
    YAML.safe_load_file(manifest_path, permitted_classes: [], aliases: false)
  rescue Errno::ENOENT => error
    raise BuildError, "catalog manifest not found: #{error.message}"
  rescue Psych::Exception => error
    raise BuildError, "invalid catalog YAML: #{error.message}"
  end

  def validate_manifest!(manifest)
    raise BuildError, "manifest must be a mapping" unless manifest.is_a?(Hash)
    raise BuildError, "unsupported schema_version" unless manifest["schema_version"] == 1
    unless manifest["source_repository"] == "https://github.com/wilbertheinen/Moby-Dick"
      raise BuildError, "source_repository must be the canonical Moby-Dick repository"
    end

    entries = manifest["entries"]
    raise BuildError, "manifest entries must be a non-empty array" unless entries.is_a?(Array) && !entries.empty?

    ids = entries.map { |entry| entry.fetch("id") }
    raise BuildError, "entry IDs must be unique" unless ids.uniq.length == ids.length
    raise BuildError, "entry IDs must be lowercase slugs" unless ids.all? { |id| ID_PATTERN.match?(id) }

    templates = entries.select { |entry| entry["type"] == "template" }
    unless templates.length == 1 && templates.first["id"] == manifest["default_preview_template"]
      raise BuildError, "default_preview_template must point to the sole template entry"
    end

    sources = []
    entries.each do |entry|
      unless %w[template component].include?(entry["type"])
        raise BuildError, "invalid entry type for #{entry['id']}"
      end
      %w[name description category].each do |field|
        raise BuildError, "#{field} is required for #{entry['id']}" unless entry[field].is_a?(String)
      end
      raise BuildError, "tags must be an array for #{entry['id']}" unless entry["tags"].is_a?(Array)
      variants = entry["variants"]
      raise BuildError, "variants must be a non-empty array for #{entry['id']}" unless variants.is_a?(Array) && !variants.empty?
      unless variants.all? { |variant| variant.is_a?(Hash) && variant["id"].is_a?(String) && variant["name"].is_a?(String) && variant["source"].is_a?(String) }
        raise BuildError, "variants require string IDs, names, and sources for #{entry['id']}"
      end

      variant_ids = variants.map { |variant| variant.fetch("id") }
      raise BuildError, "variant IDs must be unique for #{entry['id']}" unless variant_ids.uniq.length == variant_ids.length
      raise BuildError, "variant IDs must be lowercase slugs for #{entry['id']}" unless variant_ids.all? { |id| ID_PATTERN.match?(id) }
      fallbacks = entry.fetch("fallbacks", [])
      unless fallbacks.is_a?(Array) && fallbacks.all? { |item| item.is_a?(Hash) && item["scenario"].is_a?(String) && item["behavior"].is_a?(String) }
        raise BuildError, "fallbacks must contain a scenario and behavior for #{entry['id']}"
      end
      notes = entry.fetch("notes", [])
      raise BuildError, "notes must be an array of strings for #{entry['id']}" unless notes.is_a?(Array) && notes.all? { |note| note.is_a?(String) }

      variants.each do |variant|
        source = variant.fetch("source")
        expected_source = entry["type"] == "template" ? source == "start.html" : SOURCE_PATTERN.match?(source)
        raise BuildError, "source path is outside the public catalog scope: #{source}" unless expected_source
        sources << source
        source_file(source)
      end
    end

    raise BuildError, "source paths must be unique across variants" unless sources.uniq.length == sources.length
    raise BuildError, "start.html must be included exactly once" unless sources.count("start.html") == 1
    raise BuildError, "manifest must include all 18 component families" unless entries.count { |entry| entry["type"] == "component" } == 18

    actual_objects = Dir.children(@source_root).grep(/\Aobject.*\.html\z/).sort
    invalid_objects = actual_objects.reject { |source| SOURCE_PATTERN.match?(source) }
    raise BuildError, "unexpected object HTML source files: #{invalid_objects.join(', ')}" unless invalid_objects.empty?

    expected_sources = (actual_objects + ["start.html"]).sort
    raise BuildError, "manifest source list does not match allowed source files" unless sources.sort == expected_sources

    license_path = manifest.dig("license", "file")
    raise BuildError, "license file must be catalog/LICENSE" unless license_path == "catalog/LICENSE"
    unless manifest.dig("license", "name").is_a?(String) && manifest.dig("license", "scope").is_a?(String)
      raise BuildError, "license name and scope are required"
    end
    source_file(license_path)

    marker_count = File.read(source_file("start.html")).scan(PREVIEW_MARKER).length
    raise BuildError, "start.html must contain exactly one preview marker" unless marker_count == 1
  rescue KeyError => error
    raise BuildError, "required manifest field is missing: #{error.message}"
  end

  def source_file(relative_path)
    unless relative_path == "start.html" || relative_path == "catalog/LICENSE" || SOURCE_PATTERN.match?(relative_path)
      raise BuildError, "source path is outside the public catalog scope: #{relative_path}"
    end

    path = File.expand_path(relative_path, @source_root)
    unless path.start_with?("#{@source_root}/") && File.file?(path) && !File.symlink?(path)
      raise BuildError, "source file does not exist: #{relative_path}"
    end
    path
  end

  def source_revision
    revision, status = Open3.capture2("git", "-C", @source_root, "rev-parse", "HEAD")
    raise BuildError, "cannot determine Moby-Dick source revision" unless status.success?
    revision = revision.strip

    if @requested_revision
      unless /\A[0-9a-f]{40}\z/i.match?(@requested_revision)
        raise BuildError, "--source-revision must be a full 40-character commit SHA"
      end
      unless @requested_revision.downcase == revision
        raise BuildError, "--source-revision does not match the checked-out Moby-Dick commit"
      end
    end

    tracked_sources = ["catalog/components.yml", "catalog/LICENSE", "start.html"] +
      Dir.children(@source_root).grep(SOURCE_PATTERN)
    changes, status = Open3.capture2(
      "git", "-C", @source_root, "status", "--porcelain", "--untracked-files=all", "--", *tracked_sources
    )
    raise BuildError, "cannot inspect Moby-Dick source changes" unless status.success?
    if @requested_revision && !changes.empty?
      raise BuildError, "pinned Moby-Dick catalog sources have uncommitted changes"
    end

    [revision, !changes.empty?]
  rescue Errno::ENOENT
    raise BuildError, "git is required to determine the Moby-Dick source revision"
  end

  def compose_preview(manifest, fragment, source)
    template = File.read(source_file(manifest.fetch("entries").find { |entry| entry["id"] == manifest["default_preview_template"] }.fetch("variants").first.fetch("source")))
    content = source == "start.html" ? "" : fragment
    preview = template.sub(PREVIEW_MARKER) { content }
    head_end = preview.rindex("</head>")
    raise BuildError, "preview shell has no closing head tag" unless head_end

    preview.insert(head_end, PREVIEW_STYLES).gsub(PREVIEW_LINK_TAG) do |tag|
      # Keep the look and focus behavior of CTA links in the browser demo.
      tag.sub(PREVIEW_LINK_ATTRIBUTE) do |attribute|
        destination = Regexp.last_match.captures.compact.first
        destination.start_with?("#") ? attribute : ' href="#"'
      end
    end
  end

  def preview_document(preview, mode, entry, variant)
    title = CGI.escapeHTML("#{entry.fetch('name')}, #{variant.fetch('name')}")
    document = preview.sub(/<html\b/i) do |tag|
      outlook_mode = mode == "dark" ? " data-ogsb" : ""
      %(#{tag} data-preview-mode="#{mode}"#{outlook_mode})
    end
    document = document.sub(/<head\b[^>]*>/i) do |tag|
      %(#{tag}<meta http-equiv="Content-Security-Policy" content="#{PREVIEW_POLICY}"><meta name="referrer" content="no-referrer">)
    end
    <<~HTML
      <!doctype html>
      <html lang="nl" style="color-scheme: #{mode}">
      <head>
      <meta charset="utf-8">
      <meta http-equiv="Content-Security-Policy" content="#{PREVIEW_POLICY}; frame-src 'self'">
      <meta name="referrer" content="no-referrer">
      <meta name="robots" content="noindex">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <title>Browserpreview: #{title}</title>
      <style>html, body { height: 100%; margin: 0; } iframe { display: block; width: 100%; height: 100%; border: 0; }</style>
      </head>
      <body><iframe title="#{title}" sandbox="" referrerpolicy="no-referrer" srcdoc="#{CGI.escapeHTML(document)}"></iframe></body>
      </html>
    HTML
  end

  def legacy_download(file_id)
    name = CGI.escapeHTML(file_id)
    <<~HTML
      <!doctype html>
      <html lang="nl"><meta charset="utf-8"><meta name="robots" content="noindex">
      <title>Broncode downloaden</title>
      <p><a href="#{name}.txt" download="#{name}.html">Download originele HTML</a></p></html>
    HTML
  end

  def highlighted_source(source, relative_path)
    html = source.dup.force_encoding(Encoding::UTF_8)
    raise BuildError, "source HTML is not valid UTF-8: #{relative_path}" unless html.valid_encoding?

    Rouge::Formatters::HTML.new.format(Rouge::Lexers::HTML.new.lex(html))
  end

  def catalog_data(manifest, variants, revision, dirty)
    variants_by_source = variants.to_h { |variant| [variant.fetch("source"), variant] }
    entries = manifest.fetch("entries").map do |entry|
      entry.merge(
        "client_compatibility" => entry["client_compatibility"] || manifest.dig("review_defaults", "client_compatibility"),
        "accessibility" => entry["accessibility"] || manifest.dig("review_defaults", "accessibility"),
        "variants" => entry.fetch("variants").map do |variant|
          generated = variants_by_source.fetch(variant.fetch("source"))
          variant.merge(
            "download_path" => generated.fetch("download_path"),
            "preview_path" => generated.fetch("preview_path"),
            "dark_preview_path" => generated.fetch("dark_preview_path"),
            "highlight_path" => generated.fetch("highlight_path")
          )
        end
      )
    end

    {
      "schema_version" => manifest.fetch("schema_version"),
      "source_repository" => manifest.fetch("source_repository"),
      "source_revision" => revision,
      "source_dirty" => dirty,
      "default_preview_template" => manifest.fetch("default_preview_template"),
      "license" => manifest.fetch("license").merge("download_path" => "LICENSE.txt"),
      "review_defaults" => manifest.fetch("review_defaults"),
      "entries" => entries
    }
  end

  def write_output(root, relative_path, content)
    path = File.expand_path(relative_path, root)
    unless path.start_with?("#{root}/")
      raise BuildError, "generated path escapes output directory: #{relative_path}"
    end
    FileUtils.mkdir_p(File.dirname(path))
    File.binwrite(path, content)
  end
end

options = {}
parser = OptionParser.new do |opts|
  opts.banner = "Usage: bundle exec ruby scripts/build-email-component-library.rb --source PATH --destination PATH [options]"
  opts.on("--source PATH", "Moby-Dick checkout containing catalog/components.yml") { |value| options[:source] = value }
  opts.on("--destination PATH", "Existing Jekyll output directory") { |value| options[:destination] = value }
  opts.on("--source-revision SHA", "Full 40-character Moby-Dick commit SHA for reproducible builds") { |value| options[:source_revision] = value }
end

begin
  parser.parse!
  missing = %i[source destination].reject { |key| options[key] }
  abort(parser.to_s) unless missing.empty?

  EmailComponentLibraryBuilder.new(
    source_root: options.fetch(:source),
    destination: options.fetch(:destination),
    source_revision: options[:source_revision]
  ).build!
rescue EmailComponentLibraryBuilder::BuildError, OptionParser::ParseError => error
  abort("Build failed: #{error.message}")
end
