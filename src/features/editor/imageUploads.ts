import type { Editor } from "@tiptap/react";
import { uploadImage, type UploadedImage } from "@/features/images/images";

// Dialog, paste, drop: అన్నీ ఇదే నియమాలు (అసలు file size, resize ముందు)
export const MAX_FILES = 10;
export const MAX_FILE_MB = 20;
const PARALLEL_UPLOADS = 3;

export const IMAGE_NODE = "firestoreImage";

// Upload అవుతున్న images: node లో uploadKey మాత్రమే, file + preview ఇక్కడ.
// File/Blob ని node attributes లో పెట్టకూడదు: అవి HTML లోకి, undo history లోకి వెళ్తాయి
type Pending = { file: File; postId: string; previewUrl: string };
const pending = new Map<string, Pending>();

// Upload అయిపోయినవి: undo/redo తో పాత "uploading" node తిరిగి వస్తే, NodeView దీని నుంచి సరిచేసుకుంటుంది
const finished = new Map<string, UploadedImage>();

export const previewUrlFor = (key: string) => pending.get(key)?.previewUrl;
export const isPending = (key: string) => pending.has(key);
export const resultFor = (key: string) => finished.get(key);

export function finalAttrs(image: UploadedImage) {
  return {
    imageId: image.id,
    width: image.width,
    height: image.height,
    uploadKey: null,
    status: null,
    error: null,
  };
}

/** Image కాని, చాలా పెద్ద, ఎక్కువ files ని వేరుచేస్తుంది. alreadyPicked: dialog లో ఇప్పటికే ఉన్నవి */
export function checkImageFiles(files: File[], alreadyPicked = 0) {
  const images = files.filter((f) => f.type.startsWith("image/"));
  const fitting = images.filter((f) => f.size <= MAX_FILE_MB * 1024 * 1024);
  const accepted = fitting.slice(0, Math.max(MAX_FILES - alreadyPicked, 0));

  const problems: string[] = [];
  if (images.length < files.length) problems.push("Only image files can be added.");
  if (fitting.length < images.length)
    problems.push(`Images must be ${MAX_FILE_MB} MB or smaller.`);
  if (fitting.length > accepted.length)
    problems.push(`You can add up to ${MAX_FILES} images at a time.`);

  return { accepted, problems };
}

/**
 * Cursor దగ్గర (లేదా drop చేసిన pos దగ్గర) images పెట్టి, background లో upload చేస్తుంది.
 * Writer ఎదురుచూడాల్సిన అవసరం లేదు: preview వెంటనే, upload అయ్యాక node లో imageId.
 */
export function insertImages(
  editor: Editor,
  files: File[],
  postId: string,
  pos?: number,
) {
  const keys = files.map((file) => registerUpload(file, postId));
  const content = keys.map((key) => ({
    type: IMAGE_NODE,
    attrs: { uploadKey: key, status: "uploading" },
  }));

  const chain = editor.chain().focus();
  (pos == null ? chain.insertContent(content) : chain.insertContentAt(pos, content)).run();

  startUploads(editor, keys);
}

/** File ని upload list లో పెట్టి key ఇస్తుంది. Import HTML లో <img data-upload-key> కోసం */
export function registerUpload(file: File, postId: string) {
  const key = crypto.randomUUID();
  pending.set(key, { file, postId, previewUrl: URL.createObjectURL(file) });
  return key;
}

/** Editor లో ఇప్పటికే ఉన్న (uploadKey ఉన్న) nodes కి background upload */
export function startUploads(editor: Editor, keys: string[]) {
  void runLimited(
    keys.map((key) => () => upload(editor, key)),
    PARALLEL_UPLOADS,
  );
}

/** Fail అయిన image ని మళ్ళీ పంపడం (NodeView లో Retry) */
export function retryUpload(editor: Editor, key: string) {
  if (!pending.has(key)) return;
  updateByKey(editor, key, { status: "uploading", error: null });
  void upload(editor, key);
}

/** Node తీసేసినప్పుడు: ఇంకా upload కాకపోతే preview memory విడుదల */
export function forgetUpload(key: string) {
  const item = pending.get(key);
  if (!item) return;
  URL.revokeObjectURL(item.previewUrl);
  pending.delete(key);
}

async function upload(editor: Editor, key: string) {
  const item = pending.get(key);
  if (!item) return;

  try {
    const image = await uploadImage(item.file, item.postId);
    finished.set(key, image);
    updateByKey(editor, key, finalAttrs(image));
    URL.revokeObjectURL(item.previewUrl);
    pending.delete(key);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Upload failed";
    updateByKey(editor, key, { status: "error", error: message });
  }
}

// Upload పూర్తవడం writer చేసిన మార్పు కాదు: undo history లోకి వెళ్ళకూడదు
function updateByKey(editor: Editor, key: string, attrs: Record<string, unknown>) {
  if (editor.isDestroyed) return;
  const { state, view } = editor;

  let found = -1;
  state.doc.descendants((node, pos) => {
    if (found >= 0) return false;
    if (node.type.name === IMAGE_NODE && node.attrs.uploadKey === key) found = pos;
  });
  // Writer ఈ లోపు image తీసేశారు: ఏమీ చేయనవసరం లేదు (save సమయంలో unused images పోతాయి)
  if (found < 0) return;

  const node = state.doc.nodeAt(found);
  if (!node) return;
  view.dispatch(
    state.tr
      .setNodeMarkup(found, undefined, { ...node.attrs, ...attrs })
      .setMeta("addToHistory", false),
  );
}

// ఒకేసారి కొన్ని మాత్రమే: phone network మీద 10 uploads ఒకేసారి వద్దు
async function runLimited(tasks: (() => Promise<void>)[], limit: number) {
  let next = 0;
  const worker = async () => {
    while (next < tasks.length) await tasks[next++]();
  };
  await Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, worker));
}
