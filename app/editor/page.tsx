import { Suspense } from "react";
import { EditorScreen } from "@/features/qr-editor/editor-screen";

export default function EditorPage() {
  return (
    <Suspense>
      <EditorScreen />
    </Suspense>
  );
}
