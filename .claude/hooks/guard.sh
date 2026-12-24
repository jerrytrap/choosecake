#!/usr/bin/env bash
input=$(cat)
tool=$(jq -r '.tool_name' <<<"$input")

block() {
  echo "차단됨: $1" >&2
  exit 2
}

# .env, .env.local 등은 막고 .env.example은 허용
is_env_file() {
  local base
  base=$(basename "$1")
  [[ "$base" == ".env" || "$base" == .env.* ]] && [[ "$base" != ".env.example" ]]
}

case "$tool" in
  Read|Edit|Write|MultiEdit)
    path=$(jq -r '.tool_input.file_path // empty' <<<"$input")
    is_env_file "$path" && block ".env 파일에는 접근할 수 없습니다. 필요한 값은 사용자에게 물어보세요."
    ;;

  Grep)
    path=$(jq -r '.tool_input.path // empty' <<<"$input")
    [[ -n "$path" ]] && is_env_file "$path" && block ".env 파일은 검색할 수 없습니다."
    ;;

  Bash)
    cmd=$(jq -r '.tool_input.command // empty' <<<"$input")

    # .env 언급 차단 (.env.example과 process.env 같은 코드 문자열은 제외)
    checked=${cmd//.env.example/}
    if grep -Eq '(^|[^[:alnum:]_])\.env' <<<"$checked"; then
      block "명령에서 .env 파일에 접근할 수 없습니다."
    fi

    # 재귀 삭제 차단: rm -r, -rf, -fr, -R, --recursive (sudo, xargs 뒤에 와도 잡음)
    if grep -Eq '(^|[;&|[:space:]])rm[[:space:]]+(-[^[:space:]]*[rR]|--recursive)' <<<"$cmd"; then
      block "재귀 삭제(rm -r/-rf)는 실행할 수 없습니다. 삭제가 필요하면 사용자에게 요청하세요."
    fi

    # find로 지우는 우회도 차단
    if grep -Eq '(^|[;&|[:space:]])find[[:space:]].*-delete' <<<"$cmd"; then
      block "find -delete는 실행할 수 없습니다."
    fi
    ;;
esac

exit 0
