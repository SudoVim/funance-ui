#!/bin/sh
# Vite inlines VITE_API_URL, and pathToURL concatenates onto it.
case ${VITE_API_URL-} in
  */) ;;
  *)
    echo "VITE_API_URL must be set and end with /" >&2
    exit 1
    ;;
esac
