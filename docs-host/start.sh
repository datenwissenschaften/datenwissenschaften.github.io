#!/bin/sh
# Serves each repository's gh-pages branch at /<repository>/ and pulls them again every few minutes.
set -eu

readonly OWNER=https://github.com/datenwissenschaften
readonly REPOSITORIES="experimentation-toolkit agentic-data-analyst repo-steward ops-gate kanso"
readonly PULL_SECONDS=600

pull() {
    folder="/srv/$1"
    if [ ! -d "${folder}/.git" ]; then
        git clone --quiet --depth 1 --branch gh-pages "${OWNER}/$1" "${folder}"
        return
    fi
    git -C "${folder}" fetch --quiet --depth 1 origin gh-pages
    git -C "${folder}" reset --quiet --hard FETCH_HEAD
    git -C "${folder}" clean --quiet --force -d -x
}

for repository in ${REPOSITORIES}; do pull "${repository}"; done
# a later failed pull keeps the last good site and is retried at the next round
(
    while sleep "${PULL_SECONDS}"; do
        for repository in ${REPOSITORIES}; do pull "${repository}" || echo "pulling ${repository} failed" >&2; done
    done
) &
exec caddy run --config /etc/caddy/Caddyfile --adapter caddyfile
