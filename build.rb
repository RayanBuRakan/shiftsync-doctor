#!/usr/bin/env ruby
# Builds a standalone index.html by inlining all src/*.jsx files in order.
# Run: ruby build.rb
root = __dir__
template = File.read(File.join(root, "index.template.html"))
files = Dir[File.join(root, "src", "*.jsx")].sort
abort "No source files found in src/" if files.empty?
source = files.map { |f| "\n/* ===== #{File.basename(f)} ===== */\n" + File.read(f) }.join("\n")
File.write(File.join(root, "app.jsx"), source)
html = template.sub("/*__APP_SOURCE__*/") { source }
File.write(File.join(root, "index.html"), html)
puts "Built index.html from #{files.length} source files (#{html.bytesize} bytes)"

# Keep the single-file build in sync automatically, and make index.html
# self-contained too so opening it anywhere (even alone) always works.
single = File.join(root, "build_single.rb")
if File.exist?(single)
  ok = system(RbConfig.ruby, single)
  single_html = File.join(root, "shiftsync-app.html")
  if ok && File.exist?(single_html)
    require "fileutils"
    FileUtils.cp(single_html, File.join(root, "index.html"))
    puts "index.html is now self-contained (works without the assets folder)"
  end
end
