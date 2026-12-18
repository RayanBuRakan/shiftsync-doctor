#!/usr/bin/env ruby
# Builds a fully self-contained single HTML file (no assets folder, no server).
# Run: ruby build_single.rb  ->  shiftsync-app.html
require "base64"

root = __dir__
html = File.read(File.join(root, "index.html"), encoding: "UTF-8")

# 1) Inline the stylesheet and embed fonts as base64 so nothing is fetched.
css = File.read(File.join(root, "styles.css"), encoding: "UTF-8")
css.scan(/url\("\.\/assets\/([^"]+\.woff2)"\)/).flatten.uniq.each do |font|
  path = File.join(root, "assets", font)
  next unless File.exist?(path)
  encoded = Base64.strict_encode64(File.binread(path))
  css = css.gsub(%(url("./assets/#{font}")), %(url("data:font/woff2;base64,#{encoded}")))
end
html = html.sub(%(<link rel="stylesheet" href="./styles.css" />)) { "<style>\n#{css}\n</style>" }

# 2) Inline every local script.
inlined = 0
html = html.gsub(%r{<script src="\./assets/([^"]+\.js)"([^>]*)></script>}) do
  name = Regexp.last_match(1)
  path = File.join(root, "assets", name)
  abort "Missing asset: #{name}" unless File.exist?(path)
  inlined += 1
  source = File.read(path, encoding: "UTF-8")
  "<script#{Regexp.last_match(2)}>\n#{source}\n</script>"
end

banner = "<!-- نسخة مستقلة تعمل دون إنترنت — افتح هذا الملف مباشرة في المتصفح -->\n"
html = html.sub("<!DOCTYPE html>", "<!DOCTYPE html>\n#{banner}")
out = File.join(root, "shiftsync-app.html")
File.write(out, html)
puts "Built #{File.basename(out)} with #{inlined} inlined scripts (#{html.bytesize} bytes)"
