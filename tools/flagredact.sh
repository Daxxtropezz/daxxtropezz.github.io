#!/usr/bin/env bash
# Universal CTF flag display filter. Never modifies input files.
set -euo pipefail
usage() {
  cat <<'HELP'
Usage: flagredact PREFIX [--reveal] [--] [FILE ...]
       flagredact --all [--reveal] [--] [FILE ...]
       COMMAND | flagredact PREFIX

Preserve the flag prefix and braces; mask the body with one █ per character.
Prefix matching is case-sensitive. --all selects every matching prefix.
Prefixes: ASCII letters, digits, underscores; dots and hyphens after the first character.
Read stdin if no files are supplied; use - for stdin among files.
--reveal prints the original input unchanged. Supply the original source again.
Example: flagredact THM walkthrough.md > walkthrough-public.md
Never redirect output to an input file. Use a UTF-8 locale for Unicode flags.
This filter does not modify files, shell history, or existing terminal scrollback.
HELP
}
if [[ ${1:-} == --help || ${1:-} == -h ]]; then usage; exit 0; fi
prefix=${1:-}
if [[ $prefix != --all && ! $prefix =~ ^[a-zA-Z0-9_][a-zA-Z0-9_.-]*$ ]]; then usage >&2; exit 2; fi
shift
reveal=false
if [[ ${1:-} == --reveal ]]; then reveal=true; shift; fi
if [[ ${1:-} == -- ]]; then shift
elif [[ ${1:-} == -* && ${1:-} != - ]]; then usage >&2; exit 2; fi
if [[ $# == 0 && -t 0 ]]; then usage >&2; exit 2; fi
if $reveal; then exec cat -- "$@"; fi
# Match full prefixes before selecting, so THM never matches notTHM.
# Bash counts characters under the active locale (UTF-8 recommended).
pattern=$'([a-zA-Z0-9_][a-zA-Z0-9_.-]*)\\{([^{}\r]+)\\}'
filter_line() {
  local rest=$1 match name body before mask n
  while [[ $rest =~ $pattern ]]; do
    match=${BASH_REMATCH[0]} name=${BASH_REMATCH[1]} body=${BASH_REMATCH[2]}
    before=${rest%%"$match"*}
    printf '%s' "$before"
    if [[ $prefix == --all || $name == "$prefix" ]]; then
      n=${#body}
      printf -v mask '%*s' "$n" ''
      printf '%s{%s}' "$name" "${mask// /█}"
    else
      printf '%s' "$match"
    fi
    rest=${rest#*"$match"}
  done
  printf '%s' "$rest"
}
# Preserve whether the final line has a newline, including CRLF input.
cat -- "$@" | while :; do
  line=''
  if IFS= read -r line; then
    filter_line "$line"
    printf '\n'
  else
    if [[ -n $line ]]; then filter_line "$line"; fi
    break
  fi
done
