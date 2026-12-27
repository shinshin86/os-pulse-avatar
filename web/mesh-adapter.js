// Each dashboard uses one unpacked default model, but each canvas owns its
// renderer. Count in-flight loads too, so a slow card keeps its assets alive.
let standardLoad;
let standardUsers = 0;

// Keep URLs, local filenames and raw runtime errors out of the UI.
export function modelLoadMessage(error) {
  const message = error?.message ?? "";
  if (/WebGL2 is not available/i.test(message))
    return "WebGL 2 を利用できません。ブラウザのグラフィック設定をご確認ください。";
  if (/failed to load blob:/i.test(message))
    return "モデルの画像やデータを読み込めません。ブラウザで直接開いてください。";
  if (/failed to fetch|networkerror|load failed/i.test(message))
    return "モデルの取得に失敗しました。別のブラウザで開いてみてください。";
  return "モデルを読み込めません。ファイルを開き直してください。";
}

export async function mesh(canvas, file, { manual = false, shared = false } = {}) {
  let model, avatar;
  if (shared) standardUsers++;

  function release() {
    if (shared && --standardUsers === 0) {
      standardLoad = undefined;
      model?.release();
    }
  }

  try {
    const { loadMeshAvatar, openAvatar } = await import("./mesh.js");
    if (shared) {
      standardLoad ??= openAvatar(file);
      model = await standardLoad;
    }
    avatar = await loadMeshAvatar(canvas, model ?? file, { manual });
  } catch (error) {
    release();
    throw error;
  }
  let previous = "";
  return {
    draw({ busy, traffic, phase, writing, receiving, strength, rush, relief, fatigue }, dt) {
      const expression =
        rush > 0.4
          ? "surprise"
          : relief > 0.2
            ? "smile"
            : fatigue > 0.6
              ? "halfLidded"
              : "neutral";
      if (previous !== expression) {
        avatar.setExpression(expression);
        previous = expression;
      }
      avatar.setParameters(
        {
          angleX: strength * Math.sin(phase) * (3 + busy * 11),
          angleY: strength * (8 * rush - 6 * fatigue - 4 * writing + busy * 5 * Math.sin(phase * 2)),
          angleZ: strength * (relief * 12 + 4 * Math.cos(phase)),
          gazeX: strength * (traffic * 0.6 * Math.sin(phase * 2) + receiving * 0.4),
        },
        1,
      );
      if (manual) avatar.advance(dt, 1 / dt);
    },
    destroy() {
      if (!avatar) return;
      try {
        avatar.destroy();
      } finally {
        avatar = null;
        release();
      }
    },
  };
}
