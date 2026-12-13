# Third-party notices and licence constraints

This project contains source code from the three user-supplied repositories. The original licence files, history/notice files, source documentation and copyright notices are retained with each source tree.

## OpenJarvis

`engine/OpenJarvis/LICENSE` — Apache License 2.0. The integration patch in `engine/OpenJarvis/src/openjarvis/engine/cloud.py` adds custom OpenAI-compatible endpoint model discovery/routing. The rest of the upstream tree is included as supplied.

## Open WebUI

`interface/OpenWebUI/LICENSE`, `LICENSE_HISTORY`, and `LICENSE_NOTICE` are retained. The source licence permits rebranding only in specified circumstances. This C.A.L.V.I.S. rebrand relies on the licence exception for deployments with **no more than 50 end users in any rolling 30-day period**. For more than 50 users, or deployments outside that exception, do not remove/alter Open WebUI branding without specific prior written permission or an applicable enterprise licence. Upstream notices and attribution have not been removed.

The app shell changes are limited to the configured runtime name, browser title, app-name constant, onboarding identity text, and primary app icon assets. Comments warning about the licence have been retained. The built-in visualization tool default in `backend/open_webui/utils/tools.py` is changed to enabled for C.A.L.V.I.S.; an individual model can explicitly opt out through its `meta.builtinTools.visualizations` setting.

## Mark LVIII

`extensions/Mark-LVIII/LICENSE` — Creative Commons Attribution-NonCommercial 4.0 International (CC BY-NC 4.0). This source is included as a separate, optional extension reference and is **not** auto-loaded. The licence prohibits commercial use and requires attribution for permitted reuse. Keep this extension separate and do not use it in a commercial product without permission from its rights holder.

## Important

This is a software packaging and integration note, not legal advice. Third-party dependencies and files inside each upstream repository may have additional licences. Review the retained licence files and upstream notices before redistribution or commercial use.
