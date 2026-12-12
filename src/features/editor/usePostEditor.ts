import { useState } from "react";
import { useEditor, type Editor as TiptapEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import FileHandler from "@tiptap/extension-file-handler";
import { TableKit } from "@tiptap/extension-table";
import Youtube from "@tiptap/extension-youtube";
import { Callout } from "./extensions/Callout";
import { FirestoreImage } from "./extensions/FirestoreImage";
import { checkImageFiles, insertImages } from "./imageUploads";

// Paste / drop లో ఇవి మాత్రమే పట్టుకుంటాం; మిగతా files editor default కి వదిలేస్తాం
const IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
  "image/heic",
  "image/heif",
];

export type PostEditorKit = {
  editor: TiptapEditor | null;
  postId: string;
  addImages: (files: File[], pos?: number) => void;
  notice: string | null;
  setNotice: (message: string | null) => void;
};

/**
 * Editor ని page సృష్టిస్తుంది (save కోసం editor కావాలి), <Editor> చూపిస్తుంది.
 * initialHtml: edit page లో Firestore నుంచి వచ్చిన body. మొదటి render లో మాత్రమే వాడుతుంది.
 */
export function usePostEditor(postId: string, initialHtml: string): PostEditorKit {
  const [notice, setNotice] = useState<string | null>(null);

  // Dialog, paste, drop: మూడూ ఇదే దారి
  function addImagesTo(editor: TiptapEditor, files: File[], pos?: number) {
    const { accepted, problems } = checkImageFiles(files);
    setNotice(problems.length ? problems.join(" ") : null);
    if (accepted.length) insertImages(editor, accepted, postId, pos);
  }

  const editor = useEditor({
    content: initialHtml,
    extensions: [
      StarterKit.configure({
        // H1 post title కే: content లో H2, H3 మాత్రమే
        heading: { levels: [2, 3] },
        link: { openOnClick: false, autolink: true, defaultProtocol: "https" },
      }),
      Placeholder.configure({ placeholder: "Tell your story…" }),
      FirestoreImage,
      Callout,
      TableKit.configure({ table: { resizable: false } }),
      // youtube-nocookie: reader ని YouTube track చేయదు. Reader page కూడా ఇదే domain మాత్రమే allow
      Youtube.configure({ nocookie: true, modestBranding: true, width: 640, height: 360 }),
      FileHandler.configure({
        allowedMimeTypes: IMAGE_TYPES,
        // Website నుంచి copy చేసిన image: file + HTML రెండూ వస్తాయి. File మాత్రమే తీసుకోవాలి
        consumePasteEvent: true,
        onPaste: (ed, files) => addImagesTo(ed, files),
        onDrop: (ed, files, pos) => addImagesTo(ed, files, pos),
      }),
    ],
    editorProps: {
      attributes: {
        // prose: చదివే page లాగే కనిపించాలి. focus:outline-none: browser border వద్దు
        class:
          "prose prose-lg prose-theme max-w-none min-h-[50vh] focus:outline-none",
        "aria-label": "Post content",
      },
    },
  });

  return {
    editor,
    postId,
    addImages: (files, pos) => editor && addImagesTo(editor, files, pos),
    notice,
    setNotice,
  };
}
