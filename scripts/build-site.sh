#!/bin/sh
# Puts the landing page in one folder, ready to publish (site/README.md):
#   sh scripts/build-site.sh <out-dir>
# The page shows the plugin's own screenshot from ../plugin/screenshots/; here
# it is copied beside the page. Stops if the page no longer names it that way,
# or if anything else on the page still points outside the folder.
set -eu
cd "$(dirname "$0")/.."
out=${1:?usage: sh scripts/build-site.sh <out-dir>}
shot=../plugin/screenshots/list.png

mkdir -p "$out/assets"
cp site/assets/*.png plugin/screenshots/list.png "$out/assets/"
grep -q "src=\"$shot\"" site/index.html || { echo "✘ site/index.html no longer shows $shot: update scripts/build-site.sh"; exit 1; }
sed "s|src=\"$shot\"|src=\"assets/list.png\"|" site/index.html > "$out/index.html"
if grep -nE '(src|href)="\.\./' "$out/index.html"; then echo "✘ the page points outside its folder (above)"; exit 1; fi
echo "✔ site built in $out"
