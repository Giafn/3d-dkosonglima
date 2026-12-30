import { copyText } from "../browser/device.js";

export async function copyLink(session, mode) {
  await copyText(session.linkFor(mode));
  session.notify(`Link ${session.nameOf(mode)} disalin`);
}
