import { copyText } from "../browser/device.js";

// `view` = ruangan tertentu (boleh kosong).
export async function copyLink(session, mode, view) {
  await copyText(session.linkFor(mode, view));
  session.notify(`Link ${session.nameOf(mode, view)} disalin`);
}
