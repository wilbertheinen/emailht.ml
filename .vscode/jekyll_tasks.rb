# frozen_string_literal: true

require "digest"
require "fileutils"
require "net/http"
require "socket"
require "tmpdir"

STDOUT.sync = true
ROOT = File.realpath("..", __dir__)
ROOT_ID = Digest::SHA256.hexdigest(ROOT)[0, 20]
# macOS has a short path limit for Unix sockets. Use /tmp even when TMPDIR is long.
STATE_DIR = "/tmp/emailhtml-vscode-#{Process.uid}-#{ROOT_ID}"
PREVIEW_SOCKET = File.join(STATE_DIR, "preview.sock")
BUILD_DIR = File.join(STATE_DIR, "production")
JEKYLL = %w[bundle exec jekyll].freeze
BUILD_OPTIONS = %w[--disable-disk-cache --strict_front_matter].freeze

def prepare_state_dir
  begin
    Dir.mkdir(STATE_DIR, 0o700)
  rescue Errno::EEXIST
    # Other tasks may already be using this workspace's state directory.
  end
  state = File.lstat(STATE_DIR)
  abort "De tijdelijke werkmap is niet privé: #{STATE_DIR}" unless
    state.directory? && state.uid == Process.uid && (state.mode & 0o077).zero?
end

def build(clean:)
  File.open(File.join(STATE_DIR, "build.lock"), "a") do |lock|
    lock.flock(File::LOCK_EX)
    if clean && (File.exist?(BUILD_DIR) || File.symlink?(BUILD_DIR))
      FileUtils.remove_entry_secure(BUILD_DIR)
    end
    puts "Productie-uitvoer: #{BUILD_DIR}"
    success = system({ "JEKYLL_ENV" => "production" }, *JEKYLL, "build",
                     *BUILD_OPTIONS, "--destination", BUILD_DIR)
    success ? 0 : ($?&.exitstatus || 1)
  end
end

def open_when_ready(url)
  uri = URI(url)
  http = Net::HTTP.new(uri.host, uri.port, nil)
  http.open_timeout = http.read_timeout = 0.5
  30.times do
    begin
      if http.get(uri.request_uri).is_a?(Net::HTTPSuccess)
        opener = RUBY_PLATFORM.include?("darwin") ? "/usr/bin/open" : "xdg-open"
        unless system(opener, url)
          warn "Open de preview in je browser via #{url}"
        end
        puts "Preview beschikbaar: #{url}"
        return
      end
    rescue SystemCallError, IOError, Timeout::Error
      # Jekyll heeft de poort al gekozen en kan nog bezig zijn met opstarten.
    end
    sleep 0.2
  end
  warn "De preview reageert nog niet op #{url}"
end

def relay_output(reader)
  reader.each_line do |line|
    print line
    match = line.match(%r{Server address:\s+(http://127\.0\.0\.1:[0-9]+/\S*)})
    open_when_ready(match[1]) if match
  end
end

def run_preview(server, destination)
  reader, writer = IO.pipe
  pid = Process.spawn({ "JEKYLL_ENV" => "development" }, *JEKYLL, "serve",
                      *BUILD_OPTIONS, "--host", "127.0.0.1", "--port", "0",
                      "--destination", destination, out: writer, err: writer)
  writer.close
  output = Thread.new { relay_output(reader) }
  stopping = false
  %w[INT TERM HUP].each { |signal| Signal.trap(signal) { stopping = true } }

  until stopping
    _, status = Process.waitpid2(pid, Process::WNOHANG)
    if status
      pid = nil
      return status.exitstatus || 1
    end

    next unless IO.select([server], nil, nil, 0.2)

    requester = server.accept
    stopping = true
  end
  0
ensure
  if pid
    # De child wordt pas hier opgehaald. De PID kan dus nog niet zijn hergebruikt.
    begin
      Process.kill("INT", pid)
    rescue Errno::ESRCH
      # Build of server is al afgesloten.
    end
    Process.wait(pid)
  end
  writer&.close unless writer&.closed?
  output&.join
  reader&.close
  requester&.close
end

def start_preview
  File.open(File.join(STATE_DIR, "preview.lock"), "a") do |lock|
    unless lock.flock(File::LOCK_EX | File::LOCK_NB)
      puts "Deze werkmap heeft al een previewtaak."
      return 0
    end

    begin
      File.unlink(PREVIEW_SOCKET) if File.socket?(PREVIEW_SOCKET)
      UNIXServer.open(PREVIEW_SOCKET) do |server|
        Dir.mktmpdir("preview-", STATE_DIR) { |destination| run_preview(server, destination) }
      end
    ensure
      File.unlink(PREVIEW_SOCKET) if File.socket?(PREVIEW_SOCKET)
    end
  end
end

def stop_preview
  UNIXSocket.open(PREVIEW_SOCKET) do |client|
    abort "De preview reageert niet op het stopverzoek." unless IO.select([client], nil, nil, 10)

    client.read(1)
  end
  puts "De preview van deze werkmap is gestopt."
  0
rescue Errno::ENOENT, Errno::ECONNREFUSED
  puts "Er draait geen preview van deze werkmap."
  0
end

Dir.chdir(ROOT)
prepare_state_dir
exit case ARGV.first
     when "preview" then start_preview
     when "stop" then stop_preview
     when "build" then build(clean: false)
     when "clean-build" then build(clean: true)
     else abort "Onbekende Jekyll-taak: #{ARGV.first}"
     end
