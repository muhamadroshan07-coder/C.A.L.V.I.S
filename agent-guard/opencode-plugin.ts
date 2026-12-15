import type { Plugin } from "@opencode/plugin";
import { jevApproves } from "./jev-guard.ts";

type Event = Parameters<Parameters<Plugin.Context["permission"]["hook"]>[1]>[0];

export default {
  id: "calvis-jev-permissions",
  setup: async (ctx) => {
    await ctx.permission.hook("evaluate", async (event: Event) => {
      if (event.effect !== "ask" || event.action !== "shell") return;
      const commands = event.resources;
      if (commands.length !== 1) return;
      const messages = await ctx.session.context({ sessionID: event.sessionID });
      const task = messages.filter((message) => message.type === "user").at(-1)?.text.slice(0, 1_000);
      const approved = await jevApproves(commands[0], ctx.location.directory, task);
      if (approved) event.effect = "allow";
    });
  },
} satisfies Plugin.Plugin;
