# frozen_string_literal: true

require "bundler"
require "date"
require "yaml"

lockfile, advisory_root = ARGV
abort "Usage: ruby scripts/check_ruby_advisories.rb Gemfile.lock RUBYSEC_CHECKOUT" unless ARGV.length == 2

database = File.join(advisory_root, "gems")
abort "RubySec gem advisory database is missing or empty" if Dir.glob(File.join(database, "*", "*.yml")).empty?

lock = Bundler::LockfileParser.new(File.read(lockfile))
dependencies = lock.specs.map { |spec| [spec.name, spec.version] }
dependencies << ["bundler", lock.bundler_version] if lock.bundler_version

affected = dependencies.uniq.flat_map do |name, version|
  Dir.glob(File.join(database, name, "*.yml")).filter_map do |path|
    advisory = YAML.safe_load_file(path, permitted_classes: [Date, Time])
    raise "RubySec advisory package mismatch: #{File.basename(path)}" unless advisory.fetch("gem") == name

    safe_ranges = Array(advisory["patched_versions"]) + Array(advisory["unaffected_versions"])
    next if safe_ranges.any? { |range| Gem::Requirement.new(*range.split(/\s*,\s*/)).satisfied_by?(version) }

    "#{name} #{version}: #{File.basename(path, ".yml")}"
  end
end

abort "RubySec advisories affecting the locked dependencies:\n#{affected.sort.join("\n")}" unless affected.empty?

puts "No RubySec advisories match #{dependencies.uniq.length} locked gem versions"
