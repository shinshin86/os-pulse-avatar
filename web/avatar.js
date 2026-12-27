import { mesh, modelLoadMessage } from "./mesh-adapter.js";

// Each enabled format supplies its own loader. No SDK is loaded for other formats.
const formats = [
  { name: "Mesh Avatar", extension: ".mavatar", load: mesh },
];
export const accepted = formats.map(f => f.extension).join(",");
export const standard = "./miko.mavatar";

export function createAvatar(canvas, status, { shareStandard = false, ...options } = {}) {
  let renderer, loading = false, closed = false;
  return {
    async select(source = standard) {
      if (closed || loading) return false;
      loading = true;
      const name = typeof source === "string" ? source : source.name;
      const format = formats.find(f => name.toLowerCase().endsWith(f.extension));
      status.textContent = "読み込み中…";
      let candidate;
      try {
        if (!format) throw new Error("未対応の形式です");
        const next = canvas.cloneNode(false);
        // A user file named miko.mavatar is still a separate model.
        candidate = await format.load(next, source, {
          ...options, shared: shareStandard && source === standard,
        });
        if (closed) return false;
        const previous = renderer;
        canvas.replaceWith(next);
        canvas = next;
        renderer = candidate;
        candidate = null;
        previous?.destroy();
        status.textContent = "";
        return true;
      } catch (e) {
        status.textContent = modelLoadMessage(e) +
          (renderer ? "元のモデルを表示しています。" : "");
        return false;
      } finally {
        candidate?.destroy();
        loading = false;
      }
    },
    draw(pose, dt) { renderer?.draw(pose, dt); },
    destroy() {
      closed = true;
      renderer?.destroy();
      renderer = null;
    },
  };
}
