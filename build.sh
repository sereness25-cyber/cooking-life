#!/bin/sh
# COOKING LIFE: src/ をつなげて cooking-life.html（1ファイルのゲーム）を作る
cd "$(dirname "$0")"
FILES="data.js data2.js sim.js draw.js bake.js title_assets.js hub_assets.js sprites_data.js spriteuse.js sprites_extra.js cafe_assets.js drink.js data3.js outdoor.js kitchen_assets.js sushi_assets.js mockui.js sushi.js parts.js prod_assets.js ranch.js produi.js ranch2_assets.js ranchui2.js hub2_assets.js hubui.js cafefish_assets.js cafefish.js debug.js factory.js factoryui.js factory2.js factory_assets.js factoryui2.js factory3.js market.js corp.js hr.js bizui.js uikit.js ui.js screens.js loginbonus.js tutorial.js quest.js achieve.js events.js slots.js start.js bowlguide.js stationguide.js kbar.js easycut.js swipeback.js art2.js art3.js market2.js farm2.js cafe2.js rest2.js facil.js pizza.js ranch3.js farm3.js aqua3.js factory4.js cafe3.js rest3.js tools2.js kitchen3.js inv3.js shop3.js contest3.js nav3.js staff3.js facil_assets.js fac5.js ingfit.js dishart.js kmove.js equip2.js stove2.js sweets.js bakery.js sweets2.js conv.js batch.js tidy.js bento.js diary.js plan.js compact.js depth.js hubnav.js fdev.js perf.js selmark.js selcut.js kfind.js hudtidy.js bentohelp.js chefpts.js makanai.js cutart.js cutonlyart.js c1gp.js staff4.js pantoss.js bgm.js soak.js ingpick.js ricetop.js ricecooker.js donburi.js recipecut.js ranking.js complete.js takikomi.js shoplv_data.js shoplv.js rstep.js"
V=$(cat unity/Assets/Resources/CookingLife/version.txt | tr -d ' \n')
{ cat src/shell.html; echo "<script>var CL_VER='$V';</script>"; echo '<script>'; for f in $FILES; do cat "src/$f"; done; echo '</script>'; } > cooking-life.html
{ for f in $FILES; do cat "src/$f"; done; } > /tmp/cooking-life-all.js
node --check /tmp/cooking-life-all.js && echo SYNTAX_OK
# アプリ版（GitHub Pages の docs/）にも同じものを置く
cp cooking-life.html docs/index.html
python3 tools/split-docs.py
echo "$V" > docs/version.txt
