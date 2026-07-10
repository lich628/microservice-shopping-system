#!/bin/bash

set -euo pipefail

ITEM_API="${ITEM_API:-http://localhost:8082}"
ITEMS_ENDPOINT="$ITEM_API/api/items"

wait_for_item_service() {
  for _ in {1..30}; do
    if curl -fsS "$ITEMS_ENDPOINT" >/dev/null 2>&1; then
      return 0
    fi
    sleep 1
  done

  echo "ERROR: item-service is not reachable at $ITEMS_ENDPOINT"
  return 1
}

item_exists() {
  local upc=$1
  curl -fsS "$ITEMS_ENDPOINT" | grep -Fq "\"upc\":\"$upc\""
}

seed_item() {
  local upc=$1
  local payload=$2

  if item_exists "$upc"; then
    echo "Skipping existing demo item: $upc"
    return 0
  fi

  echo "Creating demo item: $upc"
  curl -fsS -X POST "$ITEMS_ENDPOINT" \
    -H "Content-Type: application/json" \
    -d "$payload" >/dev/null
}

wait_for_item_service

seed_item "CHUWA-DEMO-KEYBOARD-001" '{"name":"Mechanical Keyboard","unitPrice":89.99,"pictureUrls":["https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=900&q=80"],"upc":"CHUWA-DEMO-KEYBOARD-001","metadata":{"category":"electronics","brand":"KeyForge","tags":"gaming, keyboard, mechanical","color":"black","switches":"blue tactile"},"inventory":25}'
seed_item "CHUWA-DEMO-MOUSE-002" '{"name":"Wireless Gaming Mouse","unitPrice":49.99,"pictureUrls":["https://images.unsplash.com/photo-1527814050087-3793815479db?auto=format&fit=crop&w=900&q=80"],"upc":"CHUWA-DEMO-MOUSE-002","metadata":{"category":"electronics","brand":"SwiftClick","tags":"gaming, mouse, wireless","dpi":"16000","color":"matte black"},"inventory":30}'
seed_item "CHUWA-DEMO-LAPTOP-003" '{"name":"Ultrabook Laptop 14-inch","unitPrice":999.99,"pictureUrls":["https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=900&q=80"],"upc":"CHUWA-DEMO-LAPTOP-003","metadata":{"category":"computers","brand":"NovaBook","tags":"laptop, work, school","memory":"16GB","storage":"512GB SSD"},"inventory":12}'
seed_item "CHUWA-DEMO-HEADPHONES-004" '{"name":"Noise Cancelling Headphones","unitPrice":149.99,"pictureUrls":["https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80"],"upc":"CHUWA-DEMO-HEADPHONES-004","metadata":{"category":"audio","brand":"SoundCore","tags":"headphones, music, travel","battery":"30 hours","feature":"active noise cancelling"},"inventory":18}'
seed_item "CHUWA-DEMO-MONITOR-005" '{"name":"27-inch 4K Monitor","unitPrice":329.99,"pictureUrls":["https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=900&q=80"],"upc":"CHUWA-DEMO-MONITOR-005","metadata":{"category":"computers","brand":"PixelView","tags":"monitor, 4k, office","size":"27 inch","resolution":"3840x2160"},"inventory":10}'
seed_item "CHUWA-DEMO-SMARTWATCH-006" '{"name":"Fitness Smartwatch","unitPrice":129.99,"pictureUrls":["https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80"],"upc":"CHUWA-DEMO-SMARTWATCH-006","metadata":{"category":"wearables","brand":"PulseTrack","tags":"fitness, smartwatch, health","waterResistance":"5 ATM","battery":"7 days"},"inventory":22}'
seed_item "CHUWA-DEMO-SPEAKER-007" '{"name":"Portable Bluetooth Speaker","unitPrice":59.99,"pictureUrls":["https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=900&q=80"],"upc":"CHUWA-DEMO-SPEAKER-007","metadata":{"category":"audio","brand":"BoomGo","tags":"speaker, bluetooth, outdoor","battery":"12 hours","waterResistance":"IPX7"},"inventory":28}'
seed_item "CHUWA-DEMO-COFFEE-008" '{"name":"Pour Over Coffee Set","unitPrice":39.99,"pictureUrls":["https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=80"],"upc":"CHUWA-DEMO-COFFEE-008","metadata":{"category":"home","brand":"MorningLab","tags":"coffee, kitchen, gift","material":"glass and stainless steel","capacity":"600ml"},"inventory":35}'
seed_item "CHUWA-DEMO-BACKPACK-009" '{"name":"Travel Laptop Backpack","unitPrice":74.99,"pictureUrls":["https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80"],"upc":"CHUWA-DEMO-BACKPACK-009","metadata":{"category":"travel","brand":"PackWay","tags":"backpack, laptop, travel","laptopSize":"15 inch","feature":"water resistant"},"inventory":24}'
seed_item "CHUWA-DEMO-LAMP-010" '{"name":"Minimal LED Desk Lamp","unitPrice":34.99,"pictureUrls":["https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=80"],"upc":"CHUWA-DEMO-LAMP-010","metadata":{"category":"home office","brand":"BrightDesk","tags":"lamp, desk, office","brightness":"dimmable","colorTemperature":"warm to cool"},"inventory":32}'
seed_item "CHUWA-DEMO-SHOES-011" '{"name":"Lightweight Running Shoes","unitPrice":119.99,"pictureUrls":["https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80"],"upc":"CHUWA-DEMO-SHOES-011","metadata":{"category":"sports","brand":"RunPeak","tags":"running, shoes, fitness","color":"red","use":"road running"},"inventory":20}'
seed_item "CHUWA-DEMO-BOTTLE-012" '{"name":"Insulated Water Bottle","unitPrice":24.99,"pictureUrls":["https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=900&q=80"],"upc":"CHUWA-DEMO-BOTTLE-012","metadata":{"category":"sports","brand":"HydroTrail","tags":"water bottle, gym, travel","capacity":"24 oz","insulation":"24 hours cold"},"inventory":40}'

echo "Demo catalog seed complete."
