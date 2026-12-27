#!/usr/bin/env bash
# Pushes the checked-out commit to a Dokku app on mado, over WireGuard from kamado's runner (mado's public SSH is
# closed). Usage: DOKKU_SSH_PRIVATE_KEY=... scripts/dokku-push.sh <app>
set -euo pipefail

app="${1:?pass the Dokku app name}"
: "${DOKKU_SSH_PRIVATE_KEY:?set DOKKU_SSH_PRIVATE_KEY}"
# mado's ED25519 host key, the same on its public and WireGuard address
# (SHA256:acTOxLxvWWag5h7BXr/dDd04+MbJJAW0yM+d313aY4g, checked on mado 2026-12-27).
readonly HOST=10.100.0.1
readonly HOST_KEY="ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIKmwg2CUDLhiy7kKYihtnWk+6ke5cIZkvCfRTqpqS5qq"

dir="$(mktemp -d "${RUNNER_TEMP:-/tmp}/dokku.XXXXXX")"
trap 'rm -rf "${dir}"' EXIT
(umask 077 && printf '%s\n' "${DOKKU_SSH_PRIVATE_KEY}" >"${dir}/key")
printf '%s %s\n' "${HOST}" "${HOST_KEY}" >"${dir}/known_hosts"
export GIT_SSH_COMMAND="ssh -i ${dir}/key -o IdentitiesOnly=yes -o UserKnownHostsFile=${dir}/known_hosts -o StrictHostKeyChecking=yes -o ConnectTimeout=20"
git push "dokku@${HOST}:${app}" "${GITHUB_SHA:-HEAD}:refs/heads/main"
