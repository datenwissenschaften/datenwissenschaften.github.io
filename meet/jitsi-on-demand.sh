#!/usr/bin/env bash
# Runs Jitsi only around meetings. It tells the booking service whether Jitsi runs and how many people Jicofo counts
# in its rooms; the service answers start, stop or keep from the calendar (book/room.py). It stops Jitsi only when no
# meeting is due within 10 minutes and no one is in a room. A failed check changes nothing.
set -euo pipefail

readonly PROJECT=/opt/jitsi
readonly ROOM_API=https://book.datenwissenschaften.com/api/room
# One line, "Authorization: Bearer <token>", readable by root only; the token is also BOOK_HOST_TOKEN of the app.
readonly AUTHORIZATION=/etc/jitsi-on-demand/authorization
readonly JICOFO_STATS=http://127.0.0.1:18888/stats

compose() {
    docker compose --project-directory "${PROJECT}" "$@"
}

exec 9>/run/jitsi-on-demand.lock
flock --nonblock 9 || exit 0

running=false
participants=null
if [[ -n "$(compose ps --status running --quiet)" ]]; then
    running=true
    # Unknown (null) while Jicofo starts or fails to answer; the service never stops Jitsi on an unknown count.
    if stats="$(curl --fail --silent --show-error --max-time 5 "${JICOFO_STATS}")"; then
        participants="$(jq '.participants | if type == "number" then . else null end' <<<"${stats}")"
    fi
fi

state="$(jq --compact-output --null-input --argjson running "${running}" --argjson participants "${participants}" \
    '{running: $running, participants: $participants}')"
answer="$(curl --fail --silent --show-error --max-time 30 --header "@${AUTHORIZATION}" \
    --header 'Content-Type: application/json' --data "${state}" "${ROOM_API}")"
action="$(jq --raw-output '.action' <<<"${answer}")"

case "${action}" in
    start)
        echo "Starting Jitsi: a meeting is due"
        compose up --detach --quiet-pull
        ;;
    stop)
        echo "Stopping Jitsi: no meeting is due and no one is in a room"
        compose down
        ;;
    keep) ;;
    *)
        echo "Unexpected answer from the booking service: ${answer}" >&2
        exit 1
        ;;
esac
