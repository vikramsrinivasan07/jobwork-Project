#!/usr/bin/env bash
# Hits every endpoint the frontend uses and checks status codes. Usage: ./scripts/smoke-test.sh [base_url]
BASE="${1:-http://localhost:8080}"
ORIGIN="http://localhost:5173"
fail=0
check() { # name expected actual
  if [ "$2" = "$3" ]; then echo "PASS  $1 ($3)"; else echo "FAIL  $1 (expected $2, got $3)"; fail=1; fi
}
code() { curl -s -o /tmp/smoke.out -w '%{http_code}' "$@"; }
DC="SMOKE-$(date +%s)"
TODAY=$(date +%F)
DUE=$(date -d '+7 days' +%F 2>/dev/null || date -v+7d +%F)

check "GET summary"       200 "$(code "$BASE/api/orders/summary")"
check "GET orders"        200 "$(code "$BASE/api/orders")"
check "CORS preflight"    200 "$(code -X OPTIONS "$BASE/api/orders" -H "Origin: $ORIGIN" -H 'Access-Control-Request-Method: POST')"
check "POST order"        201 "$(code -X POST "$BASE/api/orders" -H 'Content-Type: application/json' \
  -d "{\"subcontractor\":\"Smoke Co\",\"item\":\"Pin\",\"process\":\"Turning\",\"quantity\":100,\"ratePerPiece\":5,\"expectedReturnDate\":\"$DUE\"}")"
ID=$(sed -n 's/.*"order":{"id":\([0-9]*\).*/\1/p' /tmp/smoke.out)
[ -n "$ID" ] || { echo "Could not read new order id"; exit 1; }
check "GET order"         200 "$(code "$BASE/api/orders/$ID")"
check "POST dispatch"     201 "$(code -X POST "$BASE/api/orders/$ID/dispatches" -H 'Content-Type: application/json' \
  -d "{\"dcNumber\":\"$DC\",\"dispatchDate\":\"$TODAY\",\"quantity\":100}")"
check "over-dispatch"     422 "$(code -X POST "$BASE/api/orders/$ID/dispatches" -H 'Content-Type: application/json' \
  -d "{\"dcNumber\":\"$DC-2\",\"dispatchDate\":\"$TODAY\",\"quantity\":1}")"
check "duplicate DC"      409 "$(code -X POST "$BASE/api/orders/$ID/dispatches" -H 'Content-Type: application/json' \
  -d "{\"dcNumber\":\"$DC\",\"dispatchDate\":\"$TODAY\",\"quantity\":1}")"
check "POST return"       201 "$(code -X POST "$BASE/api/orders/$ID/returns" -H 'Content-Type: application/json' \
  -d "{\"returnDate\":\"$TODAY\",\"accepted\":60,\"rejected\":5,\"rework\":3,\"scrap\":2}")"
check "over-return"       422 "$(code -X POST "$BASE/api/orders/$ID/returns" -H 'Content-Type: application/json' \
  -d "{\"returnDate\":\"$TODAY\",\"accepted\":31,\"rejected\":0,\"rework\":0,\"scrap\":0}")"
check "bad input"         400 "$(code -X POST "$BASE/api/orders/$ID/returns" -H 'Content-Type: application/json' \
  -d "{\"returnDate\":\"$TODAY\",\"accepted\":-1,\"rejected\":0,\"rework\":0,\"scrap\":0}")"
RID=$(code "$BASE/api/orders/$ID" >/dev/null; python3 -c "import json;t=json.load(open('/tmp/smoke.out'))['timeline'];print([e['id'] for e in t if e['type']=='RETURN'][0])")
check "POST reversal"     201 "$(code -X POST "$BASE/api/orders/$ID/reversals" -H 'Content-Type: application/json' \
  -d "{\"entryType\":\"RETURN\",\"entryId\":$RID,\"reason\":\"smoke test\"}")"
check "unknown order"     404 "$(code "$BASE/api/orders/999999")"
[ $fail = 0 ] && echo "ALL CHECKS PASSED" || { echo "SOME CHECKS FAILED"; exit 1; }
