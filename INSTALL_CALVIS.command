#!/usr/bin/env bash
cd "$(dirname "$0")"
echo "C.A.L.V.I.S. dependency installer"
echo "This will create Python environments and download project dependencies."
bash scripts/setup_mac.sh
status=$?
if [[ "$status" -eq 0 ]]; then
  echo
  echo "Setup completed. Next, double-click START_CALVIS.command."
else
  echo
  echo "Setup did not complete. Read the error above and share it for troubleshooting."
fi
read -r -p "Press Return to close this window..."
exit "$status"
