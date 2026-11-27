import { addCommand, aiLog, playersNear } from "@aicore8/lib/server";
import { Locale } from "common";
import { EVENTS } from "common/chat";
import { deliver } from "./router";

/** QB's /ooc and /me reach the players within this many metres. */
const RANGE = 20;
const message = {
  name: "message",
  type: "longString",
  help: Locale("COMMAND_P_MESSAGE"),
} as const;
// playersNear includes the speaker (when their ped is placed); the Set keeps them in without a second copy.
const near = (source: number) => [
  ...new Set([source, ...playersNear(source, RANGE)]),
];
// Control characters out, and GTA text codes (`~n~`, `~r~`, `~BLIP_...~`): /me and /do are drawn over heads.
const clean = (text: string) =>
  text
    // oxlint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/~[^~]*~/g, "")
    .trim();

addCommand(
  "ooc",
  { help: Locale("COMMAND_OOC"), params: [message] },
  (source, args) => {
    const text = clean(args.message).slice(0, 300);
    if (source <= 0 || !text) return;
    deliver(near(source), {
      args: [Locale("MSG_OOC", GetPlayerName(String(source))), text],
      color: "#a0a0a0",
      multiline: true,
    });
    aiLog("messages", `[ooc] ${text}`, {
      source,
      metadata: { channel: "ooc" },
    });
  },
);

// The text floats over the player's head for the players around (client `me.ts`): /me an action, /do a fact about
// the scene (esx_rpchat's /do), drawn in another colour.
for (const kind of ["me", "do"] as const)
  addCommand(
    kind,
    {
      help: Locale(kind === "me" ? "COMMAND_ME" : "COMMAND_DO"),
      params: [message],
    },
    (source, args) => {
      const text = clean(args.message).slice(0, 120);
      if (source <= 0 || !text) return;
      for (const target of near(source))
        emitNet(EVENTS.me, target, source, text, kind);
      aiLog("messages", `[${kind}] ${text}`, {
        source,
        metadata: { channel: kind },
      });
    },
  );
